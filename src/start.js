import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { role, profile, roleText } from './demo-data.js';
import { createFlow } from './flow.js';
import { createReplies } from './replies.js';
import { createSend } from './send.js';
import { createServer } from './server.js';

try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* reported below */ }
const env = process.env;
const missing = ['TELNYX_API_KEY', 'TELNYX_FROM', 'MY_NUMBER', 'RESEND_API_KEY', 'EMAIL_FROM', 'MY_EMAIL'].filter((k) => !env[k]);
if (missing.length) {
  console.error(`Fill these in .env first: ${missing.join(', ')}`);
  process.exit(1);
}

const me = profile(env);
const send = createSend(env);
const flow = createFlow({
  send,
  replies: createReplies({ apiKey: env.TELNYX_API_KEY }),
  myNumber: env.MY_NUMBER,
  text: roleText(me),
});

const url = 'http://127.0.0.1:3000';
const server = createServer({ flow, role, profile: me });
server.on('error', (e) => { console.error(`Could not start the form page: ${e.message}`); process.exit(1); });
server.listen(3000, '127.0.0.1', () => {
  console.log(`Form page: ${url}`);
  if (!send.call) console.log('Phone call is not set up, so it will be skipped.');
  console.log('Press Enter to drop a new role. Ctrl+C to quit.');
  spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  readline.createInterface({ input: process.stdin }).on('line', () => flow.trigger());
});
