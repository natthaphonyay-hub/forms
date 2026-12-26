/* ด่านรหัส: app.bin เข้ารหัส AES-256-GCM ไม่มีรหัสอยู่ในไฟล์ใด
   รหัสทดลอง กุญแจมาจากรหัสเอง (PBKDF2) ข้อมูลอยู่ในเครื่องนี้ · รหัสส่วนตัว 16 ตัว ถามฐานกลาง ถูกแล้วได้กุญแจกับข้อมูลที่รหัสนั้นมีสิทธิ์เห็น */
(() => {
  const $ = (i) => document.getElementById(i), KEY = 'rs19k', ME = 'rs19u', SAY = 'rs19s', APP = '', base = new URL('.', document.currentScript.src).href;
  const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const say = (t, n) => { $('say').textContent = t; if (n != null) $('bar').value = n; };
  const bin = fetch(base + 'app.bin?v=8469c80faf').then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }); bin.catch(() => {});
  let central = null, leaving = false;                              // central = {url, code, state?, v, me} เมื่อเข้าด้วยรหัสส่วนตัว
  let worker, seq = 0, assets = {}; const waiting = new Map();

  async function open(raw, pass) {
    let B; const again = !!raw;
    try { B = await bin; } catch { return fail('โหลดไฟล์โปรแกรมไม่ได้ ตรวจอินเทอร์เน็ตแล้วโหลดหน้านี้ใหม่'); }
    const salt = B.slice(0, 16), iv = B.slice(16, 28), data = B.slice(28);
    try {
      if (!raw) {
        const m = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
        raw = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 }, m, 256);
      }
      const unlock = async (r) => crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', r, 'AES-GCM', false, ['decrypt']), data);
      let zip; const code = (pass || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      try { zip = await unlock(raw); } catch (e) {
        if (again || !APP || code.length !== 16) throw e;            // ไม่ใช่รหัสทดลอง และหน้าตาเป็นรหัสส่วนตัว
        const r = await login(code);
        raw = unb64(r.key); central = { url: APP, code, state: r.state, v: r.v, me: r.me };
        try { zip = await unlock(raw); } catch { throw new Error('โปรแกรมบนเว็บกับฐานกลางเป็นคนละรุ่น แจ้งผู้ดูแล'); }
        sessionStorage.setItem(ME, code);
      }
      sessionStorage.setItem(KEY, b64(raw));                      // โหลดหน้าใหม่ในแท็บเดิมไม่ต้องใส่รหัสซ้ำ ปิดแท็บแล้วหาย
      await start(zip);
    } catch (e) {
      sessionStorage.removeItem(KEY); sessionStorage.removeItem(ME); central = null; worker?.terminate();
      fail(e.name === 'OperationError' ? (again ? 'โปรแกรมมีรุ่นใหม่ ใส่รหัสอีกครั้ง' : 'รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง') : e.message || 'เปิดโปรแกรมไม่สำเร็จ โหลดหน้านี้ใหม่');
    }
  }
  async function login(code) {
    $('go').textContent = 'กำลังเข้าฐานกลาง';
    let r;
    try { r = await (await fetch(APP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ op: 'login', code }), credentials: 'omit', referrerPolicy: 'no-referrer' })).json(); }
    catch { throw new Error('ต่อฐานกลางไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); }
    if (!r.ok) throw new Error(r.error || 'เข้าฐานกลางไม่สำเร็จ ลองใหม่อีกครั้ง');
    return r;
  }
  function fail(t) {
    $('go').textContent = 'เปิดโปรแกรม';
    $('f').hidden = false; $('wait').hidden = true; $('go').disabled = false;
    $('err').textContent = t; $('pw').setAttribute('aria-invalid', 'true'); $('pw').focus(); $('pw').select();
  }
  /** ทะเบียนอยู่ในเบราว์เซอร์ที่เดียว เปิด 2 แท็บพร้อมกันจะเขียนทับกัน */
  async function onlyTab() {
    if (!navigator.locks) return;
    for (let i = 0; i < 12; i++) {
      if (await new Promise((ok) => navigator.locks.request('rs19-data', { ifAvailable: true }, (l) => { ok(!!l); return l && new Promise(() => {}); }))) return;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error('โปรแกรมเปิดอยู่ในอีกแท็บหนึ่ง ปิดแท็บนั้นก่อน แล้วกดเปิดใหม่');
  }
  const ask = (kind, a, move) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, [ok, no]); worker.postMessage({ id, kind, a }, move || []); });

  async function start(zip) {
    $('f').hidden = true; $('wait').hidden = false; say('กำลังเตรียมโปรแกรม ครั้งแรกโหลดราว 20 MB', 5);
    if (!central) await onlyTab();                                  // ฐานกลางเปิดหลายแท็บได้ แต่ละแท็บถือข้อมูลของตัวเอง
    worker = new Worker(base + 'worker.js?v=8469c80faf', { type: 'module' });
    worker.onmessage = ({ data: d }) => {
      if (d.say) return say(d.say, d.n);
      if (d.central) return heard(d.central);
      const w = waiting.get(d.id); waiting.delete(d.id);
      if (w) d.error ? w[0 + 1](new Error(d.error)) : w[0](d.r);
    };
    worker.onerror = () => { for (const [, no] of waiting.values()) no(new Error('เปิดโปรแกรมในเบราว์เซอร์นี้ไม่ได้ อัปเดตเบราว์เซอร์แล้วลองใหม่')); waiting.clear(); };
    const ui = await ask('start', { zip, central }, [zip]); if (central) central.state = null;
    say('กำลังเปิดหน้าจอ', 98);
    show(ui);
  }
  /** ข่าวจากฐานกลาง: s = ok ขึ้นครบ · send กำลังส่ง · wait ยังไม่ขึ้น · off ต่อไม่ได้แต่ไม่มีของค้าง · out รหัสถูกยกเลิก */
  let now = null, pulled = 0;
  function heard(d) {
    now = d; if (window.RS) mine(d.me);
    if (d.s === 'out') { sessionStorage.setItem(SAY, d.why); return away(); }
    document.dispatchEvent(new CustomEvent('central', { detail: d }));
  }
  const mine = (me) => Object.assign(window.RS, { me, boss: !me || me['ระดับ'] === 'ผู้ดูแล', view: me?.['ระดับ'] === 'ดูอย่างเดียว' });
  const pull = () => { if (central && !document.hidden && Date.now() - pulled > 10000) { pulled = Date.now(); worker.postMessage({ kind: 'pull' }); } };
  const away = () => { leaving = true; sessionStorage.removeItem(KEY); sessionStorage.removeItem(ME); location.hash = ''; location.reload(); };
  addEventListener('beforeunload', (e) => { if (!leaving && (now?.s === 'wait' || now?.s === 'send')) e.preventDefault(); });
  setInterval(pull, 60000); document.addEventListener('visibilitychange', pull);
  /** คู่มือเขียนไว้สำหรับรหัสทดลอง */
  const guide = (t) => central ? t.replace('ข้อมูลเก็บในเบราว์เซอร์ของเครื่องนี้เท่านั้น บันทึกออกมาเก็บเป็น Excel ได้ที่หน้าตั้งค่า', 'ข้อมูลอยู่ในฐานกลาง ทุกคนที่มีรหัสใช้ชุดเดียวกัน ไฟล์ Word อยู่ในแท็บนี้ ดาวน์โหลดก่อนปิด') : t;
  const mime = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', ttf: 'font/ttf', html: 'text/html' };
  function show(ui) {
    const url = (p, body) => assets[p] = URL.createObjectURL(new Blob([body ?? ui[p]], { type: mime[p.split('.').pop()] })), text = (p) => new TextDecoder().decode(ui[p]);
    for (const p in ui) if (/\.(svg|ttf)$/.test(p)) url(p);
    const map = { imports: {} };
    for (const p in ui) if (p.startsWith('js/')) map.imports['rs/' + p.slice(3)] = url(p);
    const im = document.createElement('script'); im.type = 'importmap'; im.nonce = '8469c80faf'; im.textContent = JSON.stringify(map); document.head.append(im);
    document.querySelector('link[rel=stylesheet]').remove();
    for (const p of ['css/base.css', 'css/theme.css']) {
      const l = document.createElement('style'); l.textContent = text(p).replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (m, f) => `url(${assets[f]})`); document.head.append(l);
    }
    const doc = new DOMParser().parseFromString(text('index.html'), 'text/html');
    document.body.className = ''; document.body.replaceChildren(...[...doc.body.children].map((x) => document.importNode(x, true)));
    document.title = 'ระบบชุดจัดซื้อ'; document.querySelector('meta[name=theme-color]').content = '#3f5c96';
    window.RS = {
      asset: (p) => assets[p], text: (p) => guide(text(p)), central: !!central, now: () => now, pull,
      /** หน้าตาเดียวกับ fetch ที่ core.js เคยใช้ */
      api: async (name, body) => { const j = JSON.parse(await ask('api', { name, body: JSON.stringify(body) })); return { ok: j.code === 200, status: j.code, json: async () => j['ตอบ'] }; },
      file: async (q) => {
        const { name, bytes } = await ask('file', { q: JSON.stringify(q) }), u = URL.createObjectURL(new Blob([bytes])), a = document.createElement('a');
        a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      },
      restore: async (file) => { const b = await file.arrayBuffer(); return ask('restore', { b }, [b]); },
      wipe: () => ask('wipe', {}), flush: () => ask('flush', {}), lock: away,
    };
    mine(central ? now.me : null);
    const s = document.createElement('script'); s.type = 'module'; s.src = assets['js/app.js']; document.body.append(s);
  }
  $('f').addEventListener('submit', (e) => {
    e.preventDefault(); const p = $('pw').value.trim(); $('err').textContent = ''; $('pw').removeAttribute('aria-invalid');
    if (!p) return fail('ใส่รหัสก่อน');
    $('go').disabled = true; open(null, p);
  });
  $('go').disabled = false;                                       // กดได้เมื่อหน้าพร้อมรับรหัสแล้ว
  const old = sessionStorage.getItem(KEY), code = sessionStorage.getItem(ME), why = sessionStorage.getItem(SAY);
  if (code && APP) central = { url: APP, code };
  sessionStorage.removeItem(SAY);
  if (why) fail(why); else if (old) { $('f').hidden = true; $('wait').hidden = false; say('กำลังเปิด', 2); open(unb64(old)); } else $('pw').focus();
})();
