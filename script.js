/* ==========================================================
   Farm Feed Mixer
   1. Ingredient data   2. Animals and stages   3. Optimiser
   4. Screens           5. Results and downloads
   ========================================================== */

/* ---------- 1. INGREDIENT DATA ---------- */
// Picture paths are in images.js

// Columns are named in the next comment. max... = highest % allowed per animal group.
// name|price|CP|CF|Fat|Ca|P|availP|Lys|Met|TDN|poultryME|pigDE|maxCattle|maxFish|maxPig|maxPoultry|MSP
const ING=`Maize|24|8.8|2.2|3.8|.02|.28|.08|.25|.18|80|3300|3500|50|20|65|65|24.10
Broken rice|20|7.9|.5|.9|.04|.12|.05|.28|.18|80|3200|3600|30|20|40|30|
Wheat bran|20|15.5|10|4|.14|1.1|.2|.6|.2|65|1300|2500|30|15|15|10|
Rice bran (full-fat)|18|12.5|12|13|.07|1.5|.2|.55|.25|70|2700|3000|30|40|25|10|
De-oiled rice bran|14|14|12|1|.1|1.4|.2|.6|.28|60|1900|2700|30|40|25|15|
Mustard oil cake|28|34|12|8|.6|1|.3|1.6|.65|72|1900|2900|15|20|5|5|
Groundnut cake|40|42|8|6|.15|.55|.2|1.5|.45|75|2500|3300|15|15|5|5|
Soybean meal|45|44|7|1|.3|.65|.22|2.7|.62|78|2230|3500|30|40|30|40|
Sunflower cake|28|32|24|1.1|.21|1|.16|1.1|.7|60|1600|2500|15|10|5|5|
Fish meal|60|50|1|8|6|3|3|3.4|1.3|68|2600|3200|0|15|5|8|
Blood meal|70|80|1|1|.3|.25|.2|7|1|60|2800|2700|0|5|3|3|
Azolla (dried)|25|23|14|4|1.3|.6|.3|1|.35|55|1800|2400|10|15|10|5|
Duckweed (dried)|25|30|10|4|1.2|.9|.4|1.4|.5|60|2000|2600|10|15|10|5|
Mineral mixture|60|0|0|0|20|12|12|0|0|0|0|0|2|2|0|0|
Salt|8|0|0|0|0|0|0|0|0|0|0|0|1|1|.4|.3|
DCP|45|0|0|0|23|18|18|0|0|0|0|0|2|2|2|3|
Limestone|6|0|0|0|38|0|0|0|0|0|0|0|2|0|2|10|
Molasses|18|3|0|0|.8|.08|.05|0|0|72|1960|2500|10|5|5|3|
Vegetable oil|110|0|0|99|0|0|0|0|0|180|8800|8000|0|4|3|4|
Vitamin premix|150|0|0|0|0|0|0|0|0|0|0|0|0|.5|.25|.25|
DL-Methionine|350|58|0|0|0|0|0|0|99|0|0|0|0|.4|.2|.4|
L-Lysine|200|95|0|0|0|0|0|78|0|0|0|0|0|.4|.4|.4|`.split('\n').map(l=>{const a=l.split('|');return{n:a[0],price:+a[1],v:a.slice(2,13).map(Number),max:a.slice(13,17).map(Number),msp:a[17]}});
ING.push({n:'Colocasia (tuber)',price:26,v:[1.8,1,.2,.03,.05,0,.08,.02,0,0,1050],max:[0,0,0,0]},
         {n:'Raw banana',price:11,v:[1.1,.6,.2,.01,.03,0,.04,.01,0,0,950],max:[0,0,0,0]});
ING.forEach(g => g.v[11] = 0);   // column 11 = cystine

// Pig and poultry nutrient values from Papum_Pare_Poultry_Pig_BOM.xlsx
// [CP, Energy, CF, Fat, Ca, P (pig: total, poultry: available), Lys, Met, Cys]
const SHEET_VALUES = {
  pig: {
    'Maize':[8.8,3500,2.2,3.8,.02,.28,.25,.18,.163], 'Broken rice':[7.9,3600,.5,.9,.04,.12,.28,.18,.142],
    'De-oiled rice bran':[14,2700,12,1,.1,1.4,.6,.28,.238], 'Wheat bran':[15.5,2500,10,4,.14,1.1,.6,.2,.326],
    'Soybean meal':[44,3500,7,1,.3,.65,2.7,.62,.704], 'Groundnut cake':[42,3300,8,6,.15,.55,1.5,.45,.546],
    'Mustard oil cake':[34,2900,12,8,.6,1,1.6,.65,.816], 'Fish meal':[50,3200,1,8,6,3,3.4,1.3,.5],
    'L-Lysine':[0,0,0,0,0,0,78,0,0] },
  poultry: {
    'Maize':[8.8,3300,2.2,3.8,.02,.09,.25,.18,.163], 'Broken rice':[7.9,3100,.5,.9,.04,.04,.28,.18,.142],
    'De-oiled rice bran':[14,1900,12,1,.1,.28,.6,.28,.238], 'Soybean meal':[44,2400,7,1,.3,.22,2.7,.62,.704],
    'Groundnut cake':[42,2600,8,6,.15,.18,1.5,.45,.546], 'Mustard oil cake':[34,2200,12,8,.6,.3,1.6,.65,.816],
    'Fish meal':[50,2800,1,8,6,2.8,3.4,1.3,.5], 'Vegetable oil':[0,8500,0,99,0,0,0,0,0],
    'DL-Methionine':[0,0,0,0,0,0,0,99,0] }
};

/* ---------- 2. ANIMALS AND STAGES ---------- */
// Cattle, mithun, carp and some pig stages:
// [cpMin,cpMax,enMin,enMax,fibreMax,fatMin,fatMax,caMin,caMax,pMin,pMax,lysMin,metMin]
const row = (a,b,c,d,e,f,g,h,i,j) => [a,b,c,d,e,f,g,h,i,j,1,0,0];
const calf = [23,26,70,80,7,4,8,1.2,1.8,.8,1.2,0,0], grow = [22,25,65,78,10,3,7,1,1.6,.6,1.1,0,0];
const heifer = row(18,22,68,75,12,2.5,6,.8,1.5,.5), adult = row(16,20,65,75,12,2.5,6,.8,1.5,.5),
      milk = row(20,23,68,75,12,2.5,6,.8,1.5,.5);
const fish = (a,b,l,m,f) => [a,b,0,0,8,5,f,.5,2.5,.6,1.5,l,m];

// Stages taken from the spreadsheet.
// min / max = [CP, Energy, Fibre, Fat, Ca, P, Lys, Met, Met+Cys];  lim = ingredient: [min %, max %]
const names = ['Maize','Broken rice','De-oiled rice bran','Soybean meal','Groundnut cake','Mustard oil cake',
  'Fish meal','Vegetable oil','Limestone','DCP','Salt','DL-Methionine','Vitamin premix'];
function poultry(min, max, maxima) {           // maxima follows the order of names (first 10 and Met)
  const [mz,br,dorb,soy,gn,mu,fm,oil,lime,dcp,met] = maxima, lim = {};
  [mz,br,dorb,soy,gn,mu,fm,oil,lime,dcp,.3,met,.25].forEach((hi,i) =>
    lim[names[i]] = [i==10 ? .3 : i==12 ? .25 : 0, hi]);
  lim['Groundnut cake'] = lim['Wheat bran'] = [0,0];   // not allowed in the spreadsheet
  return {min, max, lim};
}
const pigGrower = {
  min:[18,3300,0,2,.6,.5,1,.25,.56], max:[20,3500,6,8,.9,.8,1.3,.5,1],
  lim:{'Maize':[0,65],'Broken rice':[0,40],'De-oiled rice bran':[0,25],'Wheat bran':[0,15],
    'Colocasia (tuber)':[0,0],'Raw banana':[0,0],'Soybean meal':[0,30],'Groundnut cake':[0,0],
    'Mustard oil cake':[0,5],'Fish meal':[0,5],'Limestone':[0,2],'DCP':[0,2],'Salt':[.4,.4],
    'L-Lysine':[0,0],'Vegetable oil':[0,0],'DL-Methionine':[0,0],'Vitamin premix':[.25,.25]} };

const AN = {
  Cattle:{s:0, st:{'Calf (0–6 months)':calf,'Growing (6–12 months)':grow,'Heifer (1–2 years)':heifer,
    'Adult (>2 years)':adult,'Lactating Cow (>2 years)':milk,'Dry Cow (>2 years)':adult}},
  Mithun:{s:0, st:{'Calf (0–6 months)':calf,'Growing (6–18 months)':grow,'Adult (>18 months)':adult,
    'Pregnant Female':milk,'Lactating Female':milk}},
  Carp:{s:1, st:{'Fry (0–1 month)':fish(35,40,2,1,10),'Fingerling (1–3 months)':fish(30,35,1.7,.86,8),
    'Juvenile (3–6 months)':fish(30,35,1.7,.86,8),'Grow-out (6–12 months)':fish(28,32,1.6,.8,8),
    'Broodstock (>1 year)':fish(30,35,1.7,.86,8)}},
  Pig:{s:2, st:{'Piglet (0–2 months)':[20,23,3300,3500,5,0,8,.7,1,.6,.9,1.2,.3],
    'Grower (25–60 kg)':pigGrower,
    'Finisher (4–6 months)':[18,20,3200,3500,8,0,8,.5,.9,.4,.8,.8,.2],
    'Sow':[16,19,3100,3400,8,0,8,.75,1.1,.6,.9,.7,.2],'Boar':[16,19,3000,3300,8,0,8,.75,1.1,.6,.9,.7,.2]}},
  Poultry:{s:3, st:{
    'Chick (0–8 weeks)':poultry([20,2700,0,2,1,.45,.9,.38,.62],[22,2950,6,6,1.3,.7,1.3,.65,1.1],[55,25,10,32,8,5,8,3,3,2,.4]),
    'Grower (8–18 weeks)':poultry([16,2500,0,2,.9,.4,.65,.3,.52],[18,2750,7,6,1.3,.65,1,.55,1],[55,30,20,25,8,5,6,3,3,2,.4]),
    'Layer (19–45 weeks)':poultry([18,2600,0,2,3,.4,.7,.35,.58],[20,2850,6,6,4,.65,1,.55,1],[50,30,15,30,5,5,8,3,10,2,.3]),
    'Layer, late lay (>45 weeks)':poultry([16,2500,0,2,3.5,.35,.65,.3,.52],[18,2750,6.5,6,4.2,.6,.95,.5,.95],[50,30,20,25,5,5,6,3,11,2,.3]),
    'Broiler Starter (0–3 weeks)':poultry([22,3000,0,2.5,1,.45,1.15,.45,.9],[24,3200,5,7,1.3,.75,1.5,.75,1.4],[60,15,0,35,10,5,8,4,2.5,2,.5]),
    'Broiler Finisher (3–6 weeks)':poultry([19.5,3100,0,2.5,.85,.42,1.05,.39,.72],[21.5,3300,5,7,1.2,.7,1.4,.7,1.3],[60,15,0,35,10,5,8,4,2.5,2,.5]),
    'Duck Grower (2–7 weeks)':poultry([16,2800,0,2,.6,.3,.65,.3,.6],[19,3100,6,7,1.2,.6,1.2,.6,1.1],[60,30,20,30,0,5,8,3,3,2,.5])
  }}
};

// Nutrient list for a stage: [label, column in ingredient data, minimum, maximum]
function nutrients(an, t, margin) {
  const s = AN[an].s, en = [8,null,10,9][s], P = s==3 ? 5 : 4;
  const enName = ['TDN %','','DE kcal/kg','ME kcal/kg'][s];
  if (t.lim) {   // spreadsheet stage
    const cols = [0,en,1,2,3,P,6,7,12];
    return ['Protein %',enName,'Fibre %','Fat %','Calcium %','Phosphorus %','Lysine %','Methionine %','Met+Cys %']
      .map((n,i) => [n, cols[i], t.min[i] + (i==0 ? margin : 0), t.max[i]]);
  }
  const out = [['Protein %',0,t[0]+margin,t[1]]];
  if (en !== null) out.push([enName,en,t[2],t[3]]);
  out.push(['Fibre %',1,0,t[4]], ['Fat %',2,t[5],t[6]], ['Calcium %',3,t[7],t[8]], ['Phosphorus %',P,t[9],t[10]]);
  if (t[11]) out.push(['Lysine %',6,t[11],Infinity], ['Methionine %',7,t[12],Infinity]);
  return out;
}

/* ---------- 3. OPTIMISER (least-cost linear programme) ---------- */
// Simplex method. rows = [coefficients, '<' '>' or '=', right side]; minimises obj.
function lp(obj,rows){const n=obj.length,m=rows.length,T=[],B=[],cost=obj.slice();let k=n;const ex=[];
rows.forEach(([a,op,b],i)=>{if(op=='<')ex.push([i,1,0,1]);else{if(op=='>')ex.push([i,-1,0,0]);ex.push([i,1,1e7,1])}});
rows.forEach(([a,op,b])=>T.push([...a,...ex.map(()=>0),b]));
ex.forEach(([i,v,cc,basic])=>{T[i][k]=v;cost[k]=cc;if(basic)B[i]=k;k++});
for(let it=0;it<5000;it++){let e=-1;for(let j=0;j<k;j++){let r=cost[j];for(let i=0;i<m;i++)r-=cost[B[i]]*T[i][j];if(r<-1e-7){e=j;break}}
if(e<0)break;let l=-1,best=1/0;for(let i=0;i<m;i++)if(T[i][e]>1e-9){const q=T[i][k]/T[i][e];if(q<best-1e-9||(q<best+1e-9&&B[i]<B[l])){best=q;l=i}}
if(l<0)break;const p=T[l][e];T[l]=T[l].map(x=>x/p);for(let i=0;i<m;i++)if(i!=l&&T[i][e]){const f=T[i][e];T[i]=T[i].map((x,j)=>x-f*T[l][j])}B[l]=e}
const x=Array(n).fill(0);B.forEach((b,i)=>{if(b<n)x[b]=T[i][k]});return x}

// Total is always 100 %. Nutrient shortfalls are allowed only at a very high penalty,
// so missing ingredients are redistributed and the closest possible mix is returned.
function solve(N, items, better) {
  const n = items.length, slacks = [];
  N.forEach((q,j) => { if (q[2]>0) slacks.push([j,'>',q[2]]); if (q[3]<Infinity) slacks.push([j,'<',q[3]]); });
  const w = n + slacks.length + 1, zero = () => Array(w).fill(0), rows = [], obj = zero();
  items.forEach((g,i) => obj[i] = g.price/100);
  slacks.forEach((z,k) => obj[n+k] = 1000/z[2]);
  obj[w-1] = 1000;                       // unfilled part of the 100 %
  slacks.forEach(([j,op,b],k) => {
    const a = zero(); items.forEach((g,i) => a[i] = g.v[N[j][1]]/100/b);
    a[n+k] = (op=='>' ? 1 : -1)/b; rows.push([a,op,1]);
  });
  const total = zero(); items.forEach((g,i) => total[i] = 1); total[w-1] = 1; rows.push([total,'=',100]);
  items.forEach((g,i) => {
    const a = zero(); a[i] = 1; rows.push([a,'<',g.max]);
    if (g.min) rows.push([a,'>',g.min]);
  });
  let x = lp(obj, rows);
  if (better) {                          // optional: most protein for at most 2 % extra cost
    const cost = items.reduce((t,g,i) => t + x[i]*g.price/100, 0), o = obj.slice(), a = zero();
    items.forEach((g,i) => { o[i] = -g.v[0]/1000; a[i] = g.price/100; });
    x = lp(o, [...rows, [a,'<',cost*1.02]]);
  }
  return x.slice(0,n);
}

// Ingredients usable for one animal and stage, with their limits and nutrient values
function ingredientsFor(an, stage) {
  const s = AN[an].s, t = AN[an].st[stage], table = SHEET_VALUES[s==2 ? 'pig' : s==3 ? 'poultry' : ''] || {};
  return ING.map(g => {
    let max = g.max[s], min = 0;
    if (s==0 && g.n=='Salt') min = 1;
    if (s==0 && g.n=='Mineral mixture') min = 2;
    if (s>0 && g.n=='Vitamin premix') min = max;
    if (s>1 && g.n=='Salt') min = max;
    const sheet = t.lim && t.lim[g.n];
    if (sheet) [min,max] = sheet;
    const v = g.v.slice(), o = table[g.n];
    if (o) { [v[0],,v[1],v[2],v[3]] = o; v[s==2?10:9] = o[1]; v[s==2?4:5] = o[5]; v[6]=o[6]; v[7]=o[7]; v[11]=o[8]; }
    v[12] = v[7] + v[11];
    return {n:g.n, price:g.price, msp:g.msp, v, min, max, sheet:!!sheet};
  }).filter(g => g.max>0 || g.sheet);
}

/* ---------- 4. SCREENS ---------- */
// ---- Language: T('English text', {x:...}) returns the text in the chosen language
let lang = 'en', current = null;        // current = screen to redraw after a language change
try { const saved = localStorage.getItem('feedLang'); if (LANGUAGES[saved]) lang = saved; } catch (e) {}
function T(text, vars={}) {
  const out = TRANSLATIONS[lang]?.[text.trim()] || text;
  return out.replace(/\{(\w)\}/g, (m,k) => vars[k] ?? m);
}
function translatePage() {               // fixed text written in index.html
  document.documentElement.lang = lang; document.title = T('Farm Feed Mixer');
  document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = T(el.dataset.i18n));
  document.querySelectorAll('.img-slot[data-alt]').forEach(el => el.textContent = T('{x} image', {x:T(el.dataset.alt)}));
  document.querySelectorAll('img[data-name]').forEach(el => el.alt = T(el.dataset.name));
  document.querySelector('#languages').innerHTML = '<span>🌐 ' + T('Language') + '</span>' + Object.entries(LANGUAGES)
    .map(([code,name]) => `<button data-lang="${code}" class="${code==lang?'active':''}" aria-pressed="${code==lang}">${name}</button>`).join('');
  document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLanguage(b.dataset.lang));
}
function setLanguage(code) {             // redraws the page, keeping what was typed or ticked
  const fields = () => [...document.querySelectorAll('#app input, #app select')];
  const kept = fields().map(f => [f.value, f.checked]), y = scrollY;
  lang = code; try { localStorage.setItem('feedLang', code); } catch (e) {}
  translatePage();
  if (current) {
    current();
    fields().forEach((f,i) => { if (kept[i]) { f.value = kept[i][0]; f.checked = kept[i][1]; } });
    scrollTo(0,y);
  }
}
// Replace each empty box with its photo, only if the file can be loaded
function loadPictures() {
  document.querySelectorAll('[data-img]').forEach(slot => {
    const img = new Image();
    img.onload = () => slot.replaceWith(img);
    img.alt = T(slot.dataset.alt); img.dataset.name = slot.dataset.alt;
    img.src = slot.dataset.img;
  });
}
const S = {an:null, st:null, qty:'', unit:'kg', pick:{}, price:{}, better:false, margin:true, market:'',
           other:{price:0, max:10, n:'', v:[0,0,0,0,0,0]}};
const $ = q => document.querySelector(q), $$ = q => document.querySelectorAll(q);
const app = $('#app'), home = $('#home');
const esc = t => String(t).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const weightKg = () => S.unit=='g' ? S.qty/1000 : +S.qty;    // everything is calculated in kg

function show(html, back) {
  home.hidden = true; app.hidden = false;
  app.innerHTML = html + (back ? `<nav class="nav"><button class="nav-back" id="back">${T('← Back')}</button></nav>` : '');
  if (back) $('#back').onclick = back;
  loadPictures();
  scrollTo(0,0);
}
function showHome() { current = null; app.hidden = true; home.hidden = false; scrollTo(0,0); }
$$('.animal-card .img-slot').forEach(slot => slot.dataset.img = ANIMAL_IMAGES[slot.dataset.alt]);
translatePage();
loadPictures();   // home page pictures
$$('.animal-card').forEach(b => b.onclick = () => { S.an = b.dataset.animal; S.pick = {}; stageScreen(); });

function stageScreen() {
  current = stageScreen;
  show(`<h2>${T('Step 2 of 5: {x} growth stage', {x:T(S.an)})}</h2><div class="grid">${Object.keys(AN[S.an].st)
    .map(k => `<button class="stage-card" data-k="${k}">${T(k)}</button>`).join('')}</div>`, showHome);
  $$('.stage-card').forEach(b => b.onclick = () => { S.st = b.dataset.k; S.pick = {}; quantityScreen(); });
}

function quantityScreen() {
  current = quantityScreen;
  show(`<h2>${T('Step 3 of 5: How much feed?')}</h2>
    <div class="qty"><input id="q" type="number" min="0" step="any" value="${esc(S.qty)}" placeholder="${T('Quantity')}" aria-label="${T('Quantity')}">
    <select id="u" aria-label="${T('Unit')}"><option value="kg">kg</option><option value="g">${T('g (grams)')}</option></select></div>
    <p id="e"></p><button class="go" id="n">${T('Next')}</button>`, stageScreen);
  $('#u').value = S.unit;
  $('#n').onclick = () => {
    S.qty = $('#q').value; S.unit = $('#u').value;
    weightKg() > 0 ? ingredientScreen() : $('#e').textContent = T('Enter a number above 0.');
  };
}

function ingredientCard(name, key, note) {
  const picture = `<div class="img-slot" data-img="${IMAGES[name]||''}" data-alt="${name}">${T('{x} image', {x:T(name)})}</div>`;
  return `<label class="ing-card">${picture}<span><b>${T(name)}</b><br>
    <input type="checkbox" data-key="${key}" ${S.pick[key]?'checked':''} ${note?'disabled':''}> ${T(note||'Available')}</span></label>`;
}

function ingredientScreen() {
  current = ingredientScreen;
  const list = ingredientsFor(S.an, S.st), usesSheet = list.some(g => g.sheet);
  show(`<h2>${T('Step 4 of 5: What do you have?')}</h2>
    <button id="all">${T(usesSheet ? 'Tick spreadsheet items' : 'Tick all')}</button>
    <div class="ing-grid">${list.map(g => ingredientCard(g.n, g.n, g.max ? '' : 'Limit is 0 % for this stage')).join('')}
    ${ingredientCard('Others','other')}</div><p id="e"></p><button class="go" id="n">${T('Next')}</button>`, quantityScreen);
  $('#all').onclick = () => list.filter(g => g.max && (!usesSheet || g.sheet))
    .forEach(g => $(`[data-key="${g.n}"]`).checked = true);
  $('#n').onclick = () => {
    S.pick = {}; $$('[data-key]:checked').forEach(c => S.pick[c.dataset.key] = 1);
    Object.keys(S.pick).length ? priceScreen() : $('#e').textContent = T('Tick at least one item.');
  };
}

function priceScreen() {
  current = priceScreen;
  const o = S.other, labels = ['Protein %','Energy (TDN %, or kcal/kg for pig and poultry)','Fibre %','Fat %','Calcium %','Phosphorus %'];
  show(`<h2>${T('Step 5 of 5: Prices (₹ per kg)')}</h2><p>${T('Filled prices are examples. Enter your local price. MSP is for raw grain, not a shop price.')}</p>
    <div class="scroll"><table><tr><th>${T('Item')}<th>${T('Your price')}<th>${T('Usual low to high')}<th>${T('MSP')}</tr>
    ${ingredientsFor(S.an,S.st).filter(g => S.pick[g.n]).map(g => `<tr><td>${T(g.n)}<td>
      <input type="number" min="0" data-p="${g.n}" value="${S.price[g.n] ?? g.price}">
      <td>${g.price} ${T('to')} ${+(g.price*1.2).toFixed(1)}<td>${g.msp||T('none')}`).join('')}</table></div>
    ${S.pick.other ? `<h3>${T('Your other item')}</h3><div class="grid">
      <label>${T('Name')}<br><input id="on" value="${esc(o.n)}"></label><label>${T('Price ₹/kg')}<br><input type="number" id="op" value="${o.price}"></label>
      <label>${T('Most to use %')}<br><input type="number" id="om" value="${o.max}"></label>
      ${labels.map((t,k) => `<label>${T(t)}<br><input type="number" data-o="${k}" value="${o.v[k]}"></label>`).join('')}</div>` : ''}
    <p><label><input type="checkbox" id="m" ${S.margin?'checked':''}> ${T('Add 0.75 % protein safety margin')}</label></p>
    <p><label><input type="checkbox" id="b" ${S.better?'checked':''}> ${T('Spend up to 2 % more for extra protein')}</label></p>
    <button class="go" id="n">${T('Generate feed')}</button>`, ingredientScreen);
  $('#n').onclick = () => {
    $$('[data-p]').forEach(e => S.price[e.dataset.p] = Math.max(0, +e.value));
    if (S.pick.other) {
      o.n = $('#on').value || 'Other'; o.price = +$('#op').value; o.max = +$('#om').value;
      $$('[data-o]').forEach(e => o.v[e.dataset.o] = +e.value);
    }
    S.margin = $('#m').checked; S.better = $('#b').checked; resultScreen();
  };
}

/* ---------- 5. RESULTS AND DOWNLOADS ---------- */
// Round shares to 2 decimals so that they add to exactly 100.00
function exact100(x) {
  const raw = x.map(v => v*100), out = raw.map(Math.floor);
  let left = 10000 - out.reduce((a,b) => a+b, 0);
  raw.map((v,i) => [v-out[i], i]).sort((a,b) => b[0]-a[0]).forEach(([,i]) => { if (left>0 && raw[i]>.001) { out[i]++; left--; } });
  return out.map(v => v/100);
}
function save(blob, filename) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function resultScreen() {
  current = resultScreen;
  const W = weightKg(), all = ingredientsFor(S.an, S.st);
  const items = all.filter(g => S.pick[g.n] && g.max>0).map(g => ({...g, base:g.price, price:S.price[g.n] ?? g.price}));
  if (S.pick.other) {
    const o = S.other, [cp,en,cf,fat,ca,p] = o.v;
    items.push({n:o.n, price:o.price, base:o.price, min:0, max:o.max, v:[cp,cf,fat,ca,p,p,0,0,en,en,en,0,0]});
  }
  const N = nutrients(S.an, AN[S.an].st[S.st], S.margin ? .75 : 0);
  const x = solve(N, items, S.better), sum = x.reduce((a,b) => a+b, 0);
  if (Math.abs(sum-100) > .05) {
    show(`<div class="box bad">${T('These items cannot make exactly 100 % within safe limits ({x} %). Tick more, such as a grain or a bran.', {x:sum.toFixed(1)})}</div>`, ingredientScreen);
    return;
  }
  const share = exact100(x);
  const used = items.map((g,i) => ({...g, p:share[i], q:share[i]*W/100, cost:share[i]*W/100*g.price}))
    .filter(g => g.p>0).sort((a,b) => b.p-a.p);
  const total = used.reduce((a,g) => a+g.cost, 0), per = total/W;
  const base = used.reduce((a,g) => a+g.p*g.base/100, 0);
  const report = N.map(([name,j,lo,hi]) => {
    const got = items.reduce((a,g,i) => a + x[i]*g.v[j]/100, 0), low = got<lo*.999, high = got>hi*1.001;
    const cls = !low && !high ? 'ok' : got>=lo*.95 && got<=hi*1.05 ? 'mid' : 'bad';
    let status = T('Met');
    if (high) status = T('Too high: tick other items');
    if (low) {
      const best = all.filter(g => g.max>0 && !S.pick[g.n] && g.v[j]>lo).sort((a,b) => b.v[j]-a.v[j])[0];
      status = best ? T('Low: add {x}', {x:T(best.n)}) : T('Low: add a richer item');
    }
    const need = hi==Infinity ? T('at least {x}',{x:lo}) : lo ? T('{a} to {b}',{a:lo,b:hi}) : T('up to {x}',{x:hi});
    return {name:T(name), need, got:+got.toFixed(2), pct:got/(lo||hi)*100, cls, status};
  });
  const good = report.every(r => r.cls=='ok'), rs = v => '₹'+v.toFixed(2);
  const qty = q => q<1 ? (q*1000).toFixed(1)+' g' : q.toFixed(3)+' kg';
  const rows = used.map(g => [T(g.n), g.p.toFixed(2), qty(g.q), g.cost.toFixed(2)]);
  const head = ['Ingredient','Share %','Quantity','Cost Rs'].map(x => T(x));
  const table = (h, body) => `<div class="scroll"><table><tr>${h.map(t=>'<th>'+t).join('')}</tr>${body}</table></div>`;

  show(`<h2>${T(S.an)}: ${T(S.st)}</h2>
    <div class="box ${good?'ok':'bad'}">${T(good ? '✅ All targets are met.' : '⚠️ Not all targets are met. See the nutrient check.')}</div>
    ${table(head, rows.map(r => '<tr>'+r.map(v=>'<td>'+esc(v)).join('')).join('') + `<tr><th>${T('Total')}<th>100.00<th>${qty(W)}<th>${total.toFixed(2)}`)}
    <p><b>${rs(per)} ${T('per kg')}.</b> ${T('At example prices: {a} (minimum) to {b} (maximum). Processing and transport are extra.', {a:rs(base), b:rs(base*1.2)})}</p>
    <label>${T('Ready-made feed price ₹/kg')} <input type="number" id="mk" value="${esc(S.market)}"></label><p id="sv"></p>
    <h3>${T('Nutrient check')}</h3>${table(['Nutrient','Required','Achieved','Status'].map(x => T(x)),
      report.map(r => `<tr class="${r.cls}"><td>${r.name}<td>${r.need}<td>${r.got}<td>${r.cls=='ok' ? '✓' : esc(r.status)}`).join(''))}
    <h3>${T('Ingredient mix')}</h3><canvas id="c1"></canvas><h3>${T('Cost of each item (₹)')}</h3><canvas id="c2"></canvas>
    <h3>${T('Nutrients (% of target)')}</h3><canvas id="c3"></canvas><div id="cw"><h3>${T('Cost per kg (₹)')}</h3><canvas id="c4"></canvas></div>
    <p>${T('Check targets with a vet or fisheries officer and try a small batch first.')}</p>
    <div class="save-panel">
      <h3>${T('Save your feed recipe')}</h3>
      <div class="save-grid">
      <button class="save-card" data-f="mix"><span class="icon" aria-hidden="true">🥣</span>
        <span><b>${T('Mixing sheet')}</b><small>${T('Tick list of weights to use while mixing (PDF)')}</small></span></button>
      <button class="save-card" data-f="pdf"><span class="icon" aria-hidden="true">📄</span>
        <span><b>${T('Full report')}</b><small>${T('Mix, cost and nutrient check (PDF)')}</small></span></button>
      <button class="save-card" data-f="xls"><span class="icon" aria-hidden="true">📊</span>
        <span><b>${T('Excel report')}</b><small>${T('Open and edit the figures in Excel')}</small></span></button>
      </div>
    </div>`, priceScreen);
  // Bottom bar: "change prices" on the left, "start again" on the right
  $('#back').textContent = T('← Change prices');
  $('.nav').insertAdjacentHTML('beforeend', '<button class="go" id="new">' + T('🔄 Make another feed') + '</button>');
  $('#new').onclick = showHome;

  // Charts
  const colours = used.map((_,i) => `hsl(${i*47+40} 60% 50%)`), labels = used.map(g => T(g.n));
  const chart = (id,type,l,data,bg,extra={}) => window.Chart && new Chart($(id), {type,
    data:{labels:l, datasets:[{data, backgroundColor:bg}]}, options:{plugins:{legend:{display:type=='pie'}}, ...extra}});
  chart('#c1','pie',labels,used.map(g=>g.p),colours);
  chart('#c2','bar',labels,used.map(g=>g.cost),colours);
  chart('#c3','bar',report.map(r=>r.name),report.map(r=>r.pct),
    report.map(r => ({ok:'#2e8b57',mid:'#e9b33a',bad:'#d9453a'})[r.cls]), {indexAxis:'y'});
  let compare;
  const savings = () => {
    S.market = $('#mk').value; const m = +S.market;
    $('#cw').hidden = !m; compare && compare.destroy();
    if (!m) { $('#sv').textContent = T('Enter it to compare savings.'); return; }
    $('#sv').textContent = m>=per ? T('You save {a} per kg ({b} on this batch), before processing costs.', {a:rs(m-per), b:rs((m-per)*W)})
      : T('This mix costs {x} more per kg.', {x:rs(per-m)});
    compare = chart('#c4','bar',[T('This mix'),T('Ready-made')],[per,m],['#2e8b57','#e9b33a']);
  };
  $('#mk').oninput = savings; savings();

  // Downloads (page layouts are in section 6)
  const data = {an:T(S.an), st:T(S.st), W, good, used:used.map(g => ({...g, n:T(g.n)})), report, total, per, base};
  $$('[data-f]').forEach(b => b.onclick = () => downloadReport(b.dataset.f, data)
    .catch(() => alert(T('The file could not be made. Check your internet connection and reload the page.'))));
}

/* ---------- 6. LAYOUT OF THE DOWNLOADED FILES ----------
   d = { an, st, W (kg), good, used:[{n,p,q,cost,price}], report:[{name,need,got,status,cls}], total, per, base }
   ------------------------------------------------------- */
const GREEN = [31,107,66], PALE = [236,244,237];
const TINT = { ok:[207,232,214], mid:[251,231,181], bad:[246,201,196] };
const weight = q => q < 1 ? (q*1000).toFixed(1)+' g' : q.toFixed(2)+' kg';
const clean = t => String(t).replace(/–/g,'-');            // PDF font has no long dash
const today = () => new Date().toLocaleDateString(lang=='hi' ? 'hi-IN' : 'en-IN', {day:'2-digit', month:'short', year:'numeric'});
const verdict = d => T(d.good ? 'All nutrient targets are met' : 'WARNING: some nutrient targets are not met');

/* ---------- shared PDF parts ---------- */
function pdfStart(d, title) {
  const pdf = new jspdf.jsPDF();                            // A4 portrait, millimetres
  pdf.setFillColor(...GREEN); pdf.rect(0,0,210,30,'F');
  pdf.setTextColor(255); pdf.setFont('helvetica','bold'); pdf.setFontSize(20); pdf.text(title, 14, 13);
  pdf.setFontSize(12); pdf.setFont('helvetica','normal');
  pdf.text(clean(`${d.an}  |  ${d.st}`), 14, 22); pdf.text(today(), 196, 22, {align:'right'});
  pdf.setTextColor(30);
  return pdf;
}
function pdfBoxes(pdf, boxes) {                              // row of summary boxes
  const w = (182 - 4*(boxes.length-1)) / boxes.length;
  boxes.forEach(([label,value], i) => {
    const x = 14 + i*(w+4);
    pdf.setFillColor(...PALE); pdf.roundedRect(x,36,w,20,2,2,'F');
    pdf.setFont('helvetica','normal'); pdf.setFontSize(10); pdf.text(label, x+4, 43);
    pdf.setFont('helvetica','bold'); pdf.setFontSize(15); pdf.text(value, x+4, 51);
  });
}
function pdfBanner(pdf, d, y) {
  pdf.setFillColor(...(d.good ? TINT.ok : TINT.bad)); pdf.roundedRect(14,y,182,10,2,2,'F');
  pdf.setFont('helvetica','bold'); pdf.setFontSize(11); pdf.text(verdict(d), 105, y+6.5, {align:'center'});
}
function pdfHeading(pdf, text, y) {
  if (y > 255) { pdf.addPage(); y = 20; }
  pdf.setFont('helvetica','bold'); pdf.setFontSize(13); pdf.setTextColor(...GREEN);
  pdf.text(text, 14, y); pdf.setTextColor(30);
  return y + 3;
}
const tableStyle = { theme:'grid', margin:{left:14,right:14}, rowPageBreak:'avoid',
  headStyles:{fillColor:GREEN}, footStyles:{fillColor:PALE, textColor:30},
  styles:{fontSize:10, cellPadding:1.7} };
function pdfFooter(pdf) {
  const n = pdf.getNumberOfPages();
  for (let i=1; i<=n; i++) {
    pdf.setPage(i); pdf.setFont('helvetica','normal'); pdf.setFontSize(9); pdf.setTextColor(110);
    pdf.text(T('Check with a vet or fisheries officer and try a small batch first.'), 14, 289);
    pdf.text(`${T('Page')} ${i} / ${n}`, 196, 289, {align:'right'});
  }
}

/* ---------- 1. Full report ---------- */
function fullReport(d) {
  const pdf = pdfStart(d, T('Feed Formulation Report'));
  pdfBoxes(pdf, [[T('Feed to make'), weight(d.W)], [T('Cost per kg (Rs)'), 'Rs '+d.per.toFixed(2)], [T('Total cost'), 'Rs '+d.total.toFixed(2)]]);
  pdfBanner(pdf, d, 60);
  pdf.autoTable({...tableStyle, startY: pdfHeading(pdf,T('What to use'),80),
    head:[['Ingredient','Share %','Weight','Rs per kg','Cost (Rs)'].map(x => T(x))],
    body:d.used.map(g => [clean(g.n), g.p.toFixed(2), weight(g.q), g.price.toFixed(2), g.cost.toFixed(2)]),
    foot:[[T('Total'),'100.00',weight(d.W),'',d.total.toFixed(2)]], showFoot:'lastPage',
    didParseCell: c => { if (c.column.index>0) c.cell.styles.halign = 'right'; }});
  pdf.autoTable({...tableStyle, startY: pdfHeading(pdf,T('Nutrient check'),pdf.lastAutoTable.finalY+10),
    head:[['Nutrient','Required','In this feed','Result'].map(x => T(x))],
    body:d.report.map(r => [r.name, r.need, String(r.got), clean(r.status)]),
    didParseCell: c => { if (c.section=='body' && c.column.index==3) c.cell.styles.fillColor = TINT[d.report[c.row.index].cls]; }});
  let y = pdf.lastAutoTable.finalY + 8;
  if (y > 278) { pdf.addPage(); y = 20; }
  pdf.setFontSize(10);
  pdf.text(T('At example prices: Rs {a} to Rs {b} per kg. Processing and transport are extra.', {a:d.base.toFixed(2), b:(d.base*1.2).toFixed(2)}), 14, y);
  pdfFooter(pdf); return pdf;
}

/* ---------- 2. Mixing sheet (large print, tick boxes) ---------- */
const STEPS = ['Grind large pieces finely.', 'Weigh each item and tick its box.',
  'Mix the small items (salt, minerals, additives) with a little bran first.',
  'Add this premix to the rest and mix until the colour is even.',
  'For pellets: add clean water little by little, then press.', 'Dry well. Store in a dry, closed place.'];
function mixingSheet(d) {
  const pdf = pdfStart(d, T('Mixing Sheet'));
  pdfBoxes(pdf, [[T('Feed to make'), weight(d.W)], [T('Items to weigh'), String(d.used.length)]]);
  pdfBanner(pdf, d, 60);
  pdf.autoTable({...tableStyle, startY:76, styles:{fontSize:12.5, cellPadding:2.5},
    head:[['No.','Ingredient','Weigh','Done'].map(x => T(x))],
    body:d.used.map((g,i) => [i+1, clean(g.n), weight(g.q), '']),
    foot:[['',T('Total'),weight(d.W),'']], showFoot:'lastPage',
    columnStyles:{0:{cellWidth:16}, 2:{cellWidth:45, halign:'right', fontStyle:'bold'}, 3:{cellWidth:22}},
    didDrawCell: c => { if (c.section=='body' && c.column.index==3) pdf.rect(c.cell.x+8, c.cell.y+(c.cell.height-6)/2, 6, 6); }});
  let y = pdfHeading(pdf, T('How to mix'), pdf.lastAutoTable.finalY+10) + 4;
  pdf.setFont('helvetica','normal'); pdf.setFontSize(11);
  STEPS.map(x => T(x)).forEach((s,i) => { if (y>270) { pdf.addPage(); y=20; } pdf.text(`${i+1}.  ${s}`, 16, y); y += 7; });
  if (y>272) { pdf.addPage(); y=20; }
  pdf.text(T('Mixed by') + ': ______________________      ' + T('Date') + ': ______________', 14, y+8);
  pdfFooter(pdf); return pdf;
}

/* ---------- 3. Excel report: Recipe, Nutrient check, Mixing sheet ---------- */
const argb = c => 'FF' + c.map(v => v.toString(16).padStart(2,'0')).join('').toUpperCase();
const fill = c => ({type:'pattern', pattern:'solid', fgColor:{argb:argb(c)}});
const EDGE = {style:'thin', color:{argb:'FFB7C7B9'}};
function newSheet(wb, name, d, widths) {
  const ws = wb.addWorksheet(T(name), {views:[{showGridLines:false}],
    pageSetup:{paperSize:9, orientation:'portrait', fitToPage:true, fitToWidth:1, fitToHeight:0}});
  widths.forEach((w,i) => ws.getColumn(i+1).width = w);
  const last = String.fromCharCode(64+widths.length);
  [[T(name), 18], [`${d.an}  |  ${d.st}  |  ${today()}`, 12]].forEach(([text,size], i) => {
    ws.mergeCells(`A${i+1}:${last}${i+1}`);
    const c = ws.getCell(`A${i+1}`);
    c.value = text; c.font = {size, bold:true, color:{argb:'FFFFFFFF'}}; c.fill = fill(GREEN);
    c.alignment = {vertical:'middle', indent:1}; ws.getRow(i+1).height = size*2;
  });
  return ws;
}
function addRow(ws, n, values, opt={}) {
  values.forEach((v,i) => {
    const c = ws.getRow(n).getCell(i+1);
    c.value = v; c.border = {top:EDGE, left:EDGE, bottom:EDGE, right:EDGE};
    c.font = {size:12, bold:!!opt.bold, color:{argb: opt.head ? 'FFFFFFFF' : 'FF17261C'}};
    c.alignment = {vertical:'middle', wrapText:true, horizontal: !opt.head && (typeof v=='number' || v?.formula || /( kg| g)$/.test(v)) && i ? 'right' : v=='☐' ? 'center' : 'left'};
    if (opt.head) c.fill = fill(GREEN); else if (opt.tint) c.fill = fill(opt.tint);
  });
  ws.getRow(n).height = opt.height || 20;
}
function excelReport(d) {
  const wb = new ExcelJS.Workbook();

  // Sheet 1: yellow cells (batch size and prices) can be edited; weights and costs recalculate
  const a = newSheet(wb, 'Feed Recipe', d, [30,13,16,15,16]);
  const first = 8, end = first + d.used.length - 1, tot = end + 1;
  addRow(a, 4, [T('Feed to make (kg)'), d.W], {bold:true}); a.getCell('B4').fill = fill([255,242,168]);
  addRow(a, 5, [T('Cost per kg (Rs)'), {formula:`E${tot}/B4`, result:d.per}], {bold:true, tint:PALE}); a.getCell('B5').numFmt = '0.00';
  a.mergeCells('C4:E5'); const v = a.getCell('C4'); v.value = verdict(d); v.fill = fill(d.good?TINT.ok:TINT.bad);
  v.font = {bold:true, size:12}; v.alignment = {horizontal:'center', vertical:'middle', wrapText:true};
  addRow(a, 7, ['Ingredient','Share %','Weight (kg)','Price (Rs/kg)','Cost (Rs)'].map(x => T(x)), {head:true});
  d.used.forEach((g,i) => {
    const n = first+i;
    addRow(a, n, [g.n, g.p, {formula:`B${n}/100*$B$4`, result:g.q}, g.price, {formula:`C${n}*D${n}`, result:g.cost}], {tint: i%2 ? PALE : null});
    a.getCell(`D${n}`).fill = fill([255,242,168]);
    ['0.00','0.000','0.00','0.00'].forEach((f,k) => a.getRow(n).getCell(k+2).numFmt = f);
  });
  const sum = (col,result) => ({formula:`SUM(${col}${first}:${col}${end})`, result});
  addRow(a, tot, [T('TOTAL'), sum('B',100), sum('C',d.W), '', sum('E',d.total)], {bold:true, tint:TINT.ok});
  ['B','E'].forEach(c => a.getCell(c+tot).numFmt = '0.00'); a.getCell('C'+tot).numFmt = '0.000';
  a.getCell(`A${tot+2}`).value = T('Yellow cells can be edited. New prices change the cost, not the mix: use the website to find a new mix.');

  // Sheet 2: nutrient check with coloured results
  const b = newSheet(wb, 'Nutrient Check', d, [24,20,16,34]);
  addRow(b, 4, ['Nutrient','Required','In this feed','Result'].map(x => T(x)), {head:true});
  d.report.forEach((r,i) => { addRow(b, 5+i, [r.name, r.need, r.got, r.status]); b.getCell(`D${5+i}`).fill = fill(TINT[r.cls]); });

  // Sheet 3: printable mixing sheet
  const m = newSheet(wb, 'Mixing Sheet', d, [8,36,18,12]);
  addRow(m, 4, ['No.','Ingredient','Weigh','Done'].map(x => T(x)), {head:true});
  d.used.forEach((g,i) => addRow(m, 5+i, [i+1, g.n, weight(g.q), '☐'], {height:26}));
  let n = 6 + d.used.length;
  addRow(m, n, [T('How to mix'),'','',''], {head:true}); m.mergeCells(`A${n}:D${n}`);
  STEPS.map(x => T(x)).forEach((s,i) => { n++; addRow(m, n, [i+1, s, '', ''], {height:32}); m.mergeCells(`B${n}:D${n}`); m.getCell(`B${n}`).alignment = {wrapText:true, vertical:'middle'}; });
  return wb;
}

/* ---------- entry point ---------- */
async function downloadReport(kind, d) {
  if (kind=='xls') {
    const data = await excelReport(d).xlsx.writeBuffer();
    save(new Blob([data]), 'feed-report.xlsx');
  } else {
    // jsPDF cannot draw Hindi and some other letters, so those languages are made as a picture
    const words = JSON.stringify([d, T('Feed Formulation Report'), T('Mixing Sheet'), T('Ingredient')]);
    const pdf = /[^\x00-\xFF–₹✅⚠️]/.test(words) ? await picturePdf(kind, d) : kind=='mix' ? mixingSheet(d) : fullReport(d);
    save(pdf.output('blob'), kind=='mix' ? 'mixing-sheet.pdf' : 'feed-report.pdf');
  }
}

// PDF for any script: the browser draws the page, then it is placed on one A4 sheet
async function picturePdf(kind, d) {
  const table = (head, rows) => `<table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:15px">
    <tr>${head.map(h => `<th style="background:#1f6b42;color:#fff;border:1px solid #b7c7b9;padding:6px;text-align:left">${T(h)}</th>`).join('')}</tr>
    ${rows.map(r => `<tr>${r.map(v => `<td style="border:1px solid #b7c7b9;padding:6px">${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
  const mix = kind=='mix', page = document.createElement('div');
  page.style.cssText = 'position:absolute;left:-9999px;top:0;width:794px;padding:28px;background:#fff;color:#17261c';
  page.innerHTML = `<h1 style="margin:0">${T(mix ? 'Mixing Sheet' : 'Feed Formulation Report')}</h1>
    <p>${esc(d.an)} | ${esc(d.st)} | ${today()}</p><p><b>${T('Feed to make')}: ${weight(d.W)}. ${verdict(d)}</b></p>` + (mix
    ? table(['No.','Ingredient','Weigh','Done'], d.used.map((g,i) => [i+1, g.n, weight(g.q), '☐']))
      + `<h3>${T('How to mix')}</h3><ol>${STEPS.map(x => `<li>${T(x)}</li>`).join('')}</ol>`
    : table(['Ingredient','Share %','Weight','Cost (Rs)'], d.used.map(g => [g.n, g.p.toFixed(2), weight(g.q), g.cost.toFixed(2)]))
      + `<p><b>${T('Total cost')}: Rs ${d.total.toFixed(2)} | ${T('Cost per kg (Rs)')}: ${d.per.toFixed(2)}</b></p>`
      + table(['Nutrient','Required','In this feed','Result'], d.report.map(r => [r.name, r.need, r.got, r.status])))
    + `<p>${T('Check with a vet or fisheries officer and try a small batch first.')}</p>`;
  document.body.appendChild(page);
  try {
    const canvas = await html2canvas(page, {scale:2}), pdf = new jspdf.jsPDF();
    const k = Math.min(210/canvas.width, 297/canvas.height);
    pdf.addImage(canvas.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, canvas.width*k, canvas.height*k);
    return pdf;
  } finally { page.remove(); }
}