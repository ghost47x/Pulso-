// Company onboarding: introduce your company, confirm its lines and machines, connect.
{
const $ = (s) => document.querySelector(s);
const USER = Auth.current();
const params = new URLSearchParams(location.search);
const editing = params.has('edit') && Company.get(USER.companyId) && !Company.get(USER.companyId).demo ? Company.get(USER.companyId) : null;
let step = editing ? 2 : 1, mode = 'new', err = null;
let co = editing
  ? { name: editing.name, industry: editing.industry, city: editing.city, lines: structuredClone(editing.lines), machines: structuredClone(editing.machines) }
  : { name: '', industry: 'electronics', city: '', lines: [], machines: [] };
let code = '', addType = {};

function useTemplate() { const tpl = Company.fromTemplate(co.industry, t); co.lines = tpl.lines; co.machines = tpl.machines; co.tpl = co.industry; }

function readStep1() {
  if (mode === 'join') { code = $('#code').value; return; }
  co.name = $('#co-name').value; co.city = $('#co-city').value;
  const ind = $('#co-ind').value;
  if (ind !== co.industry || !co.machines.length) { co.industry = ind; useTemplate(); }
}
function readLines() { for (const el of document.querySelectorAll('[data-lname]')) { const l = co.lines.find((x) => x.id === el.dataset.lname); if (l) l.name = el.value; } }

function render() {
  setLang(LANG);
  const names = [t('su1'), t('su2'), t('su3')];
  $('#steps').innerHTML = names.map((n, i) => `<li class="${i + 1 === step ? 'on' : i + 1 < step ? 'done' : ''}"><span>${i + 1 < step ? icon('check', 14) : i + 1}</span>${esc(n)}</li>`).join('');
  const errHTML = err ? `<div class="err" role="alert">${esc(t(err))}</div>` : '';
  let h = '';
  if (step === 1) {
    h = `<h1>${esc(t('su1Title'))}</h1><p class="muted">${esc(t('su1Sub', { n: USER.name.split(/\s+/)[0] }))}</p>${errHTML}
      <div class="tabs" role="tablist"><button role="tab" data-mode="new" aria-selected="${mode === 'new'}">${icon('building-2', 16)}${esc(t('suNew'))}</button><button role="tab" data-mode="join" aria-selected="${mode === 'join'}">${icon('key-round', 16)}${esc(t('suJoin'))}</button></div>` +
      (mode === 'new' ? `<div class="fld"><label for="co-name">${esc(t('fCoName'))}</label><input id="co-name" value="${esc(co.name)}" placeholder="${esc(t('coNamePh'))}" autocomplete="organization"></div>
      <div class="grid2 tight"><div class="fld"><label for="co-ind">${esc(t('fIndustry'))}</label><select id="co-ind">${INDUSTRIES.map((k) => `<option value="${k}"${co.industry === k ? ' selected' : ''}>${esc(t('ind_' + k))}</option>`).join('')}</select></div>
      <div class="fld"><label for="co-city">${esc(t('fCity'))}</label><input id="co-city" value="${esc(co.city)}" placeholder="${esc(t('cityPh'))}"></div></div>
      <p class="muted small">${esc(t('su1Hint'))}</p>`
      : `<div class="fld"><label for="code">${esc(t('fInvite'))}</label><input id="code" value="${esc(code)}" placeholder="ABCD-1234" autocapitalize="characters" spellcheck="false"><small>${esc(t('inviteHint'))}</small></div>`);
  } else if (step === 2) {
    h = `<h1>${esc(t(editing ? 'su2EditTitle' : 'su2Title'))}</h1><p class="muted">${esc(editing ? t('su2EditSub') : t('su2Sub', { ind: t('ind_' + co.industry) }))}</p>${errHTML}<div class="lines">` +
      co.lines.map((l) => {
        const ms = co.machines.filter((m) => m.line === l.id);
        return `<div class="lineed"><div class="lh"><span class="lid">${l.id}</span><input data-lname="${l.id}" value="${esc(l.name)}" aria-label="${esc(t('lineNameLbl'))}">${co.lines.length > 1 ? `<button class="iconbtn" data-dline="${l.id}" title="${esc(t('removeLine'))}" aria-label="${esc(t('removeLine'))}">${icon('trash-2', 16)}</button>` : ''}</div>
        <ul class="mchips">${ms.map((m) => `<li><img src="${PHOTOS[m.type].src}" alt=""><span><b>${esc(m.id)}</b><small>${esc(t('type_' + m.type))}</small></span><button class="iconbtn" data-dm="${m.id}" aria-label="${esc(t('removeM', { id: m.id }))}">${icon('x', 15)}</button></li>`).join('') || `<li class="emptyl">${esc(t('noMachinesLine'))}</li>`}</ul>
        <div class="addm"><select data-atype="${l.id}" aria-label="${esc(t('machineType'))}">${TYPES.map((ty) => `<option value="${ty}"${(addType[l.id] || 'cnc') === ty ? ' selected' : ''}>${esc(t('type_' + ty))}</option>`).join('')}</select><button class="btn ghost sm" data-add="${l.id}">${icon('plus', 15)}${esc(t('addMachine'))}</button></div></div>`;
      }).join('') + `</div><div class="row"><button class="btn ghost sm" id="addline" ${co.lines.length >= MAX_LINES ? 'disabled' : ''}>${icon('plus', 15)}${esc(t('addLine'))}</button><span class="sp"></span><span class="muted small">${esc(t('countM', { n: co.machines.length, max: MAX_MACHINES }))}</span></div>`;
  } else {
    h = `<h1>${esc(t('su3Title'))}</h1><p class="muted">${esc(t('su3Sub'))}</p>${errHTML}
      <div class="srcs"><label class="src on"><input type="radio" name="src" checked>${icon('activity', 20)}<span><b>${esc(t('srcSimT'))}</b><small>${esc(t('srcSimD'))}</small></span></label>
      <label class="src off"><input type="radio" name="src" disabled>${icon('radio-tower', 20)}<span><b>${esc(t('srcGwT'))} <i class="soon">${esc(t('soon'))}</i></b><small>${esc(t('srcGwD'))}</small></span></label></div>
      <div class="sumbox"><b>${esc(co.name)}</b><span>${esc([t('ind_' + co.industry), co.city].filter(Boolean).join(' · '))}</span><span>${esc(t('sumLM', { l: co.lines.length, m: co.machines.length }))}</span></div>`;
  }
  const last = step === 3 || (step === 1 && mode === 'join') || (step === 2 && editing);
  h += `<div class="setupnav">${step > 1 && !(editing && step === 2) ? `<button class="btn ghost" id="back">${esc(t('tourBack'))}</button>` : editing ? `<a class="btn ghost" href="dashboard.html#company">${esc(t('cancelEdit'))}</a>` : `<a class="btn ghost" href="#" id="logout">${esc(t('logout'))}</a>`}<span class="sp"></span>
    <button class="btn big" id="next">${esc(last ? t(mode === 'join' && step === 1 ? 'joinBtn' : editing ? 'save' : 'finishSetup') : t('tourNext'))}</button></div>`;
  $('#setup').innerHTML = h;
}

function finish() {
  if (editing) {
    Object.assign(editing, { lines: co.lines.filter((l) => co.machines.some((m) => m.line === l.id)), machines: co.machines });
    Company.save(editing);
    location.href = 'dashboard.html#company';
    return;
  }
  const r = Company.create({ ...co, lines: co.lines.filter((l) => co.machines.some((m) => m.line === l.id)) });
  if (r.error) { err = r.error; return render(); }
  USER.companyId = r.company.id;
  if (!['manager', 'supervisor'].includes(USER.role)) USER.role = 'manager'; // whoever sets up the company manages it
  Auth.save(USER);
  location.href = 'dashboard.html';
}

document.addEventListener('click', (e) => {
  const tg = e.target;
  if (step === 1 && $('#co-name, #code')) readStep1();
  if (step === 2) readLines();
  const md = tg.closest('[data-mode]'); if (md) { mode = md.dataset.mode; err = null; return render(); }
  const dm = tg.closest('[data-dm]'); if (dm) { co.machines = co.machines.filter((m) => m.id !== dm.dataset.dm); return render(); }
  const dl = tg.closest('[data-dline]'); if (dl) { co.lines = co.lines.filter((l) => l.id !== dl.dataset.dline); co.machines = co.machines.filter((m) => m.line !== dl.dataset.dline); return render(); }
  const ad = tg.closest('[data-add]');
  if (ad) {
    if (co.machines.length >= MAX_MACHINES) { err = 'errTooMany'; return render(); }
    const type = $(`[data-atype="${ad.dataset.add}"]`).value; addType[ad.dataset.add] = type;
    co.machines.push({ id: Company.nextId(co.machines, type), type, line: ad.dataset.add }); err = null;
    return render();
  }
  if (tg.closest('#addline')) { const id = LINE_IDS.find((x) => !co.lines.some((l) => l.id === x)); if (id) co.lines.push({ id, name: t('lineN', { l: id }) }); return render(); }
  if (tg.closest('#logout')) { e.preventDefault(); Auth.logout(); location.href = 'index.html'; return; }
  if (tg.closest('#back')) { step--; err = null; return render(); }
  if (tg.closest('#next')) {
    err = null;
    if (step === 1 && mode === 'join') {
      const c = Company.byInvite(code);
      if (!c) { err = 'errInvite'; return render(); }
      USER.companyId = c.id; Auth.save(USER); location.href = 'dashboard.html'; return;
    }
    if (step === 1 && co.name.trim().length < 2) { err = 'errCoName'; return render(); }
    if (step === 2 && !co.machines.length) { err = 'errNoMachines'; return render(); }
    if (step === 3 || (step === 2 && editing)) return finish();
    step++; render();
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('#co-name, #co-city, #code')) { e.preventDefault(); $('#next').click(); } });
$('#langbtn').addEventListener('click', () => { if (step === 1 && $('#co-name, #code')) readStep1(); if (step === 2) readLines(); setLang(LANG === 'en' ? 'zh' : 'en'); USER.prefs.lang = LANG; Auth.save(USER); render(); Theme.listeners.forEach((f) => f()); });
if (USER) { if (USER.prefs && USER.prefs.lang && USER.prefs.lang !== LANG) setLang(USER.prefs.lang); Theme.bind(t); render(); }
}
