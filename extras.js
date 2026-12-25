/* 3D picture chart of the mix, nutrient bars, offline helper. No internet or library needed. */
Object.assign(TRANSLATIONS.hi, {'By protein':'प्रोटीन के अनुसार','By energy':'ऊर्जा के अनुसार','Protein':'प्रोटीन','Energy':'ऊर्जा','Source':'स्रोत','link not added':'लिंक नहीं जोड़ा गया',
  'Helper':'सहायक','Tap a question':'सवाल छुएँ','Show me':'दिखाएँ',
  'How do I start?':'शुरू कैसे करें?','Tap the picture of your animal.':'अपने पशु की तस्वीर छुएँ।',
  'How do I choose food?':'सामान कैसे चुनें?','Tap the pictures of the food you have. A tick means chosen.':'जो सामान है उसकी तस्वीर छुएँ। ✓ का मतलब चुना गया।',
  'How do I change a price?':'भाव कैसे बदलें?','Tap the price box and type your shop price.':'भाव के खाने को छुएँ और दुकान का भाव लिखें।',
  'How do I make the feed?':'आहार कैसे बनाएँ?','Weigh each food shown. Then tap Next for each step.':'दिखाया गया हर सामान तौलें। फिर हर कदम के लिए आगे छुएँ।',
  'What if there is no internet?':'इंटरनेट न हो तो?','Open this app once with internet. After that it opens without internet.':'यह ऐप एक बार इंटरनेट से खोलें। बाद में बिना इंटरनेट खुलेगा।'});

/* ---- nutrient bars ---- */
const bars = rows => rows.map(r => {
  const top = +(String(r.need).match(/[\d.]+/g) || [r.got]).pop() || 1;
  return `<div class="bar ${r.ok?'':'low'}"><b>${r.ok?'✓':'✗'} ${r.name}</b><span>${r.got}</span><i><u style="width:${Math.min(100, r.got/top*100)}%"></u></i></div>`;
}).join('');

/* ---- 3D pie ---- */
const COLOURS = ['#c98f1d','#4f8f3a','#2f7f9e','#a8432f','#7a4fa3','#d96c8a','#5d6b7a','#8a6d3b','#2f9e83','#c2571a','#4a62b8','#888'];
// Share of each food in the mix, with its picture on the slice
function pie3d(box) {
  let at = 0;
  const total = box.items.reduce((a,i) => a+i.share, 0) || 1;
  const slices = [...box.items].sort((a,b) => b.share-a.share).map((it,i) => { const a = at, b = at += Math.min(it.share/total, .9999)*2*Math.PI;
    return {...it, a, b, c:COLOURS[i%12], pct:it.share/total*100}; });
  const pt = (t,d=0) => `${(180+170*Math.cos(t)).toFixed(1)} ${(115+100*Math.sin(t)+d).toFixed(1)}`;
  const arc = (a,b,d,dir) => `A170 100 0 ${b-a>Math.PI?1:0} ${dir} ${pt(dir?b:a,d)}`;
  const walls = slices.map(s => { const a = s.a, b = Math.min(s.b, Math.PI);
    return b>a ? `<path d="M${pt(a)} ${arc(a,b,0,1)} L${pt(b,28)} ${arc(a,b,28,0)} Z" fill="${s.c}" style="filter:brightness(.65)"/>` : ''; }).join('');
  const tops = slices.map(s => `<path d="M180 115 L${pt(s.a)} ${arc(s.a,s.b,0,1)} Z" fill="${s.c}" stroke="#fff" stroke-width="2"/>`).join('');
  const photos = slices.filter(s => s.pct>=7 && IMAGES[s.key]).map((s,i) => { const m = (s.a+s.b)/2, x = 180+108*Math.cos(m), y = 115+62*Math.sin(m), r = s.pct>=15 ? 27 : 19;
    return `<clipPath id="clip${i}"><circle cx="${x}" cy="${y-6}" r="${r}"/></clipPath><image href="${IMAGES[s.key]}" x="${x-r}" y="${y-6-r}" width="${r*2}" height="${r*2}" preserveAspectRatio="xMidYMid slice" clip-path="url(#clip${i})"/>
      <circle cx="${x}" cy="${y-6}" r="${r}" fill="none" stroke="#fff" stroke-width="3"/><text x="${x}" y="${y+r+8}" class="pct">${Math.round(s.pct)}%</text>`; }).join('');
  box.innerHTML = `<svg viewBox="0 0 360 248" class="pie" role="img">${walls}${tops}${photos}</svg>
    <div class="keys">${slices.map(s => `<div class="key" style="border-color:${s.c}">${IMAGES[s.key] ? `<img src="${IMAGES[s.key]}" alt="">` : '🌾'}<strong>${s.pct.toFixed(1)}%</strong><span>${T(s.key)}</span></div>`).join('')}</div>`;
}
function drawPie(el, items) { if (el) { el.items = items; pie3d(el); } }

/* ---- use the chart and bars on the "other animals" pages ---- */
if (!$('#root')) {
  const before = resultScreen;
  resultScreen = function () {
    before();
    const [mixT, checkT] = $$('#app table');
    if (!checkT) return;
    checkT.closest('.scroll').outerHTML = bars([...checkT.rows].slice(1).map(r => ({name:r.cells[0].textContent, need:r.cells[1].textContent, got:+r.cells[2].textContent, ok:r.cells[3].textContent=='✓'})));
    const c = $('#c1');
    if (!c) return;
    const foods = ingredientsFor(S.an, S.st);
    const items = [...mixT.rows].slice(1,-1).map(r => ({key:foods.find(g => T(g.n)==r.cells[0].textContent)?.n, share:parseFloat(r.cells[1].textContent)})).filter(i => i.key);
    c.insertAdjacentHTML('afterend', '<div id="pie"></div>'); c.style.display = 'none';
    drawPie($('#pie'), items);
  };
}

/* ---- guide: one spoken step at a time. It follows the screen. No internet or AI needed ---- */
Object.assign(TRANSLATIONS.hi, {'Tap the foods you have.':'जो सामान है उसे छुएँ।','Good. Now tap Next.':'बहुत अच्छा। अब आगे छुएँ।','Guide me':'मुझे बताएँ','Again':'फिर सुनें','Next':'आगे','Close':'बंद करें',
 'Tap the picture of your animal.':'अपने पशु की तस्वीर छुएँ।','Tap the picture that matches its age.':'उसकी उम्र वाली तस्वीर छुएँ।',
 'Tap the foods you have. Then tap Next.':'जो सामान है उसे छुएँ। फिर आगे छुएँ।','Choose the kind of mix. Then tap Next.':'मिश्रण का प्रकार चुनें। फिर आगे छुएँ।',
 'Choose how much feed you want. Then tap Next.':'कितना आहार चाहिए, चुनें। फिर आगे छुएँ।','Check the shop prices. Then tap Next.':'दुकान के भाव देखें। फिर आगे छुएँ।',
 'Now check your shop prices in the boxes. Then tap Next.':'अब खानों में दुकान के भाव देखें। फिर आगे छुएँ।','This is your feed mix. Tap Next to make it.':'यह आपका आहार मिश्रण है। बनाने के लिए आगे छुएँ।',
 'This mix does not meet all needs. Choose more foods.':'यह मिश्रण सभी ज़रूरतें पूरी नहीं करता। और सामान चुनें।'});
let botStep = 0, botKey = '';
document.body.insertAdjacentHTML('beforeend', '<button type="button" id="bot"></button><div id="botbox" hidden></div>');
function say(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = lang=='hi' ? 'hi-IN' : 'en-IN'; u.rate = .85;
  const v = speechSynthesis.getVoices().find(v => v.localService && v.lang.slice(0,2)==u.lang.slice(0,2));   // a voice stored on the phone
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const seen = sel => [...document.querySelectorAll(sel)].find(e => e.offsetParent);
// What to say now, what to point at, and what the Next button does
function botNow() {
  const click = sel => seen(sel) ? () => seen(sel).click() : null;
  const mixing = () => ({text:`${$('#guide p').textContent} ${$('#guide strong').textContent}`, look:'#guide', next:click('#guide #next:enabled')});
  if ($('#root')) {
    const own = [['Tap the picture of your animal.','#s1'], ['Tap the foods you have. Then tap Next.','#s2'], ['Now check your shop prices in the boxes. Then tap Next.','#s2'],
      [$('#s3 .bar.low') || !$('#guide progress') ? 'This mix does not meet all needs. Choose more foods.' : 'This is your feed mix. Tap Next to make it.', '#s3']];
    if (botStep >= own.length && $('#guide progress')) return mixing();
    const i = Math.min(botStep, 3);
    return {text:T(i==0 && $('#animals') ? 'Tap the picture that matches its age.' : own[i][0]), look:own[i][1], next:() => { botStep = i+1; botShow(true); }};
  }
  if (seen('#guide')) return mixing();
  const screens = [['.animal-card','Tap the picture of your animal.'], ['.stage-card','Tap the picture that matches its age.'], ['.ing-grid','Tap the foods you have. Then tap Next.'],
    ['.price-grid','Check the shop prices. Then tap Next.'], ['#app #m','Choose the kind of mix. Then tap Next.'], ['#app #n','Choose how much feed you want. Then tap Next.']];
  let [sel, text] = screens.find(([sel]) => seen(sel) || (sel=='#app #m' && $(sel))) || screens[5];
  const noFood = sel=='.ing-grid' && !$('.ing-grid input:checked');
  if (sel=='.ing-grid') text = noFood ? 'Tap the foods you have.' : 'Good. Now tap Next.';
  const tapPicture = sel=='.animal-card' || sel=='.stage-card';
  return {text:T(text), look:sel, next:tapPicture || noFood ? null : click('#app #n')};
}
function botShow(speak, scroll=true) {
  const box = $('#botbox');
  $$('.bot-look').forEach(e => e.classList.remove('bot-look'));
  $('#bot').textContent = '🤖 ' + T('Guide me');
  $('#bot').hidden = !box.hidden;
  document.body.classList.toggle('bot-open', !box.hidden);
  if (box.hidden) return;
  const now = botNow();
  if (speak && typeof goPage == 'function' && $('#root')) goPage(now.look=='#guide' ? 3 : +now.look.slice(2)-1);
  const target = seen(now.look);
  if (target) { const el = target.matches('.animal-card,.stage-card') ? target.parentElement : target;
    el.classList.add('bot-look'); if (scroll) el.scrollIntoView({behavior:'smooth', block:'start'}); }
  botKey = now.text + lang;
  box.innerHTML = `<p>🤖 ${now.text}</p><div><button type="button" data-bot="again">🔊 ${T('Again')}</button>
    ${now.next ? `<button type="button" data-bot="next" class="go">${T('Next')} →</button>` : ''}<button type="button" data-bot="close" aria-label="${T('Close')}">✕</button></div>`;
  box.querySelector('[data-bot=again]').onclick = () => say(now.text);
  box.querySelector('[data-bot=close]').onclick = () => { box.hidden = true; if (window.speechSynthesis) speechSynthesis.cancel(); botShow(); };
  const n = box.querySelector('[data-bot=next]');
  if (n) n.onclick = () => now.next();
  if (speak) say(now.text);
}
document.addEventListener('change', e => { if (e.target.closest('.ing-grid') && !$('#botbox').hidden && botNow().text + lang != botKey) botShow(true, false); });
// On the home page, tapping an animal moves the guide to the foods
document.addEventListener('click', e => { if (e.target.closest('[data-a]') && !$('#botbox').hidden) { botStep = 1; setTimeout(() => botShow(true), 200); } });
$('#bot').onclick = () => { botStep = 0; $('#botbox').hidden = false; botShow(true); };
// When the farmer taps something and the screen changes, move to the matching step
let botWait;
new MutationObserver(list => {
  if (list.every(m => (m.target.nodeType==1 ? m.target : m.target.parentElement)?.closest('#botbox,#bot'))) return;
  clearTimeout(botWait);
  botWait = setTimeout(() => { if (!$('#botbox').hidden && botNow().text + lang != botKey) botShow(true); else if (!$('#botbox').hidden) { const t = seen(botNow().look); if (t) (t.matches('.animal-card,.stage-card') ? t.parentElement : t).classList.add('bot-look'); } }, 150);
}).observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['hidden','style']});
botShow();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');

/* Broiler, Layer and Duck as separate animals (same values as before) */
const pickStages = re => Object.fromEntries(Object.entries(AN.Poultry.st).filter(([k]) => re.test(k)));
AN.Broiler = {s:AN.Poultry.s, st:pickStages(/^Broiler/)};
AN.Layer = {s:AN.Poultry.s, st:pickStages(/^(Chick|Grower|Layer)/)};
AN.Duck = {s:AN.Poultry.s, st:pickStages(/^Duck/)};
Object.assign(TRANSLATIONS.hi, {'Broiler':'ब्रॉयलर','Layer':'लेयर','Duck':'बत्तख','Goat':'बकरी','Feed values needed':'आहार के आँकड़े चाहिए',
  'Duck Starter (0–2 weeks)':'बत्तख स्टार्टर (0–2 सप्ताह)','Duck Layer':'अंडा देने वाली बत्तख'});

/* Real photos only. Young animals are shown smaller.
   A photo saved as images/stages/<name>.jpg replaces the general animal photo. */
function stagePic(an, key) {
  const list = Object.keys(AN[an].st), i = Math.max(0, list.indexOf(key));
  if (an=='Poultry') an = /Duck/.test(key) ? 'Duck' : /Broiler/.test(key) ? 'Broiler' : 'Layer';
  const photo = {Broiler:'images/animals/broiler.jpg', Duck:'images/animals/duck.jpg', Layer:'images/animals/layer.jpg', Goat:'images/animals/goat.jpg'}[an] || ANIMAL_IMAGES[an];
  const young = /Chick|Starter|Calf|Piglet|Fry|Kid/.test(key), size = young ? 60 : Math.min(100, 75+i*9);
  const slug = key.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return framed(photo, size, `images/stages/${slug}.jpg`);
}
const framed = (photo, size=100, own='') => `<span class="stage-pic"><span class="frame" style="width:${size}%"><em>📷 ${T('Photo needed')}</em>
  <img src="${photo}" alt="" onerror="this.remove()">${own ? `<img src="${own}" alt="" onerror="this.remove()">` : ''}</span></span>`;
Object.assign(TRANSLATIONS.hi, {'Photo needed':'फ़ोटो चाहिए'});

if (!$('#root')) {
  const shown = stageScreen;
  stageScreen = function () {
    shown();
    $$('.stage-card').forEach(b => {
      b.querySelectorAll('img, .emoji, .age').forEach(x => x.remove());
      b.insertAdjacentHTML('afterbegin', stagePic(S.an, b.dataset.k));
    });
    if (S.an=='Duck') $('.stage-card').parentElement.insertAdjacentHTML('beforeend', ['Duck Starter (0–2 weeks)','Duck Layer'].map((n,i) =>
      `<button type="button" class="stage-card" disabled>${framed('images/animals/duck.jpg', i?100:60)}<b>${T(n)}</b><small>${T('Feed values needed')}</small></button>`).join(''));
  };
  const goat = $('#goat');
  if (goat) goat.onclick = () => { S.an = 'Goat'; S.pick = {}; stageScreen(); };
}

Object.assign(TRANSLATIONS.hi, {'Mixing steps':'मिलाने के कदम'});
if (!$('#root')) {
  const shownResult = resultScreen;
  resultScreen = function () {
    shownResult();
    if (!$('#guide')) return;
    $('#app h2').insertAdjacentHTML('afterend', `<button type="button" class="steps-btn">🥣 ${T('Mixing steps')} ↓</button>`);
    $('.steps-btn').onclick = () => $('#guide').scrollIntoView({behavior:'smooth', block:'center'});
  };
}

Object.assign(TRANSLATIONS.hi, {'Not for this age':'इस उम्र के लिए नहीं'});

/* Prices: no Low/Medium/High. The phone keeps the farmer's own shop prices and the date they were typed */
Object.assign(TRANSLATIONS.hi, {'These are example prices. Type today’s shop price.':'ये उदाहरण भाव हैं। आज की दुकान का भाव लिखें।',
  'Your prices were saved on {x}. Check that they are still right.':'आपके भाव {x} को सहेजे गए थे। देखें कि वे अभी भी सही हैं।'});
let priceDate = '';
try { const old = JSON.parse(localStorage.getItem('feed-prices')); if (old) { Object.assign(S.price, old.price); priceDate = old.date; } } catch (e) {}
function savePrices() {
  priceDate = new Date().toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'});
  try { localStorage.setItem('feed-prices', JSON.stringify({price:S.price, date:priceDate})); } catch (e) {}
  const n = $('.price-note'); if (n) n.textContent = priceText();
}
const priceText = () => '🗓️ ' + (priceDate ? T('Your prices were saved on {x}. Check that they are still right.', {x:priceDate}) : T('These are example prices. Type today’s shop price.'));
const priceNote = () => `<p class="price-note">${priceText()}</p>`;
document.addEventListener('change', e => { if (e.target.matches('[data-p]')) { S.price[e.target.dataset.p] = Math.max(0, +e.target.value); savePrices(); } });
document.addEventListener('click', e => { if (e.target.closest('.price-card [data-d]')) { const i = e.target.closest('.price-card').querySelector('input'); S.price[i.dataset.p] = +i.value; savePrices(); } });
if (!$('#root')) {
  const shownPrices = priceScreen;
  priceScreen = function () {
    shownPrices();
    $$('.price-card .levels, .price-card small').forEach(x => x.remove());
    $('.price-grid')?.insertAdjacentHTML('beforebegin', priceNote());
  };
}

/* "Be careful" box, from the workbook's Restricted Ingredients sheet */
Object.assign(TRANSLATIONS.hi, {'Be careful':'सावधान','Never use mouldy groundnut cake.':'फफूंद लगी मूंगफली खली कभी न दें।',
 'Never give chicks dried poultry manure or rubber seed cake.':'चूज़ों को सूखी मुर्गी खाद या रबर बीज खली कभी न दें।',
 'Keep mustard oil cake within the limit shown by the app.':'सरसों खली ऐप में बताई सीमा से ज़्यादा न दें।','Weigh salt carefully. Too much can harm animals.':'नमक ध्यान से तौलें। ज़्यादा नमक नुकसान करता है।'});
function careBox() {
  const chicks = /^(Chick|Broiler)/.test(S.st);
  const lines = [chicks && 'Never give chicks dried poultry manure or rubber seed cake.', S.an!='Goat' && 'Never use mouldy groundnut cake.',
    'Keep mustard oil cake within the limit shown by the app.', 'Weigh salt carefully. Too much can harm animals.'].filter(Boolean).map(t => T(t));
  return `<div class="care"><b>⚠️ ${T('Be careful')}</b> <button type="button" class="ear" data-say="${esc(lines.join(' '))}" aria-label="${T('Listen')}">🔊</button>${lines.map(t => `<p>${t}</p>`).join('')}</div>`;
}
if (!$('#root')) {
  const shownFoods = ingredientScreen;
  ingredientScreen = function () { shownFoods(); if (AN[S.an].st[S.st].data) $('.ing-grid')?.insertAdjacentHTML('beforebegin', careBox()); };
}

/* Two picture buttons in place of the protein tick boxes */
Object.assign(TRANSLATIONS.hi, {'Extra safe':'अतिरिक्त सुरक्षित','Cheapest mix that meets the needs':'ज़रूरत पूरी करने वाला सबसे सस्ता मिश्रण',
  'A little more protein, in case local foods are weak':'थोड़ा ज़्यादा प्रोटीन, अगर स्थानीय सामान कमज़ोर हो','No extra cost':'कोई अतिरिक्त खर्च नहीं','Not possible with these foods':'इन चीज़ों से संभव नहीं'});
if (!$('#root')) {
  const pricesWithBoxes = priceScreen;
  priceScreen = function () {
    pricesWithBoxes();
    const m = $('#m'), b = $('#b');
    if (!m || !b) return;
    b.checked = false;
    m.closest('p').hidden = b.closest('p').hidden = true;
    m.closest('p').insertAdjacentHTML('beforebegin', '<div id="mixpick"></div>');
    const costs = () => [0,.75].map(margin => {
      const items = ingredientsFor(S.an,S.st).filter(g => S.pick[g.n] && g.max>0)
        .map(g => ({...g, price:+($(`[data-p="${g.n}"]`)?.value ?? S.price[g.n] ?? g.price)}));
      if (S.pick.other) return null;       // the farmer's own item is read only when the feed is made
      const x = solve(nutrients(S.an, AN[S.an].st[S.st], margin), items);
      return Math.abs(x.reduce((a,v) => a+v, 0)-100) < .05 ? items.reduce((a,g,i) => a+x[i]*g.price/100, 0) : NaN;
    });
    const draw = () => {
      const [low, safe] = costs();
      const show = c => c==null ? '' : isNaN(c) ? T('Not possible with these foods') : `₹ ${c.toFixed(2)} / kg`;
      const cards = [[false,'💰','Low cost','Cheapest mix that meets the needs',low], [true,'🛡️','Extra safe','A little more protein, in case local foods are weak',safe]];
      $('#mixpick').innerHTML = cards.map(([v,icon,name,why,c]) => `<div class="pickmix ${m.checked==v?'sel':''}">
        <button type="button" data-mix="${+v}" aria-pressed="${m.checked==v}"><span>${icon}</span><b>${m.checked==v?'✓ ':''}${T(name)}</b><small>${T(why)}</small>
        <strong>${show(c)}</strong>${v && safe!=null && Math.abs(safe-low)<.005 ? `<small>${T('No extra cost')}</small>` : ''}</button>
        <button type="button" class="ear" data-say="${esc(T(name)+'. '+T(why)+'. '+show(c))}" aria-label="${T('Listen')}">🔊</button></div>`).join('');
      $$('[data-mix]').forEach(btn => btn.onclick = () => { m.checked = !!+btn.dataset.mix; draw(); });
    };
    draw();
    $('.price-grid').addEventListener('input', draw);
    $('.price-grid').addEventListener('click', () => setTimeout(draw));
  };
}
