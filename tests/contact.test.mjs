import assert from 'node:assert/strict';
import test from 'node:test';
import nodemailer from 'nodemailer';
import { handleContactRequest } from '../src/lib/contact.ts';

function submission({ variant = 'contactForm', locale = 'es', changes = {}, json = true } = {}) {
  const prefix = variant.toLowerCase();
  const form = new FormData();
  for (const [key, value] of Object.entries({
    'form-name': `${variant}-${locale}`,
    locale,
    source_page: locale === 'es' ? '/contacto/' : `/${locale}/`,
    subject: 'Want to sell',
    [`${prefix}[name]`]: 'Test contact',
    [`${prefix}[email]`]: 'CONTACT@example.com',
    [`${prefix}[phone]`]: '600123456',
    [`${prefix}[terms]`]: 'Agree',
    [`${prefix}[age]`]: '35',
    [`${prefix}[location]`]: 'Sagunto',
    [`${prefix}[message]`]: '<script>alert("test")</script>\nA message',
    ...changes,
  }))
    form.set(key, value);
  return new Request('https://vivusinmobiliaria.com/api/contact/', {
    method: 'POST',
    headers: json ? { Accept: 'application/json' } : {},
    body: form,
  });
}

const successPaths = { es: '/gracias/', en: '/en/thanks/', ca: '/ca/gracies/', fr: '/fr/merci/' };
for (const variant of ['contactForm', 'tabForm', 'rrhhForm']) {
  for (const locale of ['es', 'en', 'ca', 'fr']) {
    void test(`${variant}-${locale} sends its fields before returning a localized success`, async () => {
      const sent = [];
      const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
      const response = await handleContactRequest({
        saveFailure: async () => {},
        request: submission({ variant, locale }),
        sendMail: async (email) => {
          const result = await transport.sendMail({
            ...email,
            from: 'sender@example.com',
            to: 'crm@virtusway.com',
          });
          assert.ok(Buffer.isBuffer(result.message));
          assert.match(result.message.toString(), /Reply-To: contact@example.com/);
          assert.match(result.message.toString(), /Content-Type: text\/plain/);
          sent.push(email);
        },
      });
      assert.equal(sent.length, 1);
      assert.equal(sent[0].subject, '[Vivus] Want to sell');
      assert.ok(sent[0].text.includes(`Formulario: ${variant}-${locale}`));
      assert.ok(sent[0].text.includes('A message'));
      if (variant === 'rrhhForm') {
        assert.ok(sent[0].text.includes('Edad: 35'));
        assert.ok(sent[0].text.includes('Población: Sagunto'));
      }
      assert.equal(response.status, 200);
      assert.equal((await response.json()).redirect, successPaths[locale]);
    });
  }
}

for (const { label, changes } of [
  { label: 'missing name', changes: { 'contactform[name]': '' } },
  { label: 'invalid email', changes: { 'contactform[email]': 'invalid' } },
  { label: 'missing phone', changes: { 'contactform[phone]': '' } },
  { label: 'unchecked terms', changes: { 'contactform[terms]': '' } },
  { label: 'unknown form', changes: { 'form-name': 'unknown-es' } },
  { label: 'unknown locale', changes: { locale: 'unknown' } },
  { label: 'subject header injection', changes: { subject: 'Hello\r\nBcc: other@example.com' } },
  { label: 'oversized message', changes: { 'contactform[message]': 'a'.repeat(10001) } },
]) {
  void test(`${label} is rejected without sending email`, async () => {
    const response = await handleContactRequest({
      saveFailure: async () => {},
      request: submission({ changes }),
      sendMail: async () => assert.fail('Invalid submissions must not send email'),
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).redirect, undefined);
  });
}

void test('recruitment requires age and location', async () => {
  for (const field of ['age', 'location']) {
    const response = await handleContactRequest({
      saveFailure: async () => {},
      request: submission({ variant: 'rrhhForm', changes: { [`rrhhform[${field}]`]: '' } }),
      sendMail: async () => assert.fail('Incomplete recruitment must not send email'),
    });
    assert.equal(response.status, 400);
  }
});

void test('SMTP failure does not claim success or redirect', async () => {
  const response = await handleContactRequest({
    saveFailure: async () => {},
    request: submission({ locale: 'en' }),
    sendMail: async () => {
      throw new Error('SMTP rejected');
    },
  });
  assert.equal(response.status, 500);
  const payload = await response.json();
  assert.match(payload.message, /could not be sent/);
  assert.equal(payload.redirect, undefined);
});

void test('honeypot returns success without sending email', async () => {
  const response = await handleContactRequest({
    saveFailure: async () => {},
    request: submission({ changes: { 'bot-field': 'bot' } }),
    sendMail: async () => assert.fail('Honeypots must not send email'),
  });
  assert.equal(response.status, 200);
});

void test('native submissions redirect only after email sends', async () => {
  for (const locale of ['es', 'en', 'ca', 'fr']) {
    let sent = false;
    const response = await handleContactRequest({
      saveFailure: async () => {},
      request: submission({ locale, json: false }),
      sendMail: async () => {
        sent = true;
      },
    });
    assert.equal(sent, true);
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), successPaths[locale]);
  }
});

void test('native SMTP errors render an error page instead of a thank-you page', async () => {
  const response = await handleContactRequest({
    saveFailure: async () => {},
    request: submission({ json: false }),
    sendMail: async () => {
      throw new Error('SMTP unavailable');
    },
  });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get('location'), null);
  assert.match(await response.text(), /No se pudo enviar/);
});

void test('malformed bodies fail without sending email', async () => {
  const response = await handleContactRequest({
    request: new Request('https://vivusinmobiliaria.com/api/contact/', {
      method: 'POST',
      body: 'not form data',
    }),
    sendMail: async () => assert.fail('Malformed requests must not send email'),
  });
  assert.equal(response.status, 400);
});

void test('a failed delivery is recoverable and its reference matches the diagnostic log', async (t) => {
  const logs = [];
  t.mock.method(console, 'error', (line) => logs.push(JSON.parse(line)));
  const saved = [];
  const response = await handleContactRequest({
    request: submission({ locale: 'en' }),
    sendMail: async () => {
      throw Object.assign(new Error('private SMTP response: password and address'), {
        code: 'EAUTH',
        responseCode: 535,
      });
    },
    saveFailure: async (failure) => {
      saved.push(failure);
    },
  });
  assert.equal(response.status, 500);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].email.replyTo, 'contact@example.com');
  assert.match(saved[0].email.text, /A message/);
  assert.deepEqual(saved[0].diagnostic, { code: 'EAUTH', responseCode: 535 });
  const id = response.headers.get('X-Contact-Reference');
  assert.equal(id, saved[0].id);
  assert.ok((await response.json()).message.includes(id));
  assert.equal(logs[0].id, id);
  assert.equal(logs[0].saved, true);
  assert.ok(!JSON.stringify(logs).includes('private SMTP'));
  assert.ok(!JSON.stringify(logs).includes('contact@example.com'));
});

void test('failure storage outages still return an honest error and an actionable diagnostic', async (t) => {
  const logs = [];
  t.mock.method(console, 'error', (line) => logs.push(JSON.parse(line)));
  const response = await handleContactRequest({
    request: submission(),
    sendMail: async () => {
      throw Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
    },
    saveFailure: async () => {
      throw Object.assign(new Error('storage offline'), { code: 'ECONNRESET' });
    },
  });
  assert.equal(response.status, 500);
  assert.equal(logs[0].event, 'contact.failure_storage_failed');
  assert.equal(logs[1].saved, false);
  assert.equal(logs[1].code, 'ETIMEDOUT');
  assert.equal(response.headers.get('location'), null);
});
