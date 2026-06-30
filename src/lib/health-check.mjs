import fs from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { buildInitialLearningState } from './learning-seed.mjs';
import {
  createLearningStoreForConfig,
  resolveLearningStorageConfig,
} from './storage/learning-store.mjs';
import { parseSqliteDatabaseUrl } from './storage/sqlite-storage.mjs';

const SERVICE_NAME = 'employee-onboarding-learning-system';

function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString();
}

function getDatabaseUrl(env) {
  return env.LEARNING_DATABASE_URL || env.DATABASE_URL || '';
}

function getProtocol(databaseUrl) {
  if (!databaseUrl) return '';
  try {
    return new URL(databaseUrl).protocol || 'unknown:';
  } catch {
    return 'invalid:';
  }
}

function sanitizeMessage(message) {
  return String(message || '')
    .replace(/[A-Za-z][A-Za-z0-9+.-]*:\/\/[^\s]+/g, (match) => {
      const protocol = match.split(':')[0];
      return `${protocol}://[redacted]`;
    })
    .replace(/(secret|password|token|key)=([^,\s]+)/gi, '$1=[redacted]');
}

function summarizeStatus(checks) {
  const statuses = Object.values(checks).map((check) => check.status);
  if (statuses.includes('error')) return 'error';
  if (statuses.includes('warning')) return 'degraded';
  return 'ok';
}

async function assertPathWritable(targetPath) {
  await fs.mkdir(targetPath, { recursive: true });
  await fs.access(targetPath, fsConstants.W_OK);
}

async function checkSqliteStorage({ config, seedState }) {
  const databasePath = parseSqliteDatabaseUrl(config.databaseUrl);

  if (databasePath !== ':memory:') {
    await assertPathWritable(path.dirname(databasePath));
  }

  const store = createLearningStoreForConfig({ config, seedState });
  try {
    await store.read();
  } finally {
    if (typeof store.close === 'function') {
      store.close();
    }
  }

  if (databasePath !== ':memory:') {
    await fs.access(databasePath, fsConstants.R_OK | fsConstants.W_OK);
  }

  return {
    status: 'ok',
    adapter: 'sqlite',
    databasePath: databasePath === ':memory:' ? databasePath : path.normalize(databasePath),
    writable: true,
  };
}

async function checkDevJsonStorage({ config, seedState }) {
  const directory = path.dirname(config.filePath);
  await assertPathWritable(directory);

  const store = createLearningStoreForConfig({ config, seedState });
  await store.read();

  return {
    status: 'ok',
    adapter: 'dev-json',
    filePath: config.filePath,
    writable: true,
    productionReady: false,
  };
}

async function checkStorage({ config, databaseUrl, seedState }) {
  if (config.adapter === 'sqlite') {
    return checkSqliteStorage({ config, seedState });
  }

  if (config.adapter === 'dev-json') {
    return checkDevJsonStorage({ config, seedState });
  }

  return {
    status: 'error',
    adapter: config.adapter,
    databaseProtocol: getProtocol(databaseUrl),
    writable: false,
    message: `Unsupported learning database protocol: ${getProtocol(databaseUrl)}`,
  };
}

export async function runHealthCheck({
  env = process.env,
  cwd = process.cwd(),
  now = () => new Date(),
  seedState = buildInitialLearningState(),
} = {}) {
  const nodeEnv = env.NODE_ENV || 'development';
  const databaseUrl = getDatabaseUrl(env);
  const checks = {
    app: {
      status: 'ok',
      service: SERVICE_NAME,
      runtime: 'node',
    },
  };

  let config;
  try {
    config = resolveLearningStorageConfig({ env, cwd });
    checks.environment = {
      status: 'ok',
      nodeEnv,
      databaseConfigured: Boolean(databaseUrl),
      databaseProtocol: getProtocol(databaseUrl),
      storageAdapter: config.adapter,
    };
  } catch (error) {
    checks.environment = {
      status: 'error',
      nodeEnv,
      databaseConfigured: Boolean(databaseUrl),
      databaseProtocol: getProtocol(databaseUrl),
      storageAdapter: 'unavailable',
      message: sanitizeMessage(error.message),
    };
    checks.storage = {
      status: 'error',
      adapter: 'unavailable',
      writable: false,
      message: 'Storage configuration could not be resolved.',
    };

    return {
      status: summarizeStatus(checks),
      timestamp: toIsoString(now()),
      service: SERVICE_NAME,
      checks,
    };
  }

  try {
    checks.storage = await checkStorage({ config, databaseUrl, seedState });
  } catch (error) {
    checks.storage = {
      status: 'error',
      adapter: config.adapter,
      writable: false,
      message: sanitizeMessage(error.message),
    };
  }

  return {
    status: summarizeStatus(checks),
    timestamp: toIsoString(now()),
    service: SERVICE_NAME,
    checks,
  };
}
