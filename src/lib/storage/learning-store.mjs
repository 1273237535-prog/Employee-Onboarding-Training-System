import path from 'node:path';
import { buildInitialLearningState } from '../learning-seed.mjs';
import { createDevFileLearningStore, createMemoryLearningStore } from './dev-file-storage.mjs';
import { createSqliteLearningStore } from './sqlite-storage.mjs';

let singletonStore;

export { createMemoryLearningStore };

export function resolveLearningStorageConfig({ env = process.env, cwd = process.cwd() } = {}) {
  const databaseUrl = env.LEARNING_DATABASE_URL || env.DATABASE_URL || '';
  const nodeEnv = env.NODE_ENV || 'development';

  if (databaseUrl && databaseUrl.startsWith('sqlite:')) {
    return {
      adapter: 'sqlite',
      databaseUrl,
    };
  }

  if (databaseUrl) {
    return {
      adapter: 'database',
      databaseUrl,
    };
  }

  if (nodeEnv === 'production') {
    throw new Error(
      'Production learning storage requires LEARNING_DATABASE_URL or DATABASE_URL. ' +
        'Refusing to use data/dev-learning-store.json in production.',
    );
  }

  return {
    adapter: 'dev-json',
    filePath: env.LEARNING_STORE_PATH || path.join(cwd, 'data', 'dev-learning-store.json'),
  };
}

export function createLearningStoreForConfig({ config, seedState }) {
  if (config.adapter === 'sqlite') {
    return createSqliteLearningStore({
      databaseUrl: config.databaseUrl,
      seedState,
    });
  }

  if (config.adapter === 'database') {
    return {
      adapter: 'database',
      async read() {
        throw new Error(`Unsupported learning database URL protocol for ${config.databaseUrl}. Use sqlite:///... in this build.`);
      },
      async write() {
        throw new Error(`Unsupported learning database URL protocol for ${config.databaseUrl}. Use sqlite:///... in this build.`);
      },
      async update() {
        throw new Error(`Unsupported learning database URL protocol for ${config.databaseUrl}. Use sqlite:///... in this build.`);
      },
    };
  }

  if (config.adapter === 'dev-json') {
    return createDevFileLearningStore({
      filePath: config.filePath,
      seedState,
    });
  }

  throw new Error(`Unknown learning storage adapter: ${config.adapter}`);
}

export function createLearningStoreForEnvironment({
  env = process.env,
  cwd = process.cwd(),
  seedState = buildInitialLearningState(),
} = {}) {
  return createLearningStoreForConfig({
    config: resolveLearningStorageConfig({ env, cwd }),
    seedState,
  });
}

export function getLearningStore() {
  if (!singletonStore) {
    singletonStore = createLearningStoreForEnvironment({
      seedState: buildInitialLearningState(),
    });
  }
  return singletonStore;
}
