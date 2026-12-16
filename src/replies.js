// Finds incoming texts by polling Telnyx. To switch to webhooks, replace this file:
// start(onMessage) must call onMessage({ from, text }) and resolve to a stop function.
const LIST = 'detail_records?filter[record_type]=messaging&sort=-created_at&page[size]=20';

export function createReplies({ apiKey, intervalMs = 2000, fetch = globalThis.fetch, log = console.log }) {
  async function get(path) {
    const res = await fetch(`https://api.telnyx.com/v2/${path}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Telnyx ${res.status} while checking replies`);
    return (await res.json()).data;
  }
  const inbound = async () => (await get(LIST)).filter((r) => r.direction === 'inbound');

  async function start(onMessage) {
    const seen = new Set((await inbound()).map((r) => r.id)); // old replies never count
    let stopped = false;
    let timer;
    let lastError;
    async function poll() {
      try {
        for (const record of (await inbound()).reverse()) {
          if (stopped) return;
          if (seen.has(record.id)) continue;
          const message = await get(`messages/${record.id}`);
          if (stopped) return;
          seen.add(record.id);
          onMessage({ from: message.from?.phone_number, text: message.text ?? '' });
        }
        lastError = undefined;
      } catch (e) {
        if (e.message !== lastError) log(`${e.message} (still trying)`);
        lastError = e.message;
      }
      if (!stopped) timer = setTimeout(poll, intervalMs);
    }
    timer = setTimeout(poll, intervalMs);
    return () => { stopped = true; clearTimeout(timer); };
  }

  return { start };
}
