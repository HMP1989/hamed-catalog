{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const fa = n => Number(n).toLocaleString('fa-IR');
const faText = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const en = s => String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const num = s => Number(en(s).replace(/\D/g, '')) || 0;
const copy = o => JSON.parse(JSON.stringify(o));
const persian = d => new Date(d).toLocaleDateString('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric' });
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- نگه‌داری اطلاعات (در وردپرس این دو تابع عوض می‌شوند) ---------- */
const KEY = 'hamed-catalog-v1';
let data = copy(START);
try { data = JSON.parse(localStorage.getItem(KEY)) || data } catch {}
data.notes ??= START.notes;               // اطلاعاتی که قبل از اضافه شدن متن ذخیره شده
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); return true } catch { return false } };

/* ---------- کاتالوگ ---------- */
const pick = {};                        // انتخاب رنگ و سایز هر محصول
let cat = '';

function drawCatalog() {
  $('#c-name').textContent = data.name; $('#c-en').textContent = data.nameEn;
  $('#c-date').textContent = 'آخرین تغییر قیمت: ' + persian(data.updated);
  const cats = [...new Set(data.products.map(p => p.cat))];
  if (!cats.includes(cat)) cat = '';
  $('#cats').hidden = cats.length < 2;
  $('#cats').innerHTML = ['', ...cats].map(c => `<button type="button" data-cat="${esc(c)}" aria-pressed="${c === cat}">${esc(c || 'همه')}</button>`).join('');
  $('#items').innerHTML = data.products.filter(p => !cat || p.cat === cat).map(p => {
    const s = pick[p.id] ??= { photo: 0, size: -1 };
    if (!p.photos[s.photo]) s.photo = 0;
    if (!p.sizes[s.size]) s.size = -1;
    return `<article class="item ${p.on ? '' : 'out'}" data-id="${esc(p.id)}">
      <div class="stage"></div>
      <div class="info"><h2>${esc(p.name)}</h2>${p.on ? '' : '<span class="gone">فعلاً موجود نیست</span>'}
        <div class="swatches" role="group" aria-label="رنگ">${p.photos.map((f, i) => `<button type="button" data-photo="${i}"><i style="background:${COLORS[f.color] || '#7F98B0'}"></i>${esc(f.color)}</button>`).join('')}</div>
        <div class="sizes" role="group" aria-label="سایز"><div class="cap"><span>سایز</span><span>قیمت</span><span>در هر بسته</span></div>${p.sizes.map((z, i) =>
          `<button type="button" data-size="${i}"><b>${esc(faText(z.size))}</b><span class="p">${fa(z.price)} <small>ریال</small></span><span>${fa(z.pack)} <small>عدد</small></span></button>`).join('')}</div>
        ${p.specs?.length ? `<dl class="specs">${p.specs.map(x => `<div><dt>${esc(x.name)}</dt><dd>${esc(faText(x.value))}</dd></div>`).join('')}</dl>` : ''}${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ''}
      </div></article>`;
  }).join('');
  $('#notes').textContent = faText(data.notes); $('#notes').hidden = !data.notes;
  $$('.item').forEach(el => { drawStage(el); watch.observe($('.stage', el)) });
}

const itemOf = el => { const a = el.closest('.item'), p = data.products.find(p => p.id === a.dataset.id); return { a, p, s: pick[p.id] } };

// شکل و رنگ مدل سه‌بعدی از اسم فایل: images/round-gold.webp
const modelOf = f => f?.turn && f.src.match(/(round|square)-(silver|gold|black|white)/)?.slice(1);
let K = null;                                 // knob.js؛ اگر گوشی سه‌بعدی را پشتیبانی نکند همان عکس می‌ماند

function drawStage(a) {
  const { p, s } = itemOf(a), st = $('.stage', a), f = p.photos[s.photo], m = modelOf(f), old = $('.knob', st);
  if (m && old) old.style.backgroundImage = `url('${f.src}')`;    // فقط رنگ عوض می‌شود، زاویه همان می‌ماند
  else st.innerHTML = !f ? '' : m
    ? `<div class="shade"></div><div class="knob" style="background-image:url('${esc(f.src)}')"><canvas width="600" height="600"></canvas><div class="grab"></div></div><div class="dim"></div><p class="hint">بگیر و هر طرف خواستی بچرخونش</p>`
    : `<img src="${esc(f.src)}" alt="${esc(p.name + ' ' + f.color)}">`;
  if (m) { st.tabIndex = 0; st.setAttribute('role', 'img'); st.setAttribute('aria-label', `${p.name} ${f.color}، با کلیدهای جهت می‌چرخه`) }
  else { st.removeAttribute('role'); st.removeAttribute('tabindex'); st.removeAttribute('aria-label') }
  s.model = m; mark(a); paint(a);
}

function mark(a) {
  const { p, s } = itemOf(a);
  $$('[data-photo]', a).forEach((b, i) => b.setAttribute('aria-pressed', i === s.photo));
  $$('[data-size]', a).forEach((b, i) => b.setAttribute('aria-pressed', i === s.size));
  const max = Math.max(...p.sizes.map(z => num(z.size))), z = p.sizes[s.size];
  $('.stage', a).style.setProperty('--s', z && max ? Math.max(.6, num(z.size) / max) : 1);
  if (z && $('.dim', a)) $('.dim', a).textContent = 'سایز ' + faText(z.size);
}

function paint(a) {
  const { s } = itemOf(a), c = $('canvas', a);
  $('.stage', a).classList.toggle('face', !!s.model && s.size >= 0 && (!K || !!s.faced));
  if (!K || !c || !s.model) return;
  s.q ??= K.POSE.rest(s.model[0]);
  K.render(c, ...s.model, s.q); $('.knob', a).classList.add('live');
}

// حرکت نرم تا یک زاویه‌ی مشخص
function turn(a, to, ms = 700, from) {
  const { s } = itemOf(a); if (!K || !s.model) return;
  cancelAnimationFrame(s.raf); s.faced = false;
  const end = K.POSE[to](s.model[0]), start = from ? K.POSE[from](s.model[0]) : s.q.clone(), t0 = performance.now();
  const go = t => {
    const x = calm ? 1 : Math.min(1, Math.max(0, (t - t0) / ms));
    s.q = start.clone().slerp(end, 1 - (1 - x) ** 3); if (to === 'face' && x > .7) s.faced = true;
    paint(a); if (x < 1 && a.isConnected) s.raf = requestAnimationFrame(go);
  };
  go(t0);
}

// هر محصول بار اول که دیده می‌شود یک بار می‌چرخد
const seen = new Set(), shown = new Set();
const watch = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); hello() }), { threshold: .4 });
function hello() {
  if (!K || cata.classList.contains('loading')) return;
  for (const st of seen) {
    if (!st.isConnected) { seen.delete(st); continue }
    const { a, p, s } = itemOf(st); if (shown.has(p.id)) continue;
    shown.add(p.id); if (s.size < 0 && s.model && !calm) turn(a, 'rest', 1500, 'start');
  }
}

$('#catalog').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.cat != null) { cat = b.dataset.cat; return drawCatalog() }
  if (!b.closest('.item')) return;
  const { a, s } = itemOf(b);
  if (b.dataset.photo) { s.photo = +b.dataset.photo; drawStage(a) }
  if (b.dataset.size) {
    const i = +b.dataset.size, off = s.size === i && (s.faced || !K || !s.model);   // دوباره زدن همان سایز، انتخاب را برمی‌دارد
    s.size = off ? -1 : i; mark(a); paint(a); turn(a, off ? 'rest' : 'face');
  }
});

/* گرفتن محصول با دست: یک انگشت می‌چرخاند، دو انگشت می‌پیچاند و نزدیک می‌آورد، رها کردن با سرعت می‌چرخد و آرام می‌ایستد */
const hold = { a: null, pts: new Map() };
const grip = () => 92 * (parseFloat($('.stage', hold.a).style.getPropertyValue('--s')) || 1);  // شعاع محصول روی صفحه: نقطه‌ی زیر انگشت با انگشت می‌آید
const pair = () => { const [p, q] = [...hold.pts.values()]; return { d: Math.hypot(q.x - p.x, q.y - p.y), r: Math.atan2(q.y - p.y, q.x - p.x) } };
const cata = $('#catalog');
cata.addEventListener('pointerdown', e => {
  const st = e.target.closest('.stage'); if (!st || !K || e.button) return;
  const { a, s } = itemOf(st); if (!s.model || (hold.a && hold.a !== a) || hold.pts.size > 1) return;
  cancelAnimationFrame(s.raf); hold.a = a; hold.vx = hold.vy = 0; hold.t = e.timeStamp;
  hold.pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (hold.pts.size === 2) hold.two = pair();
  st.setPointerCapture(e.pointerId); st.classList.add('held');
});
cata.addEventListener('pointermove', e => {
  const p = hold.pts.get(e.pointerId); if (!p) return;
  const { s } = itemOf(hold.a), st = $('.stage', hold.a), n = hold.pts.size, dx = (e.clientX - p.x) / n, dy = (e.clientY - p.y) / n;
  if (!dx && !dy) return;
  p.x = e.clientX; p.y = e.clientY;
  let dz = 0;
  if (n === 2) { const t = pair(); dz = Math.atan2(Math.sin(t.r - hold.two.r), Math.cos(t.r - hold.two.r)); hold.z = Math.min(1.7, Math.max(.8, (hold.z || 1) * t.d / (hold.two.d || 1))); st.style.setProperty('--z', hold.z); hold.two = t }
  const r = grip(), dt = Math.max(1, e.timeStamp - hold.t); hold.t = e.timeStamp;
  hold.vx = hold.vx * .6 + dx / r / dt * .4; hold.vy = hold.vy * .6 + dy / r / dt * .4;
  s.faced = false; st.classList.add('used'); K.spin(s.q, dx / r, dy / r, dz);
  cancelAnimationFrame(hold.raf); const a = hold.a; hold.raf = requestAnimationFrame(() => paint(a));
});
function drop(e) {
  if (!hold.pts.delete(e.pointerId) || hold.pts.size) return;
  const { a } = hold, { s } = itemOf(a), st = $('.stage', a); let { vx, vy } = hold, t0 = performance.now();
  hold.a = null; hold.z = 1; st.classList.remove('held'); st.style.setProperty('--z', 1);
  if (calm || e.type === 'pointercancel' || e.timeStamp - hold.t > 80) return;
  const v = Math.hypot(vx, vy), k = v > .02 ? .02 / v : 1; vx *= k; vy *= k;
  const go = t => {
    const dt = Math.min(40, Math.max(0, t - t0)); t0 = t; K.spin(s.q, vx * dt, vy * dt); const f = Math.exp(-dt / 420); vx *= f; vy *= f; paint(a);
    if (Math.hypot(vx, vy) > .00015 && a.isConnected) s.raf = requestAnimationFrame(go);
  };
  s.raf = requestAnimationFrame(go);
}
for (const n of ['pointerup', 'pointercancel']) cata.addEventListener(n, drop);
cata.addEventListener('dblclick', e => { const st = e.target.closest('.stage'); if (st && itemOf(st).s.model) turn(itemOf(st).a, 'rest') });
cata.addEventListener('keydown', e => {
  if (!e.target.matches('.stage') || !K) return;
  const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
  e.preventDefault(); const { a, s } = itemOf(e.target); cancelAnimationFrame(s.raf); s.faced = false; K.spin(s.q, d[0] * .22, d[1] * .22); paint(a);
});
const engine = import('./knob.js').then(m => { K = m; $$('.item').forEach(paint); hello() }).catch(() => $$('.hint').forEach(h => h.remove()));

/* ---------- بارگذاری: تا آماده شدن کاتالوگ خط طلایی می‌رود و برمی‌گردد، بعد دو موج به گوشه‌ها می‌روند ---------- */
const LOAD_MIN = 1800, LOAD_MAX = 8000;       // کمترین و بیشترین زمان نمایش (میلی‌ثانیه)
cata.classList.add('loading');
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms)), box = $('#load'), pic = src => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src });
  const ready = Promise.all([engine, document.fonts.ready, pic('images/veins.webp'), ...data.products.flatMap(p => p.photos.slice(0, 1).map(f => pic(f.src)))]);
  if (location.hash !== '#panel') await Promise.all([wait(LOAD_MIN), Promise.race([ready, wait(LOAD_MAX)])]);
  const done = () => { cata.classList.remove('loading'); box.remove(); endWave(); hello() };
  if (calm || !box.offsetWidth) return done();
  // خط طلایی کامل می‌شود
  const line = $('.glint'); line.style.strokeDashoffset = getComputedStyle(line).strokeDashoffset; line.style.animation = 'none'; line.getBoundingClientRect();
  line.style.transition = 'stroke-dasharray .45s,stroke-dashoffset .45s'; line.style.strokeDasharray = '1 2'; line.style.strokeDashoffset = '0';
  await wait(480); box.classList.add('go');
  $('.run').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' });
  // هر نیمه با حرکت نرم کوچک می‌شود و در گوشه‌ی خودش می‌نشیند
  const c = cata.getBoundingClientRect(), t = $('.wave-top').getBoundingClientRect(), ease = 'cubic-bezier(.65,0,.2,1)';
  const to = (el, x, y) => { const r = el.getBoundingClientRect(); return `translate(${x - r.left}px,${y - r.top}px) scale(${t.width / r.width})` };
  const a = $('.half.a'), b = $('.half.b'), far = 1.7;      // far: موج پایین چقدر از گوشه رد شود
  const move = (el, x, y) => el.animate([{ transform: 'none' }, { transform: to(el, x, y) }], { duration: 1500, easing: ease, fill: 'forwards' }).finished;
  // موج بالا سر جایش می‌نشیند؛ موج پایین بدون توقف از گوشه‌ی پایین بیرون می‌رود و ته کاتالوگ دوباره دیده می‌شود
  await Promise.all([move(a, t.left, t.top), move(b, c.left + cata.clientLeft + cata.clientWidth - t.width + t.width * far, c.bottom - t.height + t.height * far)]);
  cata.classList.remove('loading'); box.remove(); endWave(); hello();
})();

/* ---------- موج پایین: اولین باری که ته کاتالوگ دیده شود، از گوشه وارد می‌شود ---------- */
function endWave() {      // بعد از تمام شدن بارگذاری صدا زده می‌شود
  if (calm) return;
  const wave = $('.wave-bottom'); wave.classList.add('wait');
  new IntersectionObserver((es, io) => {
    if (!es.some(e => e.isIntersecting)) return;
    io.disconnect(); wave.classList.remove('wait');
    wave.animate([{ transform: 'translate(110%,110%) rotate(180deg)' }, { transform: 'rotate(180deg)' }], { duration: 1100, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }, { root: cata, threshold: .35 }).observe($('.end'));
}

/* ---------- دانلود PDF ---------- */
const inClaude = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
$('#pdf').onclick = async () => {
  const b = $('#pdf'), t = $('span', b), say = $('#pdf-say'); b.disabled = true; t.textContent = 'داره آماده می‌شه…'; say.textContent = '';
  try {
    const blob = await catalogPDF(data, { fa, faText, date: persian(data.updated) });
    const d = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(data.updated)).map(x => [x.type, x.value]));
    const filename = `Molybden-catalog-${d.year}-${d.month}-${d.day}.pdf`;
    if (inClaude) { const dl = await inClaude; if (!dl) throw 0; await dl.save({ filename, data: blob }) }
    else { const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = filename; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 60000) }
    say.textContent = 'فایل PDF آماده شد. بدون اینترنت هم باز می‌شه.';
  } catch { say.textContent = 'فایل ذخیره نشد. دوباره دکمه رو بزن.' }
  b.disabled = false; t.textContent = 'دانلود PDF';
};

/* ---------- پنل ---------- */
const thumb = f => f ? `<span class="thumb" style="background-image:url('${esc(f.src)}')"></span>` : '<span class="thumb"></span>';

function drawPanel() {
  $('#cards').innerHTML = data.products.map(p => `<article class="card" data-id="${esc(p.id)}">
    <header>${thumb(p.photos[0])}<h3>${esc(p.name)}</h3><button class="plain" type="button" data-do="edit">عکس و مشخصات</button></header>
    ${p.sizes.map((z, i) => `<button class="price" type="button" data-do="price" data-i="${i}"><span>سایز ${esc(faText(z.size))}</span><b>${fa(z.price)} ریال</b><span>تغییر</span></button>`).join('')}
    <button class="stock" type="button" role="switch" aria-checked="${p.on}" data-do="stock"><span>${p.on ? 'موجوده' : 'موجود نیست'}</span><i></i></button>
  </article>`).join('') || '<p>هنوز محصولی نیست. دکمه‌ی پایین رو بزن تا اولی رو اضافه کنی.</p>';
}
const drawNote = () => $('#note-now').textContent = faText(data.notes) || 'الان متنی نیست.';
const draw = () => { drawCatalog(); drawPanel(); drawNote() };

let before, timer;
function change(text, fn, priced) {
  before = copy(data); fn();
  if (priced) data.updated = new Date().toISOString();
  const ok = store(); draw();
  $('#toast span').textContent = ok ? text : 'حافظه‌ی این مرورگر پر شد؛ این تغییر بعد از بستن صفحه نمی‌مونه.';
  $('#toast').hidden = false; clearTimeout(timer); timer = setTimeout(() => $('#toast').hidden = true, 9000);
}
$('#toast button').onclick = () => { data = before; store(); draw(); $('#toast').hidden = true };

const dlg = $('#dlg'), form = $('#form');
let submit = () => {};
const open = (html, fn) => { form.innerHTML = html; submit = fn; if (!dlg.open) dlg.showModal(); $('h2', form).focus(); dlg.scrollTop = 0 };
form.addEventListener('submit', e => { e.preventDefault(); submit() });
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close() });
const ends = t => `<div class="two"><button class="big" type="submit">${t}</button><button class="plain" type="button" data-close>بی‌خیال</button></div>`;
// هنگام نوشتن، عدد سه‌رقم سه‌رقم و فارسی می‌شود
form.addEventListener('input', e => { if (e.target.matches('.money')) { const n = num(e.target.value); e.target.value = n ? fa(n) : '' } });

$('#cards').addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b) return;
  const p = data.products.find(p => p.id === b.closest('.card').dataset.id);
  if (b.dataset.do === 'stock') change(p.on ? `«${p.name}» ناموجود شد` : `«${p.name}» موجود شد`, () => p.on = !p.on);
  if (b.dataset.do === 'edit') edit(p);
  if (b.dataset.do === 'price') price(p, +b.dataset.i);
});

function price(p, i) {
  const z = p.sizes[i]; let sure = 0;
  open(`<h2 tabindex="-1" autofocus>${esc(p.name)}، سایز ${esc(faText(z.size))}</h2>
    <label for="f-price">قیمت جدید (ریال)<input class="huge money" id="f-price" inputmode="numeric" autocomplete="off" value="${fa(z.price)}"></label>
    <p class="say" id="f-say"></p><p class="warn" id="f-warn" role="alert" hidden></p>${ends('ذخیره‌ی قیمت')}`, () => {
    const n = num($('#f-price').value), w = $('#f-warn');
    if (!n) { w.hidden = false; w.textContent = 'قیمت رو بنویس.'; return }
    if ((n > z.price * 1.5 || n < z.price * .6) && sure !== n) { sure = n; w.hidden = false; w.textContent = `قیمت قبلی ${fa(z.price)} ریال بود و خیلی فرق کرده. صفرها رو نگاه کن؛ اگه درسته دوباره ذخیره رو بزن.`; return }
    dlg.close(); change('قیمت عوض شد', () => z.price = n, true);
  });
  const say = () => { sure = 0; $('#f-warn').hidden = true; const n = num($('#f-price').value); $('#f-say').textContent = n ? `یعنی ${fa(n / 10)} تومان` : '' };
  $('#f-price').addEventListener('input', () => setTimeout(say)); say(); $('#f-price').select();
}

$('#note-edit').onclick = () => open(`<h2 tabindex="-1" autofocus>متن پایین کاتالوگ</h2>
  <label for="n-text">هر چی بنویسی، همون پایین کاتالوگ و PDF میاد<textarea id="n-text" rows="5">${esc(faText(data.notes))}</textarea></label>${ends('ذخیره‌ی متن')}`, () => {
  const t = $('#n-text').value.trim(); dlg.close(); change(t ? 'متن عوض شد' : 'متن برداشته شد', () => data.notes = t);
});

$('#bulk').onclick = () => {
  let dir = 1, pct = 10; const cats = [...new Set(data.products.map(p => p.cat))];
  const calc = n => Math.max(10000, Math.round(n * (1 + dir * pct / 100) / 10000) * 10000);
  const list = () => data.products.filter(p => !$('#b-cat')?.value || p.cat === $('#b-cat').value);
  open(`<h2 tabindex="-1" autofocus>تغییر همه‌ی قیمت‌ها</h2>
    <div class="two"><button class="plain" type="button" data-dir="1">گرون بشه</button><button class="plain" type="button" data-dir="-1">ارزون بشه</button></div>
    ${cats.length > 1 ? `<label for="b-cat">کدوم دسته؟<select id="b-cat"><option value="">همه‌ی محصولات</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}
    <div class="four">${[5, 10, 15, 20].map(n => `<button class="plain" type="button" data-pct="${n}">${fa(n)}٪</button>`).join('')}</div>
    <label for="b-pct">یا خودت درصد رو بنویس<input class="num" id="b-pct" inputmode="numeric" autocomplete="off"></label>
    <h3>قیمت‌ها این‌طوری می‌شن</h3><div class="prev" id="b-prev"></div>${ends('عوض کن')}`, () => {
    if (!pct) return $('#b-pct').focus();
    const ps = list(); dlg.close(); change(`قیمت‌ها ${fa(pct)}٪ ${dir > 0 ? 'گرون' : 'ارزون'} شد`, () => ps.forEach(p => p.sizes.forEach(z => z.price = calc(z.price))), true);
  });
  const show = () => {
    $$('[data-dir]', form).forEach(b => b.setAttribute('aria-pressed', +b.dataset.dir === dir));
    $$('[data-pct]', form).forEach(b => b.setAttribute('aria-pressed', +b.dataset.pct === pct));
    $('#b-prev').innerHTML = list().flatMap(p => p.sizes.map(z => `<div><span>${esc(p.name)} ${esc(faText(z.size))}</span><s>${fa(z.price)}</s><b>${fa(calc(z.price))}</b></div>`)).join('');
  };
  $$('[data-dir]', form).forEach(b => b.onclick = () => { dir = +b.dataset.dir; show() });
  $$('[data-pct]', form).forEach(b => b.onclick = () => { pct = +b.dataset.pct; $('#b-pct').value = ''; show() });
  $('#b-pct').oninput = e => { pct = Math.min(dir < 0 ? 90 : 300, num(e.target.value)); e.target.value = pct ? fa(pct) : ''; show() };
  if ($('#b-cat')) $('#b-cat').onchange = show;
  show();
};

// عکس گوشی کوچک می‌شود تا کاتالوگ سبک بماند
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .82);
  } finally { URL.revokeObjectURL(url) }
}

function edit(old) {
  const d = old ? copy(old) : { id: 'p' + Date.now(), name: '', cat: data.products[0]?.cat || '', on: true, photos: [], sizes: [{ size: '', price: 0, pack: 0 }] };
  d.specs ??= []; d.desc ??= '';
  const read = () => { d.desc = $('#e-desc').value.trim(); $$('.spec', form).forEach((r, i) => { const [a, b] = $$('input', r); d.specs[i] = { name: a.value.trim(), value: b.value.trim() } }); d.name = $('#e-name').value.trim(); d.cat = $('#e-cat').value.trim(); $$('.photo select', form).forEach((s, i) => d.photos[i].color = s.value); $$('.sz', form).forEach((r, i) => { const [a, b, c] = $$('input', r); d.sizes[i] = { size: en(a.value).trim(), price: num(b.value), pack: num(c.value) } }) };
  const show = () => {
    const y = dlg.scrollTop;
    open(`<h2 tabindex="-1" autofocus>${old ? 'عکس و مشخصات' : 'محصول جدید'}</h2>
    <label for="e-name">اسم محصول<input id="e-name" autocomplete="off" value="${esc(d.name)}" placeholder="مثلاً دستگیره بیضی"></label>
    <label for="e-cat">دسته<input id="e-cat" list="e-cats" autocomplete="off" value="${esc(d.cat)}"><datalist id="e-cats">${[...new Set(data.products.map(p => p.cat))].map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
    <h3>عکس‌ها، برای هر رنگ یکی</h3>
    <div class="photos">${d.photos.map((f, i) => `<div class="photo">${thumb(f)}<select id="e-c${i}" aria-label="رنگ عکس ${fa(i + 1)}">${[...new Set([...Object.keys(COLORS), f.color])].map(c => `<option ${c === f.color ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select><label class="plain file">عوض کن<input type="file" accept="image/*" data-file="${i}"></label><button class="x" type="button" data-rmp="${i}" aria-label="حذف عکس ${fa(i + 1)}">×</button></div>`).join('')}
      <label class="plain file addf">اضافه کردن عکس<input type="file" accept="image/*" data-file="${d.photos.length}"></label></div>
    <h3>سایزها</h3><div class="szhead"><span>سایز</span><span>قیمت (ریال)</span><span>در بسته</span></div>
    ${d.sizes.map((z, i) => `<div class="sz"><input class="num" id="e-s${i}" aria-label="سایز" value="${esc(faText(z.size))}"><input class="num money" id="e-p${i}" inputmode="numeric" aria-label="قیمت به ریال" value="${z.price ? fa(z.price) : ''}"><input class="num money" id="e-k${i}" inputmode="numeric" aria-label="تعداد در بسته" value="${z.pack ? fa(z.pack) : ''}"><button class="x" type="button" data-rms="${i}" aria-label="حذف سایز">×</button></div>`).join('')}
    <button class="plain addf" type="button" id="e-more">اضافه کردن سایز</button>
    <h3>توضیحات محصول (اگه خواستی)</h3>
    <div class="chips">${['عرض', 'ارتفاع', 'حجم', 'وزن', 'جنس'].filter(n => !d.specs.some(x => x.name === n)).map(n => `<button class="plain" type="button" data-spec="${n}">+ ${n}</button>`).join('')}<button class="plain" type="button" data-spec="">+ چیز دیگه</button></div>
    ${d.specs.map((x, i) => `<div class="spec"><input id="e-n${i}" aria-label="اسم مشخصه" autocomplete="off" maxlength="30" placeholder="مثلاً قطر" value="${esc(x.name)}"><input id="e-v${i}" aria-label="مقدار ${esc(x.name)}" autocomplete="off" maxlength="60" placeholder="مقدار با واحد" value="${esc(x.value)}"><button class="x" type="button" data-rmx="${i}" aria-label="حذف ${esc(x.name || 'مشخصه')}">×</button></div>`).join('')}
    <label for="e-desc">توضیح<textarea id="e-desc" class="short" rows="3" maxlength="400" placeholder="هر چی لازمه مغازه‌دار بدونه">${esc(d.desc)}</textarea></label>
    <p class="warn" id="e-warn" role="alert" hidden></p>${ends(old ? 'ذخیره' : 'اضافه کن')}
    ${old ? '<button class="del" type="button" id="e-del">حذف این محصول</button>' : ''}`, save);
    dlg.scrollTop = y;
    $$('[data-file]', form).forEach(f => f.onchange = async () => {
      read(); const i = +f.dataset.file;
      try { const src = await shrink(f.files[0]), free = Object.keys(COLORS).find(c => !d.photos.some(x => x.color === c)); d.photos[i] = { color: d.photos[i]?.color || free || 'نقره‌ای', src }; show() }
      catch { warn('این عکس باز نشد. یک عکس دیگه انتخاب کن.') }
    });
    $$('[data-rmp]', form).forEach(b => b.onclick = () => { read(); d.photos.splice(+b.dataset.rmp, 1); show() });
    $$('[data-rms]', form).forEach(b => b.onclick = () => { read(); d.sizes.splice(+b.dataset.rms, 1); show() });
    $$('[data-rmx]', form).forEach(b => b.onclick = () => { read(); d.specs.splice(+b.dataset.rmx, 1); show() });
    $$('[data-spec]', form).forEach(b => b.onclick = () => { read(); d.specs.push({ name: b.dataset.spec, value: '' }); show(); $((b.dataset.spec ? '#e-v' : '#e-n') + (d.specs.length - 1)).focus() });
    $('#e-more').onclick = () => { read(); d.sizes.push({ size: '', price: 0, pack: d.sizes.at(-1)?.pack || 0 }); show(); $('#e-s' + (d.sizes.length - 1)).focus() };
    if (old) $('#e-del').onclick = () => { dlg.close(); change(`«${old.name}» حذف شد`, () => data.products = data.products.filter(p => p.id !== old.id)) };
  };
  const warn = t => { $('#e-warn').hidden = false; $('#e-warn').textContent = t; $('#e-warn').scrollIntoView({ block: 'center' }) };
  const save = () => {
    read();
    if (!d.name) return warn('اسم محصول رو بنویس.');
    if (!d.photos.length) return warn('حداقل یک عکس بذار.');
    if (!d.sizes.length || d.sizes.some(z => !z.size || !z.price || !z.pack)) return warn('برای هر سایز، سه تا خونه رو پر کن: سایز، قیمت و تعداد در بسته.');
    if (d.specs.some(x => x.value && !x.name)) return warn('اسم مشخصه رو هم بنویس، مثلاً عرض.');
    d.specs = d.specs.filter(x => x.value);          // ردیف‌های خالی نشان داده نمی‌شوند
    d.cat ||= 'بقیه'; dlg.close();
    const priced = !old || JSON.stringify(old.sizes) !== JSON.stringify(d.sizes);
    change(old ? 'ذخیره شد' : `«${d.name}» اضافه شد`, () => old ? data.products = data.products.map(p => p.id === old.id ? d : p) : data.products.push(d), priced);
  };
  show();
}
$('#add').onclick = () => edit();
$('#reset').onclick = () => change('نمونه‌ی اول برگشت', () => data = copy(START));

/* ---------- صفحه‌ها: #catalog فقط کاتالوگ (لینک مغازه‌دار)، #panel فقط پنل ---------- */
const wide = matchMedia('(min-width:1000px)');
let tab = 'catalog';
function view() {
  const h = location.hash.slice(1);
  document.body.dataset.view = h === 'catalog' ? 'shop' : wide.matches && h !== 'panel' ? 'both' : tab;
  $$('[data-go]').forEach(b => b.setAttribute('aria-pressed', b.dataset.go === tab));
}
if (location.hash === '#panel') tab = 'panel';
$$('[data-go]').forEach(b => b.onclick = () => { tab = b.dataset.go; view() });
wide.addEventListener('change', view); addEventListener('hashchange', view);
view(); draw();
}
