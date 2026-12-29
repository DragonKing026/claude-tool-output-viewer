import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const manifest = JSON.parse(readFileSync(join(__dirname, '../package.json'), 'utf8'));

test('document matching settings are ignored in untrusted workspaces', () => {
  const trust = manifest.capabilities.untrustedWorkspaces;
  // `restrictedConfigurations` is declared together with limited support, which requires a description
  assert.equal(trust.supported, 'limited');
  assert.ok(trust.description);
  assert.deepEqual([...trust.restrictedConfigurations].sort(), ['claudeToolOutputViewer.namePattern', 'claudeToolOutputViewer.schemes']);
  const known = Object.keys(manifest.contributes.configuration.properties);
  for (const key of trust.restrictedConfigurations) assert.ok(known.includes(key), key);
});
