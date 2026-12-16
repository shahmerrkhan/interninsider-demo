import http from 'node:http';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../public/form.html', import.meta.url));

export function createServer({ flow, role, profile }) {
  return http.createServer((req, res) => {
    const reply = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      res.end(body);
    };
    if (req.method === 'GET' && req.url === '/') return reply(200, page, 'text/html; charset=utf-8');
    if (req.method === 'GET' && req.url === '/state') return reply(200, JSON.stringify({ ...flow.state(), role, profile }));
    // Requiring JSON stops other websites open in your browser from posting here.
    if (req.method === 'POST' && req.url === '/apply' && req.headers['content-type'] === 'application/json') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; if (body.length > 1000) req.destroy(); });
      req.on('end', async () => {
        let run;
        try { run = JSON.parse(body).run; } catch { return reply(400, '{}'); }
        reply((await flow.submit(run)) ? 200 : 409, '{}');
      });
      return;
    }
    reply(404, '{}');
  });
}
