import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../src/flow.js';
import { createReplies } from '../src/replies.js';
import { createSend } from '../src/send.js';
import { createServer } from '../src/server.js';

const ME = '+14165550100';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function setup(options = {}) {
  const sent = [];
  const send = {
    sms: async (t) => { sent.push(t); },
    email: async () => { sent.push('EMAIL'); },
    ...options.send,
  };
  const replies = { start: async () => () => {} };
  const flow = createFlow({ send, replies, myNumber: ME, text: 'ROLE', log: () => {}, ...options.flow });
  const reply = (text, from = ME) => flow.onReply({ from, text });
  return { flow, sent, reply };
}

test('yeah submits once and confirms once, even if repeated', async () => {
  const { flow, sent, reply } = setup();
  await flow.trigger();
  reply('Yeah');
  reply('yeah');
  assert.equal(await flow.submit(1), true);
  assert.equal(await flow.submit(1), false);
  reply('yeah');
  assert.equal(await flow.submit(1), false);
  assert.deepEqual(sent, ['ROLE', "done, you're in", 'EMAIL']);
});

test('nah submits nothing', async () => {
  const { flow, sent, reply } = setup();
  await flow.trigger();
  reply('nah');
  reply('yeah');
  assert.equal(await flow.submit(1), false);
  assert.deepEqual(sent, ['ROLE']);
});

test('no reply submits nothing', async () => {
  const { flow, sent, reply } = setup({ flow: { replyWindowMs: 10 } });
  await flow.trigger();
  await sleep(30);
  reply('yeah');
  assert.equal(await flow.submit(1), false);
  assert.deepEqual(sent, ['ROLE']);
});

test('other numbers, other words and submit-before-yeah are ignored', async () => {
  const { flow, reply } = setup();
  await flow.trigger();
  reply('yeah', '+19995550000');
  reply('who is this');
  assert.equal(await flow.submit(1), false);
  assert.equal(flow.state().phase, 'awaiting');
  reply('nah');
});

test('a failed text stops the run', async () => {
  const { flow } = setup({ send: { sms: async () => { throw new Error('nope'); } } });
  assert.equal(await flow.trigger(), false);
  assert.equal(flow.state().phase, 'failed');
});

test('a failed call still sends the text', async () => {
  const { flow, sent, reply } = setup({ send: { call: async () => { throw new Error('no'); } } });
  await flow.trigger();
  assert.deepEqual(sent, ['ROLE']);
  reply('nah');
});

const json = (data) => ({ ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) });

test('polling skips old replies and delivers a new one once', async () => {
  const records = [{ id: 'old', direction: 'inbound' }];
  const fetch = async (url) => url.includes('detail_records')
    ? json({ data: [...records] })
    : json({ data: { from: { phone_number: ME }, text: 'yeah' } });
  const got = [];
  const stop = await createReplies({ apiKey: 'k', intervalMs: 5, fetch }).start((m) => got.push(m));
  records.unshift({ id: 'new', direction: 'inbound' }, { id: 'out', direction: 'outbound' });
  await sleep(40);
  stop();
  assert.deepEqual(got, [{ from: ME, text: 'yeah' }]);
});

test('texts and email go only to my number and address', async () => {
  const bodies = [];
  const fetch = async (url, init) => { bodies.push(JSON.parse(init.body)); return json({}); };
  const send = createSend({ MY_NUMBER: ME, TELNYX_FROM: '+1', MY_EMAIL: 'me@example.com' }, { fetch });
  await send.sms('hi');
  await send.email();
  assert.equal(bodies[0].to, ME);
  assert.deepEqual(bodies[1].to, ['me@example.com']);
  assert.equal(send.call, undefined);
});

test('the server submits only after yeah, and only JSON posts', async () => {
  const { flow, sent, reply } = setup();
  const server = createServer({ flow, role: {}, profile: {} });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const apply = (type = 'application/json') => fetch(`${url}/apply`, { method: 'POST', headers: { 'Content-Type': type }, body: '{"run":1}' });
  await flow.trigger();
  assert.equal((await apply()).status, 409);
  reply('yeah');
  assert.equal((await apply('text/plain')).status, 404);
  assert.equal((await apply()).status, 200);
  assert.equal((await apply()).status, 409);
  assert.equal(sent.length, 3);
  server.close();
});
