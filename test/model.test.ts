import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { disposeModel, runModel } from '../src/model';

const SAMPLE = 'import os\nfor f in os.listdir("."):\n    print(f)\n'.repeat(5);
const IDLE_MS = 5 * 60 * 1000;

test('the model is not released while it is in use, and works again after an idle release', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    assert.ok((await runModel(SAMPLE))?.length);
    mock.timers.tick(IDLE_MS - 1);
    const pending = runModel(SAMPLE); // started just before the idle release was due
    mock.timers.tick(2);
    assert.ok((await pending)?.length);
    mock.timers.tick(IDLE_MS + 1);
    assert.ok((await runModel(SAMPLE))?.length);
  } finally {
    disposeModel();
    mock.timers.reset();
  }
});
