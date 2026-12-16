// Everything that goes out: texts and the call (Telnyx), the email (Resend).
import { callLine, role } from './demo-data.js';

const ENDED = new Set(['completed', 'busy', 'failed', 'no-answer', 'canceled']);

export function createSend(env, { fetch = globalThis.fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  async function request(url, key, body) {
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const reply = await res.text();
    if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}: ${reply.slice(0, 400)}`);
    return JSON.parse(reply);
  }

  const send = {
    sms: (text) => request('https://api.telnyx.com/v2/messages', env.TELNYX_API_KEY,
      { from: env.TELNYX_FROM, to: env.MY_NUMBER, text }),
    email: () => request('https://api.resend.com/emails', env.RESEND_API_KEY, {
      from: `Intern Insider demo <${env.EMAIL_FROM}>`,
      to: [env.MY_EMAIL],
      subject: `You applied: ${role.company} ${role.title}`,
      text: `Your demo application for ${role.title} (${role.term}) at ${role.company} was submitted.\n\nThis is a demo. Nothing was sent to ${role.company}.`,
    }),
  };

  if (env.TELNYX_TEXML_APP_ID && env.TELNYX_ACCOUNT_SID) {
    const calls = `https://api.telnyx.com/v2/texml/Accounts/${env.TELNYX_ACCOUNT_SID}/Calls`;
    send.call = async () => {
      const made = await request(calls, env.TELNYX_API_KEY, {
        ApplicationSid: env.TELNYX_TEXML_APP_ID,
        From: env.TELNYX_FROM,
        To: env.MY_NUMBER,
        Texml: `<Response><Pause length="1"/><Say>${callLine}</Say><Hangup/></Response>`,
      });
      const sid = made.sid ?? made.call_sid ?? made.data?.sid ?? made.data?.call_sid;
      // Wait for the hang-up (up to 60s) so the text lands after the call.
      for (let i = 0; sid && i < 30; i++) {
        await sleep(2000);
        const call = await request(`${calls}/${sid}`, env.TELNYX_API_KEY).catch(() => null);
        if (ENDED.has(call?.status)) return;
      }
    };
  }
  return send;
}
