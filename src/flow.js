const YES = new Set(['yeah', 'yes', 'yep', 'ya']);
const NO = new Set(['nah', 'no', 'nope']);
const BUSY = new Set(['calling', 'texting', 'awaiting', 'submitting']);

// The rules of the demo. `send` and `replies` are passed in so tests can fake them.
export function createFlow({ send, replies, myNumber, text, replyWindowMs = 5 * 60_000, pageTimeoutMs = 60_000, log = console.log }) {
  let phase = 'idle';
  let run = 0;
  let stop = () => {};
  let timer;

  function move(next, message) {
    clearTimeout(timer);
    phase = next;
    if (next !== 'awaiting') { stop(); stop = () => {}; }
    if (message) log(message);
  }

  function onReply({ from, text: body }) {
    if (from !== myNumber) return log('Ignored a text from another number.');
    if (phase !== 'awaiting') return;
    const word = String(body).toLowerCase().replace(/[^a-z]/g, '');
    if (YES.has(word)) {
      move('submitting', 'Got "yeah". Waiting for the form page to submit...');
      timer = setTimeout(() => move('expired', 'The form page never submitted. Is it open? Nothing was submitted.'), pageTimeoutMs);
    } else if (NO.has(word)) {
      move('declined', 'Got "nah". Nothing submitted.');
    } else {
      log('Ignored a reply that was not yeah or nah.');
    }
  }

  async function trigger() {
    if (BUSY.has(phase)) { log('A run is already going.'); return false; }
    run += 1;
    try {
      if (send.call) {
        move('calling', 'New role dropped. Calling...');
        await send.call().catch((e) => log(`Call failed, sending the text anyway: ${e.message}`));
      }
      move('texting', 'Sending the role text...');
      stop = await replies.start(onReply); // before sending, so a fast reply counts
      await send.sms(text);
      phase = 'awaiting';
      log('Text sent. Waiting for your reply.');
      timer = setTimeout(() => move('expired', 'No reply. Nothing submitted.'), replyWindowMs);
      return true;
    } catch (e) {
      move('failed', `Stopped: ${e.message}`);
      return false;
    }
  }

  async function submit(forRun) {
    if (phase !== 'submitting' || forRun !== run) return false;
    move('done', 'Application submitted.'); // set first, so a second submit is refused
    const results = await Promise.allSettled([send.sms("done, you're in"), send.email()]);
    for (const r of results) if (r.status === 'rejected') log(`Confirmation failed: ${r.reason.message}`);
    return true;
  }

  return { trigger, submit, onReply, state: () => ({ phase, run }) };
}
