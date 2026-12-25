// Three phones in one study room against a local MQTT broker: split, talk, answer again, a phone leaving, a late
// joiner, a reload, the end screen. Run: ROOM_DEPS=<dir with node_modules of aedes + ws> KATEX_DIR=<katex dist>
// node tools/room_test.mjs [shots dir]   (needs Playwright)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const deps = createRequire(path.join(process.env.ROOM_DEPS || process.cwd(), 'x.js'));
const { chromium, devices } = require('playwright');
const { Aedes } = deps('aedes'), { WebSocketServer, createWebSocketStream } = deps('ws');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), shots = process.argv[2];
const types = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' };
const server = http.createServer((req, res) => {
  let u = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/varro/, '');
  if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/varro/`;
const broker = await Aedes.createBroker(), wss = new WebSocketServer({ port: 0 });
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
let relayed = 0, plain = 0; broker.on('publish', (p) => { if (!p.topic.startsWith('$')) { relayed++; if (!/^varro\/room\/[0-9a-f]{24}$/.test(p.topic) || /"k"|ece-100|roomtest/.test(p.payload.toString('latin1'))) plain++; } });
const BROKERS = [`ws://127.0.0.1:${wss.address().port}/mqtt`, 'ws://127.0.0.1:9/mqtt']; // the second one is dead on purpose

const browser = await chromium.launch(), errors = [];
const phone = async (name) => {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.addInitScript((b) => { window.VROOM_BROKERS = b; }, BROKERS);
  if (process.env.KATEX_DIR) await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/KaTeX\/0\.16\.9\/(.*)/, (r) => { const f = path.join(process.env.KATEX_DIR, r.request().url().split('/0.16.9/')[1]); fs.existsSync(f) ? r.fulfill({ path: f }) : r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load|WebSocket/.test(m.text())) errors.push(name + ': ' + m.text()); });
  return p;
};
const URL_ = base + 'room/?r=roomtest01&c=ece-100';
const ok = (c, what) => { if (!c) { errors.push('FAILED: ' + what); console.log('  ✗ ' + what); } else console.log('  ✓ ' + what); };
const text = (p) => p.locator('#vroom').innerText();
const waitText = async (p, re, what) => { try { await p.waitForFunction((s) => new RegExp(s, 'i').test(document.getElementById('vroom').innerText), re.source, { timeout: 8000 }); ok(true, what); } catch (e) { ok(false, what + ' (saw: ' + (await text(p)).replace(/\s+/g, ' ').slice(0, 160) + ')'); } };
const tap = (p, v) => p.locator(`.rm-three button[data-v="${v}"]`).click();
const shot = async (p, n) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, n + '.png') }); } };

// the front door
const A = await phone('A'); await A.goto(base + 'room/'); await waitText(A, /Open a room/, 'front door'); await shot(A, '0-door');
await A.locator('.rm-ch button[data-c="phys-150"]').click(); await A.locator('#rm-open').click(); await A.waitForURL(/r=[a-z0-9]{10}&c=phys-150/); ok(true, 'opening a room makes a 10-character link');
await A.goto(URL_); await waitText(A, /Only you so far/, 'A alone in the lobby');
const B = await phone('B'), C = await phone('C'); await B.goto(URL_); await C.goto(URL_);
for (const [n, p] of [['A', A], ['B', B], ['C', C]]) await waitText(p, /3 in the room/, n + ' sees three people');
await shot(A, '1-lobby');
const deck = await A.evaluate(() => VROOM.deckFor('roomtest01', 'ece-100').map((c) => c[2]));
await B.locator('#rm-start').click();
for (const p of [A, B, C]) await waitText(p, /1 of 8[\s\S]*On your own/, 'card 1 on every phone');
// card 1: right, wrong, not sure -> the room is split
const T = (i) => deck[i], F = (i) => 1 - deck[i];
await tap(A, T(0)); await waitText(A, /Waiting for 2/, 'A waits for two'); await shot(A, '2-waiting');
await tap(B, F(0)); await tap(C, 2);
for (const p of [A, B, C]) await waitText(p, /The room is split/, 'split shown, no answer yet');
ok(!/True\.|False\./.test((await text(A)).split('The room is split')[0]), 'the answer is not given away before the second round'); await shot(B, '3-split');
await tap(A, T(0)); await tap(B, T(0)); await tap(C, T(0));
for (const p of [A, B, C]) await waitText(p, /Right before talking\s*1 of 3[\s\S]*Right after\s*3 of 3[\s\S]*Talking helped/, 'before 1 of 3, after 3 of 3');
await shot(C, '4-reveal');
await C.locator('#rm-next').click();
// card 2: everyone right at once
for (const p of [A, B, C]) { await waitText(p, /2 of 8/, 'card 2'); await tap(p, T(1)); }
for (const p of [A, B]) await waitText(p, /whole room agreed/, 'unanimous and right: straight to the reason');
await A.locator('#rm-next').click();
// card 3: everyone wrong
for (const p of [A, B, C]) { await waitText(p, /3 of 8/, 'card 3'); await tap(p, F(2)); }
await waitText(B, /whole room fell for it[\s\S]*|Still open/, 'unanimous and wrong: a shared miss'); await shot(B, '5-fell');
await B.locator('#rm-next').click();
// card 4: C leaves; the room does not wait for them
await waitText(C, /4 of 8/, 'card 4'); await C.close();
await tap(A, T(3)); await tap(B, T(3)); await waitText(A, /whole room agreed/, 'the room moves on without the phone that left');
await A.locator('#rm-next').click();
// card 5: a late joiner gets the room as it is; A reloads and keeps its place
const D = await phone('D'); await D.goto(URL_); await waitText(D, /5 of 8[\s\S]*On your own/, 'late joiner lands on card 5');
await A.reload(); await waitText(A, /5 of 8/, 'a reload comes back to card 5');
await tap(A, T(4)); await tap(B, F(4)); await tap(D, T(4));
for (const p of [A, B, D]) await waitText(p, /The room is split/, 'split again');
await tap(A, T(4)); await tap(B, F(4)); await waitText(A, /Waiting for 1/, 'waiting for D'); await A.locator('#rm-skip').click();
await waitText(B, /Right after\s*1 of 2|Right after\s*2 of 3/, 'Don’t wait shows the round');
await B.locator('#rm-next').click();
for (let i = 5; i < 8; i++) { for (const p of [A, B, D]) { await waitText(p, new RegExp(`${i + 1} of 8[\\s\\S]*On your own`), 'card ' + (i + 1)); await tap(p, T(i)); } await waitText(D, /whole room agreed/, 'agreed'); await D.locator('#rm-next').click(); }
for (const p of [A, B, D]) await waitText(p, /6\s*of 8 cleared together[\s\S]*Still open for the room/, 'the same end screen: 6 of 8');
await shot(A, '6-end');
await D.locator('#rm-more').click(); for (const p of [A, B, D]) await waitText(p, /9 of 16/, 'eight more cards for everyone');
ok(relayed > 20 && plain === 0, `${relayed} messages through the relay, none readable`);
// the home row and the about page
const H = await phone('H'); await H.goto(base); await H.waitForSelector('#room a'); ok(true, 'home row'); await H.locator('#room').scrollIntoViewIfNeeded(); await shot(H, '7-home');
await H.goto(base + 'about/'); await H.locator('#ab-count').click(); ok(await H.evaluate(() => localStorage.getItem('skipgc') === 't'), 'about: counting switched off'); await shot(H, '8-about');
await browser.close(); server.close(); wss.close(); broker.close();
if (errors.length) { console.log('\n' + errors.join('\n')); process.exit(1); }
console.log('\nstudy room: all clear');
