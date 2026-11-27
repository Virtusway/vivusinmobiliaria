import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { getStore, setEnvironmentContext } from '@netlify/blobs';
import { BlobsServer } from '@netlify/blobs/server';
import { deliverContact } from '../src/lib/contact-delivery.ts';
import cleanup from '../netlify/functions/cleanup-contact-failures.ts';

void test('the deployed handler persists failed leads and cleanup removes only expired records', async (t) => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'vivus-recovery-'));
  const server = new BlobsServer({ directory, token: 'local-test-token' });
  const { port } = await server.start();
  setEnvironmentContext({
    siteID: 'local-test-site',
    token: 'local-test-token',
    edgeURL: `http://127.0.0.1:${port}`,
  });
  t.after(async () => {
    await server.stop();
    await rm(directory, { recursive: true, force: true });
  });
  // Fail before connecting to any SMTP server; no real credentials or outgoing email.
  const originalUser = process.env.EMAIL_USER;
  const originalPass = process.env.EMAIL_PASS;
  process.env.EMAIL_USER = '';
  process.env.EMAIL_PASS = '';
  t.after(() => {
    if (originalUser === undefined) delete process.env.EMAIL_USER;
    else process.env.EMAIL_USER = originalUser;
    if (originalPass === undefined) delete process.env.EMAIL_PASS;
    else process.env.EMAIL_PASS = originalPass;
  });
  t.mock.method(console, 'error', () => {});
  const request = new Request('https://example.com/api/contact/', {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: new URLSearchParams({
      'form-name': 'contactForm-en',
      locale: 'en',
      source_page: '/en/contact/',
      'contactform[name]': 'Local recovery test',
      'contactform[email]': 'test@example.com',
      'contactform[phone]': '600123456',
      'contactform[terms]': 'Agree',
      'contactform[message]': 'Recover this enquiry',
    }),
  });
  const response = await deliverContact(request);
  assert.equal(response.status, 500);
  const store = getStore('contact-failures');
  const { blobs } = await store.list();
  assert.equal(blobs.length, 1);
  const saved = await store.get(blobs[0].key, { type: 'json' });
  assert.equal(saved.id, response.headers.get('X-Contact-Reference'));
  assert.equal(saved.diagnostic.code, 'ECONFIG');
  assert.match(saved.email.text, /Recover this enquiry/);
  await store.setJSON('2000-01-01/expired', { email: 'old enquiry' });
  assert.equal((await cleanup()).status, 204);
  assert.equal(await store.get('2000-01-01/expired'), null);
  assert.notEqual(await store.get(blobs[0].key), null);
});
