/* ด่านรหัส: app.bin เข้ารหัส AES-256-GCM กุญแจมาจากรหัสผ่าน PBKDF2 รหัสผิดเปิดไม่ออก ไม่มีรหัสอยู่ในไฟล์ใด */
(() => {
  const $ = (i) => document.getElementById(i), KEY = 'rs19k', base = new URL('.', document.currentScript.src).href;
  const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))), unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const say = (t, n) => { $('say').textContent = t; if (n != null) $('bar').value = n; };
  const bin = fetch(base + 'app.bin?v=9c21a2260e').then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }); bin.catch(() => {});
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
      const k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const zip = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, data);
      sessionStorage.setItem(KEY, b64(raw));                      // โหลดหน้าใหม่ในแท็บเดิมไม่ต้องใส่รหัสซ้ำ ปิดแท็บแล้วหาย
      await start(zip);
    } catch (e) {
      sessionStorage.removeItem(KEY);
      fail(e.name === 'OperationError' ? (again ? 'โปรแกรมมีรุ่นใหม่ ใส่รหัสอีกครั้ง' : 'รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง') : e.message || 'เปิดโปรแกรมไม่สำเร็จ โหลดหน้านี้ใหม่');
    }
  }
  function fail(t) {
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
    await onlyTab();
    worker = new Worker(base + 'worker.js?v=9c21a2260e', { type: 'module' });
    worker.onmessage = ({ data: d }) => {
      if (d.say) return say(d.say, d.n);
      const w = waiting.get(d.id); waiting.delete(d.id);
      if (w) d.error ? w[0 + 1](new Error(d.error)) : w[0](d.r);
    };
    worker.onerror = () => { for (const [, no] of waiting.values()) no(new Error('เปิดโปรแกรมในเบราว์เซอร์นี้ไม่ได้ อัปเดตเบราว์เซอร์แล้วลองใหม่')); waiting.clear(); };
    const ui = await ask('start', { zip }, [zip]);
    say('กำลังเปิดหน้าจอ', 98);
    show(ui);
  }
  const mime = { js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', ttf: 'font/ttf', html: 'text/html' };
  function show(ui) {
    const url = (p, body) => assets[p] = URL.createObjectURL(new Blob([body ?? ui[p]], { type: mime[p.split('.').pop()] })), text = (p) => new TextDecoder().decode(ui[p]);
    for (const p in ui) if (/\.(svg|ttf)$/.test(p)) url(p);
    const map = { imports: {} };
    for (const p in ui) if (p.startsWith('js/')) map.imports['rs/' + p.slice(3)] = url(p);
    const im = document.createElement('script'); im.type = 'importmap'; im.nonce = '9c21a2260e'; im.textContent = JSON.stringify(map); document.head.append(im);
    document.querySelector('link[rel=stylesheet]').remove();
    for (const p of ['css/base.css', 'css/theme.css']) {
      const l = document.createElement('style'); l.textContent = text(p).replace(/url\(\.\.\/(fonts\/[^)]+)\)/g, (m, f) => `url(${assets[f]})`); document.head.append(l);
    }
    const doc = new DOMParser().parseFromString(text('index.html'), 'text/html');
    document.body.className = ''; document.body.replaceChildren(...[...doc.body.children].map((x) => document.importNode(x, true)));
    document.title = 'ระบบชุดจัดซื้อ';
    window.RS = {
      asset: (p) => assets[p], text,
      /** หน้าตาเดียวกับ fetch ที่ core.js เคยใช้ */
      api: async (name, body) => { const j = JSON.parse(await ask('api', { name, body: JSON.stringify(body) })); return { ok: j.code === 200, status: j.code, json: async () => j['ตอบ'] }; },
      file: async (q) => {
        const { name, bytes } = await ask('file', { q: JSON.stringify(q) }), u = URL.createObjectURL(new Blob([bytes])), a = document.createElement('a');
        a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      },
      restore: async (file) => { const b = await file.arrayBuffer(); return ask('restore', { b }, [b]); },
      wipe: () => ask('wipe', {}),
      lock: () => { sessionStorage.removeItem(KEY); location.hash = ''; location.reload(); },
    };
    const s = document.createElement('script'); s.type = 'module'; s.src = assets['js/app.js']; document.body.append(s);
  }
  $('f').addEventListener('submit', (e) => {
    e.preventDefault(); const p = $('pw').value.trim(); $('err').textContent = ''; $('pw').removeAttribute('aria-invalid');
    if (!p) return fail('ใส่รหัสก่อน');
    $('go').disabled = true; open(null, p);
  });
  $('go').disabled = false;                                       // กดได้เมื่อหน้าพร้อมรับรหัสแล้ว
  const old = sessionStorage.getItem(KEY);
  if (old) { $('f').hidden = true; $('wait').hidden = false; say('กำลังเปิด', 2); open(unb64(old)); } else $('pw').focus();
})();
