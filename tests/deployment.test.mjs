import assert from 'node:assert/strict';
import test from 'node:test';
import { config } from '../netlify/functions/contact.ts';

void test('both public form URLs share the native Netlify rate limit', () => {
  assert.deepEqual(config.path, ['/api/contact', '/api/contact/']);
  assert.equal(config.method, 'POST');
  assert.deepEqual(config.rateLimit, {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  });
});
