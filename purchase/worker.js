/* รันโปรแกรม Python เดิมในเบราว์เซอร์ (Pyodide เก็บไว้ในเว็บนี้เอง ไม่เรียกจากเว็บอื่น) */
import { loadPyodide } from './rt/pyodide.mjs';
const here = new URL('.', import.meta.url).href, say = (t, n) => postMessage({ say: t, n });
let py, api, file, restore, cen = null, link = null;                   // cen = ฐานกลาง.py · link = {url, code} ของรหัสส่วนตัว
const net = self.fetch.bind(self);                                   // เก็บไว้คุยกับชีตกลางอย่างเดียว ตัวโปรแกรมออกเน็ตไม่ได้
const sync = (load) => link ? Promise.resolve() : new Promise((ok, no) => py.FS.syncfs(load, (e) => (e ? no(e) : ok())));
const QUIET = new Set(['alive', 'boot', 'job', 'settings', 'old']);      // คำสั่งอ่านอย่างเดียว ไม่ต้องเก็บลงเครื่องซ้ำ
const jobs = {
  async start({ zip, central }) {
    link = central; const first = link && (link.state ? Promise.resolve(link) : send({ op: 'sync' })); first?.catch(() => {});
    say('กำลังโหลดตัวโปรแกรม', 10);
    const libs = fetch(here + 'rt/lib.zip?v=8469c80faf').then((r) => { if (!r.ok) throw new Error('โหลดไฟล์โปรแกรมไม่ครบ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); return r.arrayBuffer(); });
    py = await loadPyodide({ indexURL: here + 'rt/', packageBaseUrl: here + 'rt/', env: { HOME: '/home/pyodide', RS19_DATA: link ? '/c' : '/data', ...(link && { RS19_CENTRAL: '1' }) } });
    say('กำลังโหลดตัวสร้าง Word', 45);
    await py.loadPackage(['lxml', 'markupsafe'], { messageCallback() {} });
    py.unpackArchive(await libs, 'zip', { extractDir: '/lib/rs19' });
    py.unpackArchive(zip, 'zip', { extractDir: '/app' });
    say(link ? 'กำลังเปิดฐานกลาง' : 'กำลังเปิดทะเบียนในเครื่องนี้', 70);
    if (!link) { py.FS.mkdirTree('/data'); py.FS.mount(py.FS.filesystems.IDBFS, {}, '/data'); await sync(true); }      // ฐานกลางไม่เก็บอะไรลงเครื่องนี้ ปิดแท็บแล้วหาย
    self.fetch = () => Promise.reject(new Error('ปิดไว้'));             // โหลดครบแล้ว จากนี้โปรแกรมต่อออกข้างนอกไม่ได้
    self.XMLHttpRequest = undefined; self.WebSocket = undefined;
    say('กำลังเริ่มโปรแกรม', 80);
    const m = py.runPython("import sys\nsys.path[:0] = ['/app', '/lib/rs19']\nimport webmain\nwebmain");
    api = m.call; file = m.file; restore = m.restore;
    if (link) {
      let got; try { got = await first; } catch { throw new Error('ต่อฐานกลางไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
      if (!got.state) throw new Error(got.error || 'เปิดฐานกลางไม่สำเร็จ ลองใหม่อีกครั้ง');
      cen = m.กลาง; link.v = got.v; link.me = got.me;
      if (cen.เริ่ม(JSON.stringify({ state: got.state }), got.me['ระดับ'])) {
        if (got.me['ระดับ'] !== 'ผู้ดูแล') throw new Error('ฐานกลางยังว่างอยู่ ให้ผู้ดูแลเข้าใช้ก่อน 1 ครั้ง');
        say('กำลังวางข้อมูลเริ่มต้นลงฐานกลาง', 90);
        const r = await trade(); if (!r.ok) throw new Error(r.why || 'วางข้อมูลเริ่มต้นไม่สำเร็จ ลองใหม่อีกครั้ง');
      } else tell('ok');
    }
    await sync(false);
    const ui = {}, walk = (d) => { for (const n of py.FS.readdir('/app/ui' + d)) if (n[0] !== '.') { const p = d + '/' + n; py.FS.isDir(py.FS.stat('/app/ui' + p).mode) ? walk(p) : ui[p.slice(1)] = py.FS.readFile('/app/ui' + p); } };
    walk('');
    return ui;
  },
  async api({ name, body }) {
    if (cen) return central(name, () => api(name, body), JSON.parse(body || '{}'));
    const r = api(name, body);
    if (!QUIET.has(name)) {
      try { await sync(false); } catch { return JSON.stringify({ code: 500, ตอบ: { error: 'เบราว์เซอร์เก็บข้อมูลลงเครื่องนี้ไม่ได้ พื้นที่อาจเต็มหรือเปิดแบบไม่ระบุตัวตนอยู่ บันทึกทะเบียนออกมาเก็บที่หน้าตั้งค่าก่อนปิดแท็บ' } }); }
    }
    return r;
  },
  async file({ q }) { const t = file(q), [name, b] = [t.get(0), t.get(1)], bytes = b.toJs(); b.destroy(); t.destroy(); return { name, bytes }; },
  async restore({ b }) { if (cen) { const r = JSON.parse(await central('restore', () => { const bad = restore(new Uint8Array(b)); return JSON.stringify(bad ? { code: 400, ตอบ: { error: bad } } : { code: 200, ตอบ: {} }); })); return r.code === 200 ? '' : r['ตอบ'].error; } const r = restore(new Uint8Array(b)); await sync(false); return r; },
  /** ก่อนล็อกหรือปิด: ส่งที่ค้างให้หมด คืน true เมื่อไม่มีอะไรค้าง */
  async flush() { if (cen?.ค้าง()) await alone(() => trade()); return !cen?.ค้าง(); },
  async wipe() { const rm = (d) => { for (const n of py.FS.readdir(d)) if (n !== '.' && n !== '..') { const p = d + '/' + n; if (py.FS.isDir(py.FS.stat(p).mode)) { rm(p); py.FS.rmdir(p); } else py.FS.unlink(p); } }; rm('/data'); await sync(false); return true; },
};

// ───────── ฐานกลาง (Google Sheet ผ่าน Apps Script) ─────────
const reply = (code, error, kind) => JSON.stringify({ code, ตอบ: { error, ชนิด: kind || 'ValueError' } });
const tell = (s, more) => postMessage({ central: { s, at: Date.now(), me: link.me, ...more } });
async function send(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 60000);
  try {                                                            // text/plain ไม่ต้องถามสิทธิ์ข้ามเว็บก่อน Apps Script ตอบคำถามแบบนั้นไม่ได้
    const r = await net(link.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...body, code: link.code }), credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal });
    return await r.json();
  } finally { clearTimeout(t); }
}
/** รับส่งกับชีต 1 รอบ · คืน {ok} หรือ {why} · undo = ไม่สำเร็จให้เอาของก่อนกดกลับมา */
async function trade(undo) {
  const out = cen.ต้องส่ง(), lost = (why, s = 'wait') => { if (undo) cen.ย้อน(); tell(cen.ค้าง() || s === 'out' ? s : 'off', { why }); return { why }; };
  if (out) tell('send');
  let r;
  try { r = await send(out ? { op: 'sync', ...JSON.parse(out) } : { op: 'sync', have: link.v }); } catch { return lost('ต่อฐานกลางไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
  if (r.kind === 'รหัส') return lost('รหัสนี้ถูกยกเลิกแล้ว ขอรหัสใหม่จากผู้ดูแล', 'out');
  if (!r.ok && r.kind !== 'ชน') return lost(r.error || 'ฐานกลางทำงานไม่สำเร็จ ลองใหม่อีกครั้ง');
  link.me = r.me; cen.ตั้งระดับ(r.me['ระดับ']);
  if (r.same) { tell(cen.ค้าง() ? 'send' : 'ok'); return { ok: true }; }
  const m = JSON.parse(cen.รับ(JSON.stringify({ state: r.state }), r.ok, !r.ok && !!undo));
  link.v = r.v;
  tell(cen.ค้าง() ? 'send' : 'ok', { changed: m['เปลี่ยน'], clash: m['ชน'] });
  return r.ok ? { ok: true } : { clash: true, why: 'มีคนแก้ข้อมูลนี้จากเครื่องอื่นไปก่อน จึงยังไม่ได้บันทึก ดูข้อมูลล่าสุดแล้วทำอีกครั้ง' };
}
let hold = Promise.resolve(), queued = false, again = 0;             // คุยกับชีตทีละรอบ
const alone = (f) => { const p = hold.then(f); hold = p.catch(() => {}); return p; };
/** ส่งเบื้องหลัง กดติดกันหลายครั้งรวมเป็นรอบเดียว · ส่งไม่ได้ลองใหม่เองใน 15 วินาที */
function later() {
  clearTimeout(again);
  if (queued) return; queued = true;
  alone(async () => { queued = false; const r = await trade(); if (cen.ค้าง()) { if (r.ok || r.clash) later(); else again = setTimeout(later, 15000); } }).catch((e) => console.error(e));
}
const NEW = (name, body) => name === 'set.new' || (['vendor.save', 'item.save'].includes(name) && !body['รหัส']);      // ของใหม่ เลขชนกันทำซ้ำได้ เลขถัดไปจะว่าง
async function central(name, run, body = {}) {
  const kind = cen.ชนิด(name), no = cen.ห้าม(name);
  if (kind === 'อ่าน' || no) return run();
  if (kind === 'ตามหลัง') {
    if (name === 'set.create' || name === 'set.files') { const p = await alone(() => trade()); if (!p.ok && !p.clash) return reply(400, p.why); }      // เอกสารต้องสร้างจากข้อมูลล่าสุด
    const r = run(); if (cen.ค้าง()) later(); return r;
  }
  return alone(async () => {
    for (let i = 0; ; i++) {
      for (let j = 0; j < 3 && cen.ค้าง(); j++) { const p = await trade(); if (!p.ok && !p.clash) return reply(400, p.why); }
      cen.ถ่ายไว้();
      const r = run();
      if (JSON.parse(r).code !== 200 || !cen.ค้าง()) return r;
      const p = await trade(true);
      if (p.ok) return r;
      if (!p.clash || i || !NEW(name, body)) return reply(400, p.why, p.clash ? 'แก้ซ้อน' : 'ValueError');
    }
  });
}

let line = Promise.resolve();                                       // ทำทีละคำสั่งเหมือนโปรแกรมบนเครื่อง
onmessage = ({ data: { id, kind, a } }) => { if (kind === 'pull') { if (cen) later(); return; } line = line.then(async () => { try { postMessage({ id, r: await jobs[kind](a) }); } catch (e) { console.error(e); postMessage({ id, error: String(e.message || e).trim().split('\n').pop() }); } }); };
