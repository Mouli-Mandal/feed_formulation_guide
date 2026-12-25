/* One-page screen. All feed calculations come from script.js. */
Object.assign(TRANSLATIONS.hi, {'All animals':'सभी पशु','Easy 1 kg Feed Maker':'आसान 1 किलो आहार','Pick animal and age':'पशु और उम्र चुनें','Tap foods you have':'जो सामान है उसे छुएँ',
 'Your 1 kg mix':'आपका 1 किलो मिश्रण','Mixing guide':'मिलाने का तरीका','Cheapest mix':'सबसे सस्ता','Safety-margin mix':'अतिरिक्त प्रोटीन','Cost of 1 kg':'1 किलो की लागत',
 'Listen':'सुनें','Next':'आगे','Back':'पीछे','Weigh':'तौलें','Cattle, Goat, Mithun, Fish and more':'गाय, मिथुन, मछली और अन्य','Ready with a clean bowl and scale?':'साफ़ बर्तन और तराज़ू तैयार हैं?',
 'Done! Your feed is ready.':'हो गया! आपका आहार तैयार है।','Choose more foods.':'और सामान चुनें।','Mixing sheet':'मिश्रण पर्ची'});
const LIST = [['Pig','Grower (25–60 kg)','Pig Grower','25–60 kg'], ['Poultry','Duck Grower (2–7 weeks)','Duck Grower','2–7 weeks'],
 ['Poultry','Broiler Starter (0–3 weeks)','Broiler Starter','0–3 weeks'], ['Poultry','Broiler Finisher (3–6 weeks)','Broiler Finisher','3–6 weeks'],
 ['Poultry','Chick (0–8 weeks)','Layer Chick','0–8 weeks'], ['Poultry','Grower (8–18 weeks)','Layer Grower','8–18 weeks'],
 ['Poultry','Layer (19–45 weeks)','Layer Phase I','19–45 weeks'], ['Poultry','Layer, late lay (>45 weeks)','Layer Phase II','45+ weeks'],
 ['Goat','Kid Starter (0.5–3 months)','Goat Kid','0.5–3 months'],
 ['Goat','Goat Grower (3–12 months)','Goat Grower','3–12 months'], ['Goat','Lactating or pregnant doe','Mother Goat','Milking or pregnant']];
let pickNo = 0, step = 0, page = 0, group = null, on = new Set();
// Step 1: first the main animals, then the stages of the tapped animal. Numbers point into LIST.
const GROUPS = [['Pig',[0]], ['Duck',[1]], ['Broiler',[2,3]], ['Layer',[4,5,6,7]], ['Goat',[8,9,10]]];
const groupPhoto = an => framed(ANIMAL_IMAGES[an] || `images/animals/${an.toLowerCase()}.jpg`);
function animalTiles() {
  return `<div class="tiles">${GROUPS.map(([an,ids],i) => `<div class="tile ${ids.includes(pickNo)?'sel':''}">
    <button class="tap" data-g="${i}">${groupPhoto(an)}<b>${T(an)}</b></button>${ear(T(an))}</div>`).join('')}</div>
    <a class="more" href="all.html">🐄 ${T('Cattle, Goat, Mithun, Fish and more')} →</a>`;
}
function stageTiles() {
  return `<button type="button" class="more" id="animals">← ${T('All animals')}</button><div class="tiles">${GROUPS[group][1].map(i => `<div class="tile ${i==pickNo?'sel':''}">
    <button class="tap" data-a="${i}">${animal(i)}<b>${T(LIST[i][2])}</b><span class="pill">${T(LIST[i][3])}</span></button>${ear(T(LIST[i][2])+', '+T(LIST[i][3]))}</div>`).join('')}</div>`;
}
const PHONE = matchMedia('(max-width:600px)');
// Phones show one step at a time
function goPage(n) {
  page = Math.max(0, Math.min(3, n)); document.body.dataset.page = page + 1;
  $$('[data-go]').forEach((b,i) => b.classList.toggle('sel', i==page));
  const s = $('.strip'), on1 = $$('[data-go]')[page]; if (s && on1) s.scrollLeft = on1.offsetLeft - s.firstElementChild.offsetLeft;
  if ($('#pager')) { $('#pg-back').disabled = !page && group===null; $('#pg-next').disabled = page==3; $('#pg-no').textContent = (page+1)+' / 4'; }
}
function turn(n) { botStep = Math.max(0, Math.min(3, n)); goPage(n); scrollTo(0,0); if (!$('#botbox').hidden) botShow(true, false); }
S.margin = false;
const foods = () => ingredientsFor(S.an, S.st).filter(g => g.max > 0);
function choose(i) {
  pickNo = i; [S.an, S.st] = LIST[i]; step = 0;
  on = new Set(foods().filter(g => g.sheet).map(g => g.n));
}
const photo = n => IMAGES[n] ? `<img src="${IMAGES[n]}" alt="">` : '<span class="emoji">🌾</span>';
const animal = i => stagePic(i==1 ? 'Duck' : i==0 ? 'Pig' : i<4 ? 'Broiler' : i>=8 ? 'Goat' : 'Layer', LIST[i][1]);
const ear = t => `<button class="ear" data-say="${esc(t)}" aria-label="${T('Listen')}">🔊</button>`;
function mix() {
  const items = foods().filter(g => on.has(g.n)).map(g => ({...g, base:g.price, price:S.price[g.n] ?? g.price}));
  const N = nutrients(S.an, AN[S.an].st[S.st], S.margin ? .75 : 0);
  const x = solve(N, items), sum = x.reduce((a,b) => a+b, 0);
  if (!items.length || Math.abs(sum-100) > .05) return null;
  const share = exact100(x);
  const used = items.map((g,i) => ({...g, n:T(g.n), key:g.n, p:share[i], q:share[i]/100, cost:share[i]/100*g.price})).filter(g => g.p>0).sort((a,b) => b.p-a.p);
  const report = N.map(([name,j,lo,hi]) => {
    const got = items.reduce((a,g,i) => a + x[i]*g.v[j]/100, 0), ok = got >= lo*.999 && got <= hi*1.001;
    return {name:T(name), need: hi==Infinity ? T('at least {x}',{x:lo}) : `${lo} – ${hi}`, got:+got.toFixed(2), cls:ok?'ok':'bad', status:T(ok?'Met':'Not met')};
  });
  const total = used.reduce((a,g) => a+g.cost, 0);
  return {an:T(S.an), st:T(S.st), W:1, used, report, good:report.every(r => r.cls=='ok'), total, per:total, base:used.reduce((a,g) => a+g.q*g.base, 0)};
}
function head(n, t) { return `<h2><i>${n}</i> ${T(t)}</h2>`; }
function render() {
  current = render;
  const y = scrollY, d = mix(), grams = g => (g.q*1000).toFixed(g.q<.01?1:0)+' g';
  $('#root').innerHTML = `<header><div><small>Papum Pare</small><h1>${T('Easy 1 kg Feed Maker')}</h1></div><div id="languages"></div></header>
  <nav class="strip">${['Pick animal and age','Tap foods you have','Your 1 kg mix','Mixing guide'].map((t,i) => `<button data-go="s${i+1}"><i>${i+1}</i> ${T(t)}</button>`).join('')}</nav>
  <div class="grid"><div>
    <section class="card" id="s1">${head(1,'Pick animal and age')}${group===null ? animalTiles() : stageTiles()}</section>
    <section class="card" id="s2">${head(2,'Tap foods you have')}${priceNote()}${careBox()}<div class="tiles">${ingredientsFor(S.an,S.st).map(g => g.max<=0 ? `<div class="tile locked">
      <button class="tap" disabled>${photo(g.n)}<b>${T(g.n)}</b><small>🚫 ${T('Not for this age')}</small></button>${ear(T(g.n)+'. '+T('Not for this age'))}</div>` : `<div class="tile ${on.has(g.n)?'on':'off'}">
      <button class="tap" data-f="${g.n}" aria-pressed="${on.has(g.n)}">${photo(g.n)}<b>${T(g.n)}</b></button>
      <label>₹ <input type="number" min="0" step="any" data-p="${g.n}" value="${S.price[g.n] ?? g.price}" aria-label="${T(g.n)} ₹/kg"> /kg</label>${ear(T(g.n))}</div>`).join('')}</div></section>
  </div><div>
    <section class="card leaf" id="s3">${head(3,'Your 1 kg mix')}
      <div class="modes">${[[false,'Cheapest mix'],[true,'Safety-margin mix']].map(([v,t]) => `<button data-m="${+v}" class="${S.margin==v?'sel':''}">${T(t)}</button>`).join('')}</div>
      ${d ? `<p>${T('Cost of 1 kg')}</p><strong class="big">₹ ${d.per.toFixed(2)}</strong>
      <p>${T(d.good ? '✅ All targets are met.' : '⚠️ Not all targets are met. See the nutrient check.')}</p>
      ${d.used.map(g => `<div class="row">${photo(g.key)}<span>${g.n}</span><strong>${grams(g)}</strong></div>`).join('')}
      ${bars(d.report.map(r => ({...r, ok:r.cls=='ok'})))}<div id="pie"></div>
      <button class="main" id="pdf">📄 ${T('Mixing sheet')}</button>` : `<p class="warn">⚠️ ${T('Choose more foods.')}</p>`}</section>
    <section class="card" id="s4">${head(4,'Mixing guide')}<div id="guide"></div></section>
  </div></div>
  <nav id="pager"><button type="button" id="pg-back">← ${T('Back')}</button><span id="pg-no"></span><button type="button" id="pg-next" class="sel">${T('Next')} →</button></nav>`;
  translatePage();
  $$('[data-go]').forEach((b,i) => b.onclick = () => PHONE.matches ? turn(i) : $('#'+b.dataset.go).scrollIntoView({behavior:'smooth'}));
  $('#pg-back').onclick = () => { if (!page && group!==null) { group = null; render(); } else turn(page-1); }; $('#pg-next').onclick = () => turn(page+1);
  goPage(page);
  $$('[data-g]').forEach(b => b.onclick = () => { group = +b.dataset.g; render(); });
  if ($('#animals')) $('#animals').onclick = () => { group = null; render(); };
  $$('[data-a]').forEach(b => b.onclick = () => { choose(+b.dataset.a); if (PHONE.matches) page = 1; render(); if (PHONE.matches) scrollTo(0,0); });
  $$('[data-f]').forEach(b => b.onclick = () => { on.has(b.dataset.f) ? on.delete(b.dataset.f) : on.add(b.dataset.f); step = 0; render(); });
  $$('[data-p]').forEach(e => e.onchange = () => { S.price[e.dataset.p] = Math.max(0, +e.value); render(); });
  $$('[data-m]').forEach(b => b.onclick = () => { S.margin = !!+b.dataset.m; step = 0; render(); });
  if (d) {
    drawPie($('#pie'), d.used.map(g => ({key:g.key, share:g.p})));
    $('#pdf').onclick = () => downloadReport('mix', d).catch(() => alert(T('The file could not be made. Check your internet connection and reload the page.')));
    const steps = [[animal(pickNo), '1 kg', T('Ready with a clean bowl and scale?')],
      ...d.used.map(g => [photo(g.key), grams(g), `${T('Weigh')}: ${g.n}`]),
      ...[0,2,3,4,5].map((k,i) => [`<span class="emoji">${['⚙️','🥣','🔄','💧','☀️'][i]}</span>`, '', T(STEPS[k])]),
      ['<span class="emoji">🎉</span>', '1 kg', T('Done! Your feed is ready.')]];
    const draw = () => {
      const [img,big,text] = steps[step];
      $('#guide').innerHTML = `<progress max="${steps.length}" value="${step+1}"></progress><div class="people">👩‍🌾 👨‍🌾</div><p class="bubble">${text}</p>
        <div class="move">${img}</div><strong class="big">${big}</strong>${ear(text+' '+big)}<div class="modes">
        <button id="prev" ${step?'':'disabled'}>← ${T('Back')}</button><button id="next" class="sel" ${step<steps.length-1?'':'disabled'}>${T('Next')} →</button></div>`;
      $('#prev').onclick = () => { step--; draw(); }; $('#next').onclick = () => { step++; draw(); };
    };
    draw();
  }
  scrollTo(0,y);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (!b || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(b.dataset.say); u.lang = lang=='hi' ? 'hi-IN' : 'en-IN'; u.rate = .85; speechSynthesis.speak(u);
});
choose(0); render();
