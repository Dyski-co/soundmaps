/* Runs the real Code.gs behind a local web address, so the browser tests can use the site against it.
   node tests/server.js 8765    then the browser test sends the site's Apps Script calls here. */
const http = require('http');
const { make } = require('./gas');

let t = make({ now: process.env.NOW || '2026-12-01T10:00:00Z' });
const port = Number(process.argv[2] || 8765);

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const send = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); };
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    try {
      const q = Object.fromEntries(u.searchParams);
      if (u.pathname === '/exec' && req.method === 'GET') return send(t.get(q));
      if (u.pathname === '/exec' && req.method === 'POST') return send(t.post(JSON.parse(body)));
      if (u.pathname === '/admin/reset') { t = make({ now: q.now || '2026-12-01T10:00:00Z' }); return send({ ok: true }); }
      if (u.pathname === '/admin/pair') { t.ui.answer = 'YES'; t.g('pairEveryoneWaiting')(); t.g('approveProposedPairs')(); return send({ pairs: t.rows('Pairs') }); }
      if (u.pathname === '/admin/state') return send({ people: t.rows('People'), pairs: t.rows('Pairs'), invites: t.g('SpreadsheetApp').getActive().getSheetByName('Invites') ? t.rows('Invites') : [], files: Object.keys(t.files), mail: t.mail });
      if (u.pathname === '/admin/publish') {
        const row = Number(q.row);
        t.g('set_')('Pairs', row, 'bandcamp embed', '<iframe src="https://bandcamp.com/EmbeddedPlayer/album=1/track=2"></iframe>');
        t.setActive('Pairs', row); t.g('publishSelected')();
        return send({ ok: true });
      }
      send({ error: 'unknown' }, 404);
    } catch (e) { send({ error: String(e.stack || e) }, 500); }
  });
}).listen(port, () => console.log('fake Apps Script on ' + port));
