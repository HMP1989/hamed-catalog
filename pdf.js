// ساخت PDF کاتالوگ، بدون کتابخانه: هر صفحه روی canvas کشیده می‌شود (تا فارسی درست بیفتد) و داخل PDF می‌رود.
async function catalogPDF(data, { fa, faText, date }) {
  await Promise.all([400, 600, 700].map(w => document.fonts.load(`${w} 40px Vazirmatn`, 'گروه ۱۲'))); await document.fonts.load('60px Pinyon', 'Molybden');
  const W = 1654, H = 2339, M = 90, load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src });
  const art = document.querySelector('#wave-art'), ns = 'xmlns="http://www.w3.org/2000/svg"';
  const wave = await load('data:image/svg+xml,' + encodeURIComponent(`<svg ${ns} width="801" height="768" viewBox="0 0 534 512">${art.querySelector('defs').outerHTML}${art.querySelector('symbol').innerHTML}</svg>`));
  const veins = await load('images/veins.webp');
  const pages = []; let c, g, y;
  const text = (t, x, y, size, o = {}) => {
    g.font = `${o.w || 400} ${size}px ${o.f || 'Vazirmatn'}`; g.fillStyle = o.c || '#F3F6F9'; g.textAlign = o.a || 'right'; g.direction = o.d || 'rtl';
    if (o.max) while (g.measureText(t).width > o.max && size > 20) g.font = `${o.w || 400} ${--size}px ${o.f || 'Vazirmatn'}`;
    g.fillText(t, x, y);
  };
  // شکستن متن به خط‌های هم‌عرض ستون
  const wrap = (str, width, font) => { g.font = font; const out = []; for (const l of str.split('\n')) { let s = ''; for (const w of l.split(' ')) { if (s && g.measureText(s + ' ' + w).width > width) { out.push(s); s = w } else s = s ? s + ' ' + w : w } out.push(s) } return out };
  const page = () => {
    c = document.createElement('canvas'); c.width = W; c.height = H; g = c.getContext('2d'); pages.push(c);
    const b = g.createLinearGradient(0, 0, W, 0); b.addColorStop(0, '#10264C'); b.addColorStop(.55, '#10264C'); b.addColorStop(1, '#061024'); g.fillStyle = b; g.fillRect(0, 0, W, H);
    g.globalAlpha = .05; if (veins) cover(veins, 0, 0, W, H); g.globalAlpha = 1;
    for (const flip of [0, 1]) { g.save(); if (flip) { g.translate(W, H); g.rotate(Math.PI) } g.drawImage(wave, 0, 0, 430, 413); g.restore() }   // موج‌های طلایی
    if (pages.length === 1) {
      text('هوالرزاق', W / 2, 95, 34, { a: 'center', c: '#A9B8C7' }); text(data.name, W / 2, 205, 68, { a: 'center', w: 700, max: 900 });
      text(data.nameEn, W / 2, 285, 66, { a: 'center', f: 'Pinyon', c: '#EDBB55', d: 'ltr', max: 900 }); text('قیمت‌ها در تاریخ ' + date, W / 2, 360, 34, { a: 'center', c: '#A9B8C7' }); y = 420;
    } else { text(data.name, W - M, 110, 40, { w: 700 }); y = 180 }
  };
  const cover = (im, x, y, w, h, fit) => { const k = Math[fit ? 'min' : 'max'](w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih); g.restore() };
  page();
  for (const p of data.products) {
    const ims = await Promise.all(p.photos.map(f => load(f.src))), PW = 600, rowsOf = Math.ceil(p.photos.length / 2), cell = PW / 2;
    const one = p.photos.length === 1, ph = one ? 480 : rowsOf * (cell + 60), 
      more = [...(p.specs?.length ? wrap(p.specs.map(x => `${x.name}: ${faText(x.value)}`.replace(/ /g, '\u00a0')).join(' | '), 800, '600 31px Vazirmatn').map(l => [l, 600]) : []), ...(p.desc ? wrap(p.desc, 800, '400 31px Vazirmatn').map(l => [l, 400]) : [])],
      h = Math.max(ph, 190 + p.sizes.length * 100 + (more.length ? 30 + more.length * 50 : 0)) + 50;
    if (y + h > H - 150 && y > 430) page();
    p.photos.forEach((f, i) => { // هر رنگ یک خانه
      const w = one ? PW : cell - 8, x = W - M - w - (one ? 0 : i % 2 * (cell + 8)), yy = y + (one ? 0 : (i >> 1) * (cell + 60)), hh = one ? 420 : cell - 8;
      const r = g.createRadialGradient(x + w / 2, yy + hh / 2, 0, x + w / 2, yy + hh / 2, w * .75); r.addColorStop(0, '#4F78B4'); r.addColorStop(1, '#1D3A6B'); g.fillStyle = r; g.fillRect(x, yy, w, hh);
      if (ims[i]) cover(ims[i], x, yy, w, hh, f.turn); text(f.color, x + w / 2, yy + hh + 42, 30, { a: 'center' });
    });
    const R = W - M - PW - 60, L = M; let t = y + 50;
    text(p.name, R, t, 50, { w: 700, max: p.on ? R - L : R - L - 260 }); if (!p.on) text('فعلاً موجود نیست', L, t, 32, { a: 'left', c: '#F3C9C2', w: 600 });
    t += 75; text('سایز', R, t, 30, { c: '#A9B8C7' }); text('قیمت (ریال)', R - 330, t, 30, { a: 'center', c: '#A9B8C7' }); text('در هر بسته', L, t, 30, { a: 'left', c: '#A9B8C7' });
    t += 25;
    for (const z of p.sizes) { g.fillStyle = '#34568A'; g.fillRect(L, t, R - L, 2); text(faText(z.size), R, t + 64, 44, { w: 700, max: 170 }); text(fa(z.price), R - 330, t + 64, 44, { a: 'center', w: 600, max: 340 }); text(fa(z.pack) + ' عدد', L, t + 64, 38, { a: 'left', max: 230 }); t += 100 }
    t += 10; for (const [l, w] of more) { t += 50; text(l, R, t, 31, { w, c: '#D5DEE8', max: 814 }) }
    y += h + 30;
  }
  if (data.notes) { // متن پایین کاتالوگ، خط‌های بلند شکسته می‌شوند
    const lines = wrap(faText(data.notes), 1000, '600 38px Vazirmatn');
    if (y + 40 + Math.min(lines.length, 25) * 72 > H - 110) page();
    y += 40;
    for (const l of lines) { if (y + 50 > H - 110) { page(); y += 40 } text(l, W / 2, y + 40, 38, { a: 'center', w: 600 }); y += 72 }
  }
  pages.forEach((q, i) => { g = q.getContext('2d'); if (pages.length > 1) text(`صفحه‌ی ${fa(i + 1)} از ${fa(pages.length)}`, M, H - 50, 28, { a: 'left', c: '#A9B8C7' }) });

  // نوشتن فایل PDF
  const out = [], enc = new TextEncoder(), at = []; let len = 0;
  const put = d => { const u = typeof d === 'string' ? enc.encode(d) : d; out.push(u); len += u.length };
  const obj = (n, d, bin) => { at[n] = len; put(`${n} 0 obj\n${d}\n`); if (bin) { put('stream\n'); put(bin); put('\nendstream\n') } put('endobj\n') };
  put('%PDF-1.4\n%\u00e2\u00e3\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (let i = 0; i < pages.length; i++) {
    const n = 3 + i * 3, blob = await new Promise(r => pages[i].toBlob(r, 'image/jpeg', .9)), jpg = new Uint8Array(await blob.arrayBuffer()), s = enc.encode('q 595 0 0 842 0 0 cm /I Do Q');
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n + 1} 0 R>>>>/Contents ${n + 2} 0 R>>`);
    obj(n + 1, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`, jpg);
    obj(n + 2, `<</Length ${s.length}>>`, s);
  }
  const x = len, n = at.length;
  put(`xref\n0 ${n}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(out, { type: 'application/pdf' });
}
