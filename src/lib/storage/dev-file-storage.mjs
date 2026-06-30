import fs from 'node:fs/promises';
import path from 'node:path';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function createMemoryLearningStore(initialState) {
  let state = clone(initialState);

  return {
    adapter: 'memory',
    async read() {
      return clone(state);
    },
    async write(nextState) {
      state = clone(nextState);
      return clone(state);
    },
    async update(mutator) {
      const draft = clone(state);
      const nextState = (await mutator(draft)) || draft;
      state = clone(nextState);
      return clone(state);
    },
  };
}

export function createDevFileLearningStore({ filePath, seedState }) {
  const resolvedPath = path.resolve(filePath);

  async function read() {
    try {
      const raw = await fs.readFile(resolvedPath, 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === 'ENOENT') return clone(seedState);
      throw error;
    }
  }

  async function write(nextState) {
    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
    const tempPath = `${resolvedPath}.${process.pid}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(nextState, null, 2), 'utf8');
    await fs.rename(tempPath, resolvedPath);
    return clone(nextState);
  }

  return {
    adapter: 'dev-json',
    filePath: resolvedPath,
    read,
    write,
    async update(mutator) {
      const draft = await read();
      const nextState = (await mutator(draft)) || draft;
      return write(nextState);
    },
  };
}
