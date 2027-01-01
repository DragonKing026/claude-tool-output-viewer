import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatOutput, findJsonLines, formatLine, prettyJson } from '../src/format';

test('whole JSON is pretty printed', () => {
  const r = formatOutput('{"a":1,"b":[1,2]}');
  assert.equal(r.kind, 'json');
  assert.equal(r.text, '{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}\n');
});

test('mixed text: only JSON lines are expanded, the rest is untouched', () => {
  const input = 'Exit code 1\nstart\n{"a":1}\nend\nShell cwd was reset to /tmp';
  const r = formatOutput(input);
  assert.equal(r.kind, 'mixed');
  assert.equal(r.expanded, 1);
  assert.equal(r.text, 'Exit code 1\nstart\n{\n  "a": 1\n}\nend\nShell cwd was reset to /tmp');
});

test('indentation of a JSON line is preserved', () => {
  const r = formatOutput('  [1]');
  // single JSON value after trimming -> whole-output JSON
  assert.equal(r.kind, 'json');
  const m = formatOutput('x\n  [1]\n');
  assert.equal(m.text, 'x\n  [\n    1\n  ]\n');
});

test('ANSI is stripped from the formatted copy', () => {
  const r = formatOutput('\x1b[31merr\x1b[0m\n{"a":1}');
  assert.equal(r.text, 'err\n{\n  "a": 1\n}');
});

test('invalid JSON lines are left alone', () => {
  const r = formatOutput('{"a":\nplain');
  assert.equal(r.expanded, 0);
  assert.equal(r.text, '{"a":\nplain');
});

test('findJsonLines returns zero-based line numbers of JSON lines only', () => {
  assert.deepEqual(findJsonLines('a\n{"x":1}\nb\n[1,2]\n{bad}\n'), [1, 3]);
});

test('formatLine formats one line', () => {
  assert.equal(formatLine('a\n{"x":1}', 1), '{\n  "x": 1\n}\n');
  assert.equal(formatLine('a\n{"x":1}', 0), undefined);
});

test('formatting keeps repeated keys, key order and number literals', () => {
  assert.equal(
    formatLine('{"b":1,"a":"x","a":"y","2":12345678901234567890,"1":1.0}', 0),
    '{\n  "b": 1,\n  "a": "x",\n  "a": "y",\n  "2": 12345678901234567890,\n  "1": 1.0\n}\n',
  );
});

test('formatting matches JSON.stringify for ordinary values', () => {
  const inputs = [
    '{ }',
    '[ [ ] , { } ]',
    ' { "a" : [ 1 , -2.5 , true , null ] , "b" : { "c" : "x, {y}: [z]" } } ',
    '["\\u017c\\"\\\\", "\\/", "\\u001b[0m", ""]',
    '[{"a":[]},[[1]],"\\\\"]',
  ];
  for (const s of inputs) assert.equal(prettyJson(s), JSON.stringify(JSON.parse(s), null, 2), s);
});

test('deeply nested JSON neither throws nor explodes in size', () => {
  const deep = (n: number): string => '['.repeat(n) + ']'.repeat(n);
  assert.equal(formatOutput(deep(100_000)).text, deep(100_000));
  assert.equal(formatLine(deep(100_000), 0), undefined);
  const many = Array(20).fill(deep(4000)).join('\n');
  const r = formatOutput(many);
  assert.ok(r.expanded >= 1 && r.expanded < 20);
  assert.ok(r.text.length < 51_000_000);
});

test('invisible and text-reordering characters are shown as escapes', () => {
  for (const esc of ['\\u202e', '\\u200b', '\\u009b', '\\u2028', '\\ufeff', '\\udb40\\udc41']) {
    const raw = JSON.parse(`"${esc}"`) as string;
    assert.equal(formatLine(`["a${esc}b"]`, 0), `[\n  "a${esc}b"\n]\n`);
    if (esc !== '\\u2028') assert.equal(prettyJson(`["a${raw}b"]`), `[\n  "a${esc}b"\n]`);
  }
  // letters and joined emoji stay readable
  assert.equal(prettyJson('["\\u017c\u{1f468}\u200d\u{1f469}"]'), '[\n  "\u017c\u{1f468}\u200d\u{1f469}"\n]');
});
