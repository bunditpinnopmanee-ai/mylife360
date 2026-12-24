import test from 'node:test';
import { getTestCases } from './core.suites.js';

for (const tc of getTestCases({ useIndexedDb: false })) {
  test(tc.name, async () => {
    await tc.fn();
  });
}
