/* รันโปรแกรม Python เดิมในเบราว์เซอร์ (Pyodide เก็บไว้ในเว็บนี้เอง ไม่เรียกจากเว็บอื่น) */
import { loadPyodide } from './rt/pyodide.mjs';
const here = new URL('.', import.meta.url).href, say = (t, n) => postMessage({ say: t, n });
let py, api, file, restore;
const sync = (load) => new Promise((ok, no) => py.FS.syncfs(load, (e) => (e ? no(e) : ok())));
const QUIET = new Set(['alive', 'boot', 'job', 'settings', 'old']);      // คำสั่งอ่านอย่างเดียว ไม่ต้องเก็บลงเครื่องซ้ำ
const jobs = {
  async start({ zip }) {
    say('กำลังโหลดตัวโปรแกรม', 10);
    const libs = fetch(here + 'rt/lib.zip?v=46208301fd').then((r) => { if (!r.ok) throw new Error('โหลดไฟล์โปรแกรมไม่ครบ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); return r.arrayBuffer(); });
    py = await loadPyodide({ indexURL: here + 'rt/', packageBaseUrl: here + 'rt/', env: { HOME: '/home/pyodide', RS19_DATA: '/data' } });
    say('กำลังโหลดตัวสร้าง Word', 45);
    await py.loadPackage(['lxml', 'markupsafe'], { messageCallback() {} });
    py.unpackArchive(await libs, 'zip', { extractDir: '/lib/rs19' });
    py.unpackArchive(zip, 'zip', { extractDir: '/app' });
    say('กำลังเปิดทะเบียนในเครื่องนี้', 70);
    py.FS.mkdirTree('/data'); py.FS.mount(py.FS.filesystems.IDBFS, {}, '/data'); await sync(true);
    self.fetch = () => Promise.reject(new Error('ปิดไว้'));             // โหลดครบแล้ว จากนี้โปรแกรมต่อออกข้างนอกไม่ได้
    self.XMLHttpRequest = undefined; self.WebSocket = undefined;
    say('กำลังเริ่มโปรแกรม', 80);
    const m = py.runPython("import sys\nsys.path[:0] = ['/app', '/lib/rs19']\nimport webmain\nwebmain");
    api = m.call; file = m.file; restore = m.restore;
    await sync(false);
    const ui = {}, walk = (d) => { for (const n of py.FS.readdir('/app/ui' + d)) if (n[0] !== '.') { const p = d + '/' + n; py.FS.isDir(py.FS.stat('/app/ui' + p).mode) ? walk(p) : ui[p.slice(1)] = py.FS.readFile('/app/ui' + p); } };
    walk('');
    return ui;
  },
  async api({ name, body }) {
    const r = api(name, body);
    if (!QUIET.has(name)) {
      try { await sync(false); } catch { return JSON.stringify({ code: 500, ตอบ: { error: 'เบราว์เซอร์เก็บข้อมูลลงเครื่องนี้ไม่ได้ พื้นที่อาจเต็มหรือเปิดแบบไม่ระบุตัวตนอยู่ บันทึกทะเบียนออกมาเก็บที่หน้าตั้งค่าก่อนปิดแท็บ' } }); }
    }
    return r;
  },
  async file({ q }) { const t = file(q), [name, b] = [t.get(0), t.get(1)], bytes = b.toJs(); b.destroy(); t.destroy(); return { name, bytes }; },
  async restore({ b }) { const r = restore(new Uint8Array(b)); await sync(false); return r; },
  async wipe() { const rm = (d) => { for (const n of py.FS.readdir(d)) if (n !== '.' && n !== '..') { const p = d + '/' + n; if (py.FS.isDir(py.FS.stat(p).mode)) { rm(p); py.FS.rmdir(p); } else py.FS.unlink(p); } }; rm('/data'); await sync(false); return true; },
};
let line = Promise.resolve();                                       // ทำทีละคำสั่งเหมือนโปรแกรมบนเครื่อง
onmessage = ({ data: { id, kind, a } }) => { line = line.then(async () => { try { postMessage({ id, r: await jobs[kind](a) }); } catch (e) { console.error(e); postMessage({ id, error: String(e.message || e).trim().split('\n').pop() }); } }); };
