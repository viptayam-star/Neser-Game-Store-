const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const size = mb => mb >= 1024 ? (mb / 1024).toFixed(1) + ' جيجا' : Math.ceil(mb) + ' ميجا';
const price = g => +g.price_usd ? g.price_usd + '$' : 'مجانية';
/* 100 دولار مرة واحدة لكل لعبة بعد ما مبيعاتها توصل 1000 دولار */
const commission = total => total >= 1000 ? Math.min(100, total) : 0;
const STATUS = { pending: 'قيد المراجعة', approved: 'متوافق عليه', rejected: 'مرفوض' };
const METHODS = { vodafone: 'فودافون كاش', instapay: 'إنستاباي', bank: 'تحويل بنكي' };
let me, games = [], orders = [], cfg, filter = 'all';

function toast(t) { const e = $('#toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(() => e.className = '', 3500); }
const fail = e => toast(e.message?.includes('one_open_order') ? 'عندك طلب لنفس اللعبة' : e.message || 'حصلت مشكلة');
function modal(html) { $('#box').innerHTML = `<button class="x" data-close aria-label="قفل">✕</button>${html}`; if (!$('#modal').open) $('#modal').showModal(); }
const close = () => $('#modal').close();

/* لعبة النسر ديزاين الأولى: موجودة جوه الموقع نفسه */
const HOUSE = { id: 'last-floor', house: true, title: 'الدور الأخير', price_usd: 0, size_mb: 6.4, status: 'approved', cover_url: 'assets/floor-street.jpg',
  description: 'رعب نفسي في عمارة قديمة في القاهرة. دوّر على شقة، قابل عم صابر، وصوّر اللي محدش شايفه. الفصل الأول.' };
const playBtn = (cls = 'btn') => `<a class="${cls}" href="games/last-floor.html" target="_blank" rel="noopener">▶ العب دلوقتي</a>`;

/* الصفحة بتترسم فوراً، وبيانات قاعدة البيانات بتيجي بعدها. لو ما وصلتش، المتجر يفضل ظاهر */
const within = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('offline')), 8000))]);
let painted = false;
async function load() {
  if (!painted) { painted = true; cfg = { egp_rate: 50 }; games = [HOUSE]; await paint(); }
  try {
    me = await within(DB.me()); cfg = await within(DB.settings()); games = [...await within(DB.games()), HOUSE]; orders = me ? await within(DB.orders()) : [];
  } catch (e) { console.warn(e); toast('مش قادر أوصل لقاعدة البيانات، جرّب تاني'); return; }
  await paint();
}
async function paint() {
  $('#nav').innerHTML = `<a href="#store">المتجر</a>` + (me ? `<a href="#library">مكتبتي</a><a href="#dev">انشر لعبتك</a>${me.is_admin ? '<a href="#admin">لوحة التحكم</a>' : ''}<button class="ghost" id="logout">خروج</button>` : `<a href="#dev">انشر لعبتك</a><button id="login">دخول</button>`);
  if (!LIVE && me === null) $('#login')?.classList.add('ghost');
  await route();
}
const card = (g, i = 0) => `<button class="card reveal" style="--d:${i % 6}" data-game="${g.id}"><span class="shot"><img src="${esc(g.cover_url) || 'assets/eagle.png'}" alt="" loading="lazy"><s></s></span><b>${esc(g.title)}</b><span class="info"><i>${size(g.size_mb)}</i><em>${price(g)}</em></span></button>`;

async function route() {
  const page = location.hash.slice(1) || 'store', v = $('#view');
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + page));
  window.scrollTo(0, 0);
  if (page !== 'store' && !me) { v.innerHTML = '<div class="empty"><h2>لازم تسجل دخول الأول</h2><button id="login">دخول أو حساب جديد</button></div>'; return; }
  if (page === 'store') store(v); else if (page === 'library') library(v); else if (page === 'dev') await dev(v); else if (page === 'admin' && me.is_admin) await admin(v);
  v.classList.remove('in'); void v.offsetWidth; v.classList.add('in'); FX.scan();
}
function store(v) {
  const live = games.filter(g => g.status === 'approved');
  v.innerHTML = `
  <section class="hero">
    <div class="copy">
      <small class="kicker">EL NESR DESIGN · GAMES</small>
      <h1><span>متجر</span> <span>ألعاب</span> <span class="grad">النسر</span></h1>
      <p>العب ألعاب مصرية، اشتري اللي يعجبك، وانشر لعبتك قدام الناس.</p>
      <div class="cta"><a class="btn" href="#store" data-scroll="games">اكتشف الألعاب</a><a class="btn line" href="#dev">انشر لعبتك</a></div>
    </div>
    <div class="emblem" aria-hidden="true"><div class="halo"></div><div class="ring r1"></div><div class="ring r2"></div><canvas id="eagle"></canvas></div>
  </section>
  <div class="marquee" aria-hidden="true"><div>${'<span>العب</span><img src="assets/eagle.png" alt=""><span>انشر</span><img src="assets/eagle.png" alt=""><span>اكسب</span><img src="assets/eagle.png" alt="">'.repeat(6)}</div></div>
  <section class="feature reveal">
    <div class="slides"><img src="assets/floor-street.jpg" alt="شارع ممطر من لعبة الدور الأخير"><img src="assets/floor-hall.jpg" alt="طرقة العمارة في اللعبة"><img src="assets/floor-rain.jpg" alt="الليل في القاهرة داخل اللعبة"></div>
    <div class="about"><small>من إنتاج النسر</small><h2>الدور الأخير</h2><p>${HOUSE.description}</p><div class="cta">${playBtn()}<span class="tag">مجانية · من المتصفح</span></div></div>
  </section>
  <h2 class="title reveal" id="games">الألعاب</h2>
  <div class="tools reveal"><input id="q" type="search" placeholder="دوّر على لعبة" aria-label="بحث">${[['all', 'الكل'], ['free', 'مجانية'], ['paid', 'مدفوعة']].map(([k, t]) => `<button class="chip ${filter === k ? 'on' : ''}" data-filter="${k}">${t}</button>`).join('')}</div>
  <div class="grid" id="grid"></div>
  <h2 class="title reveal">انشر لعبتك في ٣ خطوات</h2>
  <ol class="steps"><li class="reveal" style="--d:0"><b>١</b><h3>اعمل حساب</h3><p>في دقيقة بالإيميل.</p></li><li class="reveal" style="--d:1"><b>٢</b><h3>ابعت لعبتك</h3><p>المجانية رسومها 1$ لحد 1 جيجا، و5$ لو أكبر.</p></li><li class="reveal" style="--d:2"><b>٣</b><h3>اكسب</h3><p>المدفوعة من غير رسوم، و100$ مرة واحدة بعد أول 1000$ مبيعات.</p></li></ol>`;
  const draw = () => { const q = $('#q').value.trim().toLowerCase();
    $('#grid').innerHTML = live.filter(g => (filter === 'all' || (filter === 'free') === !+g.price_usd) && g.title.toLowerCase().includes(q)).map(card).join('') + (filter !== 'paid' && !q || filter === 'paid' && !q ? `<a class="card slot reveal" href="#dev"><img src="assets/eagle.png" alt=""><b>لعبتك هنا</b><span>انشرها على النسر</span></a>` : '');
    if (!$('#grid').children.length) $('#grid').innerHTML = '<p class="empty">مفيش لعبة بالاسم ده.</p>'; FX.scan(); };
  $('#q').oninput = draw; draw(); FX.eagle($('#eagle'));
}
async function gamePage(id) {
  const g = games.find(g => g.id === id), file = !g.house && me ? await DB.file(id) : null;
  const o = orders.find(o => o.game_id === id && o.kind === 'buy' && o.user_id === me?.id && o.status !== 'rejected');
  const action = g.house ? playBtn() : file ? `<a class="btn" href="${esc(file.url)}" target="_blank" rel="noopener noreferrer">تحميل اللعبة</a>`
    : !me ? '<button id="login">سجل دخول علشان تحمّل</button>'
    : o ? '<p class="note">طلبك بيتراجع. هتظهر في مكتبتك بعد تأكيد الدفع.</p>'
    : `<button data-pay="buy" data-id="${g.id}">اشتري بـ ${g.price_usd}$ (${Math.ceil(g.price_usd * cfg.egp_rate)} جنيه)</button>`;
  modal(`<img class="cover" src="${esc(g.cover_url) || 'data:,'}" alt=""><h2>${esc(g.title)}</h2><p>${esc(g.description)}</p><p class="meta">${size(g.size_mb)} · ${price(g)}</p>${action}`);
}
function payForm(kind, id) {
  const g = games.find(g => g.id === id), usd = kind === 'buy' ? +g.price_usd : feeFor(+g.size_mb), egp = Math.ceil(usd * cfg.egp_rate);
  modal(`<h2>${kind === 'buy' ? 'شراء ' + esc(g.title) : 'رسوم نشر ' + esc(g.title)}</h2><p>حوّل <b class="big">${egp} جنيه</b> (${usd}$) على واحد من دول:</p>
  <ul class="pay"><li>فودافون كاش: <b dir="ltr">${esc(cfg.vodafone)}</b></li><li>إنستاباي: <b dir="ltr">${esc(cfg.instapay)}</b></li><li>تحويل بنكي: <b>${esc(cfg.bank)}</b></li></ul>
  <form id="payF" data-kind="${kind}" data-id="${id}"><label>حوّلت بإيه؟<select name="method">${Object.entries(METHODS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label>
  <label>الرقم أو الحساب اللي حوّلت منه<input name="sender" required></label><label>صورة إيصال التحويل<input name="receipt" type="file" accept="image/png,image/jpeg,image/webp" required></label><button>ابعت الطلب</button></form>`);
}
function library(v) {
  const mine = orders.filter(o => o.user_id === me.id && o.kind === 'buy');
  v.innerHTML = '<h2>مكتبتي</h2><div class="list">' + (mine.map(o => { const g = games.find(g => g.id === o.game_id); return g ? `<div class="row"><b>${esc(g.title)}</b><span class="tag ${o.status}">${STATUS[o.status]}</span><button class="ghost" data-game="${g.id}">افتح</button></div>` : ''; }).join('') || '<p class="empty">لسه ما اشتريتش ألعاب. المجانية تحملها من المتجر على طول.</p>') + '</div>';
}
async function dev(v) {
  const mine = games.filter(g => !g.house && g.dev_id === me.id), sales = await DB.sales(), payouts = await DB.payouts();
  const rows = mine.map(g => {
    const s = sales.find(s => s.game_id === g.id), total = +(s?.total || 0), paid = payouts.filter(p => p.game_id === g.id).reduce((a, p) => a + +p.amount_usd, 0);
    const fee = orders.find(o => o.game_id === g.id && o.kind === 'publish' && o.status !== 'rejected');
    return `<div class="row"><b>${esc(g.title)}</b><span class="tag ${g.status}">${STATUS[g.status]}</span>${+g.price_usd ? `<small>${s?.n || 0} بيعة · ${total}$ · نصيبك الباقي ${total - commission(total) - paid}$</small>` : fee ? `<small>رسوم النشر: ${STATUS[fee.status]}</small>` : `<button data-pay="publish" data-id="${g.id}">ادفع رسوم النشر ${feeFor(+g.size_mb)}$</button>`}</div>`;
  }).join('');
  v.innerHTML = `<h2>انشر لعبتك</h2><p class="note">المجانية: رسوم نشر 1$ لحد 1 جيجا، و5$ لو أكبر. المدفوعة: من غير رسوم نشر، والمنصة تاخد 100$ مرة واحدة لما مبيعات اللعبة توصل 1000$.</p>
  <form id="gameF" class="panel"><label>اسم اللعبة<input name="title" required maxlength="80"></label><label>الوصف<textarea name="description" required maxlength="1000"></textarea></label>
  <label>السعر بالدولار (0 = مجانية)<input name="price" type="number" min="0" step="0.5" value="0" required></label>
  <label>صورة الغلاف (أقل من 3 ميجا)<input name="cover" type="file" accept="image/png,image/jpeg,image/webp" required></label>
  <label>اختار ملف اللعبة علشان نقيس حجمه (مش بيترفع)<input name="pick" type="file" required></label><output id="sz"></output>
  <label>رابط تحميل اللعبة (Google Drive أو MediaFire)<input name="url" type="url" pattern="https://.*" dir="ltr" required></label>
  <label>هتستلم فلوسك على إيه؟ (رقم فودافون أو إنستاباي)<input name="payout"></label><button>ابعت للمراجعة</button></form>
  <h3>ألعابي</h3><div class="list">${rows || '<p class="empty">لسه ما نشرتش حاجة.</p>'}</div>`;
  $('#gameF').pick.onchange = e => { const mb = e.target.files[0].size / 1048576; $('#sz').textContent = `الحجم: ${size(mb)}` + (+$('#gameF').price.value ? '' : ` · رسوم النشر ${feeFor(mb)}$`); };
}
async function admin(v) {
  const sales = await DB.sales(), payouts = await DB.payouts();
  const total = sales.reduce((a, s) => a + +s.total, 0), cut = sales.reduce((a, s) => a + commission(+s.total), 0);
  const fees = orders.filter(o => o.kind === 'publish' && o.status === 'approved').reduce((a, o) => a + +o.amount_usd, 0);
  const title = id => esc(games.find(g => g.id === id)?.title);
  const pend = await Promise.all(orders.filter(o => o.status === 'pending').map(async o => `<div class="row"><b>${title(o.game_id)}</b><small>${o.kind === 'buy' ? 'شراء' : 'رسوم نشر'} · ${o.amount_egp} جنيه · ${METHODS[o.method]} · من ${esc(o.sender)}</small><a href="${esc(await DB.receiptUrl(o.receipt))}" data-receipt>الإيصال</a><button data-order="${o.id}" data-to="approved">تأكيد</button><button class="ghost" data-order="${o.id}" data-to="rejected">رفض</button></div>`));
  const review = await Promise.all(games.filter(g => !g.house && g.status === 'pending').map(async g => { const f = await DB.file(g.id);
    const paid = +g.price_usd > 0 || orders.some(o => o.game_id === g.id && o.kind === 'publish' && o.status === 'approved');
    return `<div class="row"><b>${esc(g.title)}</b><small>${price(g)} · ${size(g.size_mb)}${paid ? '' : ' · لسه ما دفعش رسوم النشر'}</small>${f ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">جرّب الملف</a>` : ''}<button data-gm="${g.id}" data-to="approved" ${paid ? '' : 'disabled'}>انشر</button><button class="ghost" data-gm="${g.id}" data-to="rejected">رفض</button></div>`; }));
  const owed = await Promise.all(sales.map(async s => { const paid = payouts.filter(p => p.game_id === s.game_id).reduce((a, p) => a + +p.amount_usd, 0), due = s.total - commission(+s.total) - paid;
    const g = games.find(g => g.id === s.game_id), f = await DB.file(s.game_id);
    return due > 0 && g.dev_id !== me.id ? `<div class="row"><b>${esc(g.title)}</b><small>مستحق للمطوّر ${due}$ · ${esc(f?.payout)}</small><button data-payout="${s.game_id}" data-amount="${due}">حوّلتله</button></div>` : ''; }));
  v.innerHTML = `<h2>لوحة التحكم</h2><div class="stats"><div><b>${total}$</b>مبيعات</div><div><b>${cut}$</b>عمولة المنصة</div><div><b>${fees}$</b>رسوم نشر</div></div>
  <h3>تحويلات مستنية تأكيدك</h3><p class="note">راجع وصول الفلوس في حسابك قبل التأكيد. صورة الإيصال لوحدها مش كفاية.</p><div class="list">${pend.join('') || '<p class="empty">مفيش.</p>'}</div>
  <h3>ألعاب مستنية المراجعة</h3><p class="note">افحص أي ملف ببرنامج حماية قبل نشره.</p><div class="list">${review.join('') || '<p class="empty">مفيش.</p>'}</div>
  <h3>فلوس المطوّرين</h3><div class="list">${owed.join('') || '<p class="empty">مفيش مستحقات.</p>'}</div>
  <h3>بيانات الدفع</h3><form id="cfgF" class="panel"><label>سعر الدولار بالجنيه<input name="egp_rate" type="number" step="0.01" min="1" value="${cfg.egp_rate}" required></label><label>فودافون كاش<input name="vodafone" value="${esc(cfg.vodafone)}"></label><label>إنستاباي<input name="instapay" value="${esc(cfg.instapay)}"></label><label>الحساب البنكي<input name="bank" value="${esc(cfg.bank)}"></label><button>حفظ</button></form>`;
}
function auth(signup) {
  modal(`<h2>${signup ? 'حساب جديد' : 'تسجيل الدخول'}</h2><form id="authF" data-signup="${signup ? 1 : ''}">${signup ? '<label>الاسم<input name="name" required></label>' : ''}<label>الإيميل<input name="email" type="email" dir="ltr" required></label><label>الباسورد<input name="password" type="password" minlength="6" dir="ltr" required></label><button>${signup ? 'اعمل الحساب' : 'دخول'}</button></form><button class="link" data-auth="${signup ? '' : 1}">${signup ? 'عندي حساب' : 'معنديش حساب'}</button>`);
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'); if (!t) return; const d = t.dataset;
  try {
    if (d.scroll) { e.preventDefault(); $('#' + d.scroll).scrollIntoView({ behavior: 'smooth' }); }
    else if ('close' in d) close();
    else if (t.id === 'login') auth(false);
    else if ('auth' in d) auth(!!d.auth);
    else if (t.id === 'logout') { await DB.logout(); location.hash = 'store'; await load(); }
    else if (d.game) await gamePage(d.game);
    else if (d.filter) { filter = d.filter; await route(); }
    else if (d.pay) payForm(d.pay, d.id);
    else if (d.order) { await DB.setOrder(d.order, d.to); await load(); }
    else if (d.gm) { await DB.setGame(d.gm, d.to); await load(); }
    else if (d.payout) { if (confirm(`اتأكدت إنك حوّلت ${d.amount}$؟`)) { await DB.addPayout(d.payout, +d.amount); await load(); } }
    else if ('receipt' in d && t.href.startsWith('data:')) { e.preventDefault(); modal(`<img class="cover" src="${t.href}" alt="إيصال التحويل">`); }
    else if ('receipt' in d) { e.preventDefault(); window.open(t.href, '_blank', 'noopener'); }
  } catch (err) { fail(err); }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), btn = f.querySelector('button'); btn.disabled = true;
  try {
    if (f.id === 'authF') { if (f.dataset.signup) { const inside = await DB.signup(v.name, v.email, v.password); if (!inside) toast('افتح إيميلك وأكّد الحساب وبعدين سجل دخول'); } else await DB.login(v.email, v.password); close(); await load(); }
    else if (f.id === 'payF') { if (v.receipt.size > 5 * 1048576) throw Error('صغّر صورة الإيصال'); await DB.order({ kind: f.dataset.kind, game_id: f.dataset.id, method: v.method, sender: v.sender }, v.receipt, me); close(); toast('الطلب اتبعت للمراجعة'); await load(); }
    else if (f.id === 'gameF') {
      if (v.cover.size > 3 * 1048576) throw Error('صغّر صورة الغلاف');
      await DB.addGame({ title: v.title.trim(), description: v.description.trim(), price_usd: +v.price, size_mb: Math.max(0.1, +(v.pick.size / 1048576).toFixed(1)) }, { url: v.url, payout: v.payout }, v.cover, me);
      toast(+v.price ? 'اتبعتت للمراجعة' : 'اتبعتت. ادفع رسوم النشر من «ألعابي»'); await load();
    }
    else if (f.id === 'cfgF') { await DB.saveSettings({ ...v, egp_rate: +v.egp_rate }); toast('اتحفظ'); await load(); }
  } catch (err) { fail(err); } finally { btn.disabled = false; }
});
addEventListener('hashchange', () => route().catch(fail));
load().catch(fail);
