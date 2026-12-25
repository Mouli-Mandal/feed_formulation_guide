/* Picture-first screens. Loads after script.js and changes only the look. */
Object.assign(TRANSLATIONS.hi, {'Low':'कम','Medium':'मध्यम','High':'ज़्यादा','Listen':'सुनें','Make it step by step':'एक-एक करके बनाएँ',
  'Next':'आगे','Back':'पीछे','Done! Your feed is ready.':'हो गया! आपका आहार तैयार है।','Weigh':'तौलें','Govt. grain price (MSP)':'सरकारी अनाज भाव (MSP)'});
S.qty = 1;                                   // start with 1 kg
const pic = n => IMAGES[n] ? `<img src="${IMAGES[n]}" alt="" onerror="this.remove()">` : '<span class="emoji">🌾</span>';
function speak(text) {
  if (!window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang=='hi' ? 'hi-IN' : 'en-IN'; u.rate = .85; speechSynthesis.speak(u);
}
const ear = text => `<button type="button" class="ear" data-say="${esc(text)}" aria-label="${T('Listen')}">🔊</button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]');
  if (b) { e.preventDefault(); e.stopPropagation(); speak(b.dataset.say); }
});

/* Tap a picture to choose it (the tick box is hidden) */
ingredientCard = (name, key, note) => `<label class="ing-card ${note?'off':''}">
  <input type="checkbox" data-key="${key}" ${S.pick[key]?'checked':''} ${note?'disabled':''}>
  ${pic(name)}<b>${T(name)}</b>${note?`<small>🚫 ${T('Not for this age')}</small>`:''}${ear(T(name))}</label>`;

/* Stage buttons with a picture */
const oldStage = stageScreen;
stageScreen = function () {
  oldStage();
  $$('.stage-card').forEach(b => {
    const k = b.dataset.k;
    b.insertAdjacentHTML('afterbegin', k.startsWith('Duck') ? '<span class="emoji">🦆</span>'
      : `<img src="${ANIMAL_IMAGES[S.an]}" alt="">`);
  });
};

/* Price cards: type, use − and +, or tap Low / Medium / High */
const LEVELS = [['Low',1,'🟢'], ['Medium',1.1,'🟡'], ['High',1.2,'🔴']];
const oldPrice = priceScreen;
priceScreen = function () {
  oldPrice();
  const list = ingredientsFor(S.an,S.st).filter(g => S.pick[g.n]);
  $('#app .scroll').outerHTML = `<div class="price-grid">${list.map(g => `<div class="price-card">
    ${pic(g.n)}<b>${T(g.n)}</b>
    <div class="step"><button type="button" data-d="-1">−</button><span>₹</span>
      <input type="number" min="0" step="any" inputmode="decimal" data-p="${g.n}" value="${S.price[g.n] ?? g.price}" aria-label="${T(g.n)}">
      <button type="button" data-d="1">+</button></div>
    <div class="levels">${LEVELS.map(([t,k,i]) => `<button type="button" data-v="${+(g.price*k).toFixed(1)}">${i} ${T(t)}</button>`).join('')}</div>
    ${g.msp ? `<small>${T('Govt. grain price (MSP)')}: ₹${g.msp}</small>` : ''}</div>`).join('')}</div>`;
  $$('.price-card').forEach(card => {
    const box = card.querySelector('input');
    const mark = () => card.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', +b.dataset.v == +box.value));
    card.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { box.value = Math.max(0, +(+box.value + +b.dataset.d).toFixed(1)); mark(); });
    card.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { box.value = b.dataset.v; mark(); });
    box.oninput = mark; mark();
  });
};

/* Result: big picture weights and a one-step-at-a-time guide */
const oldResult = resultScreen;
resultScreen = function () {
  oldResult();
  const table = $('#app .scroll table');
  if (!table) return;
  const items = [...table.rows].slice(1,-1).map(r => {
    const [name,,qty] = [...r.cells].map(c => c.textContent);
    return {name, qty, key:Object.keys(IMAGES).find(k => T(k)==name)};
  });
  const steps = [...items.map(g => ({img:pic(g.key), big:g.qty, text:`${T('Weigh')}: ${g.name}`})),
    ...STEPS.filter((_,i) => i!=1).map((s,i) => ({img:`<span class="emoji">${['⚙️','🥣','🔄','💧','☀️'][i]}</span>`, big:'', text:T(s)})),
    {img:'<span class="emoji">🎉</span>', big:'', text:T('Done! Your feed is ready.')}];
  table.closest('.scroll').insertAdjacentHTML('beforebegin', `<div class="tiles">${items.map(g =>
    `<div class="tile">${pic(g.key)}<strong>${g.qty}</strong><span>${g.name}</span>${ear(g.name+', '+g.qty)}</div>`).join('')}</div>
    <h3>👩‍🌾 ${T('Make it step by step')}</h3><div id="guide"></div>`);
  let i = 0;
  const draw = () => {
    const s = steps[i];
    $('#guide').innerHTML = `<progress max="${steps.length}" value="${i+1}"></progress><div class="move">${s.img}</div>
      <strong>${s.big}</strong><p>${s.text}</p>${ear(s.text+' '+s.big)}
      <div class="nav"><button type="button" id="prev" ${i?'':'disabled'}>← ${T('Back')}</button>
      <button type="button" class="go" id="next" ${i<steps.length-1?'':'disabled'}>${T('Next')} →</button></div>`;
    $('#prev').onclick = () => { i--; draw(); }; $('#next').onclick = () => { i++; draw(); };
  };
  draw();
};
translatePage();

/* Each age: picture grows with age, with a number */
const stagePlain = stageScreen;
stageScreen = function () {
  stagePlain();
  const cards = $$('.stage-card');
  cards.forEach((b,i) => { b.style.setProperty("--s", .5+.5*i/Math.max(1,cards.length-1)); b.insertAdjacentHTML("afterbegin", `<span class="age">${i+1}</span>`); });
};
