# Intern Insider demo (throwaway, 60s video)
- `npm start` runs it, `npm test` tests with all sending faked.
- Never print or ask for values in `.env`.
- No real text, call or email without the user's OK. Telnyx trial limits are tight.
- Replies are polled (`src/replies.js`). Don't build webhooks.
- Keep it small: no libraries, no database, no real applying.
