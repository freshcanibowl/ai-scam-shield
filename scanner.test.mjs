import assert from 'node:assert/strict';
import test from 'node:test';
import { analyze, samples } from './dist/scanner.mjs';

test('each scam sample raises a warning with evidence and an action', () => {
  for (const [, mode, text] of samples) {
    const result = analyze(text, mode);
    assert.notEqual(result.level, 'low');
    assert.ok(result.findings.every(({ evidence, action }) => evidence && action));
  }
});

test('ordinary messages and an ordinary HTTPS address have few signals', () => {
  assert.equal(analyze('Lunch at noon tomorrow?', 'message').level, 'low');
  assert.equal(analyze('https://example.org', 'website').level, 'low');
});

test('website scanner extracts the actual destination after user information', () => {
  const result = analyze('https://bank.example@192.0.2.1/', 'website');
  assert.equal(result.level, 'high');
  assert.equal(result.findings[0].evidence, '192.0.2.1');
  assert.throws(() => analyze('Send money now', 'website'));
});

test('verdict manipulation is surfaced as evidence', () => {
  const [, mode, content] = samples.find(([label]) => label === 'Verdict manipulation');
  assert.ok(analyze(content, mode).findings.some(item => item.title === 'Attempt to influence the verdict'));
});
