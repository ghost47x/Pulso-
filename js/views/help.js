// Help, glossary, account settings and the welcome tour.
function showInfo(btn) {
  const pop = $('#pop'), term = btn.dataset.term;
  if (!pop.hidden && pop._term === term && pop._btn === btn) { pop.hidden = true; return; }
  pop._term = term; pop._btn = btn;
  pop.innerHTML = `<b>${esc(t('g_' + term))}</b><p>${esc(t('gd_' + term))}</p><a href="#help">${esc(t('glossary'))} →</a>`;
  const host = btn.closest('dialog') || document.body;
  if (pop.parentNode !== host) host.appendChild(pop);
  pop.hidden = false;
  const r = btn.getBoundingClientRect(), hr = host === document.body ? { left: 0, top: 0 } : host.getBoundingClientRect();
  const w = pop.offsetWidth, scroll = host === document.body ? window.scrollY : host.scrollTop;
  pop.style.left = Math.max(8, Math.min(r.left - hr.left - w / 2 + 10, (host === document.body ? window.innerWidth : host.clientWidth) - w - 8)) + 'px';
  pop.style.top = (r.bottom - hr.top + scroll + 8) + 'px';
}

function buildHelp() {
  $('#legend2').innerHTML = STATUSES.map((st) => `<div class="lg">${statusPill(st)}<span>${esc(t('stx_' + st))}</span></div>`).join('');
  $('#howlist').innerHTML = [1, 2, 3, 4, 5].map((i) => `<details class="card faq"${i === 1 ? ' open' : ''}><summary>${esc(t('how' + i + 'q'))}</summary><p>${esc(t('how' + i + 'a'))}</p></details>`).join('');
  $('#gloss').innerHTML = TERMS.map((k) => `<div class="card gl" id="g-${k}"><b>${esc(t('g_' + k))}</b><p>${esc(t('gd_' + k))}</p></div>`).join('');
  $('#tourbtn').textContent = t('tourAgain');
}

function buildSettings() {
  const d = new Date(USER.created);
  $('#s-avatar').textContent = initials(USER.name);
  $('#s-name').value = USER.name;
  $('#s-email').value = USER.email;
  $('#s-role').innerHTML = ROLES.map((r) => `<option value="${r}"${r === USER.role ? ' selected' : ''}>${esc(t('role_' + r))}</option>`).join('');
  $('#s-since').textContent = t('memberSince', { d: d.toLocaleDateString(LANG === 'zh' ? 'zh-TW' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }) });
  $('#s-lang').innerHTML = `<option value="en"${LANG === 'en' ? ' selected' : ''}>English</option><option value="zh"${LANG === 'zh' ? ' selected' : ''}>繁體中文</option>`;
  $('#s-ts').innerHTML = TS.map((k) => `<button type="button" class="tsopt ts-${k}" data-ts="${k}" aria-pressed="${(USER.prefs.text || 'm') === k}">Aa<small>${esc(t('ts_' + k))}</small></button>`).join('');
  $('#s-theme').innerHTML = ['dark', 'light'].map((k) => `<option value="${k}"${Theme.get() === k ? ' selected' : ''}>${esc(t('theme_' + k))}</option>`).join('');
  $('#s-line').innerHTML = `<option value="">${esc(t('allLines'))}</option>` + LINES.map((l) => `<option value="${l}"${USER.line === l ? ' selected' : ''}>${esc(lineName(l))}</option>`).join('');
  $('#s-rolehint').textContent = t('roleHint_' + USER.role);
  $('#s-ok').hidden = true;
  $('#s-del').textContent = t('deleteAcct');
  $('#s-del')._armed = false;
}

// ---- welcome tour ----
let tourStep = 0;
const TOUR = [['sparkles', 'tour1'], ['activity', 'tour2'], ['bell', 'tour3'], ['wrench', 'tour4'], ['star', 'tour5']];
function openTour() { tourStep = 0; renderTour(); if (!$('#tour').open) $('#tour').showModal(); }
function renderTour() {
  const [ic, k] = TOUR[tourStep], last = tourStep === TOUR.length - 1;
  $('#tour-body').innerHTML = `<span class="ticon">${icon(ic, 30)}</span><p class="tstep">${esc(t('tourStep', { i: tourStep + 1, n: TOUR.length }))}</p><h2>${esc(t(k + 't', { n: firstName() }))}</h2><p>${esc(t(k + 'p'))}</p>` +
    (k === 'tour2' ? `<div class="legend2">${STATUSES.map((st) => `<div class="lg">${statusPill(st)}<span>${esc(t('stx_' + st))}</span></div>`).join('')}</div>` : '') +
    `<div class="dots">${TOUR.map((_, i) => `<i class="${i === tourStep ? 'on' : ''}"></i>`).join('')}</div>`;
  $('#tour-back').hidden = tourStep === 0;
  $('#tour-back').textContent = t('tourBack');
  $('#tour-skip').textContent = t('tourSkip');
  $('#tour-skip').hidden = last;
  $('#tour-next').textContent = last ? t('tourDone') : t('tourNext');
}
function endTour() { USER.prefs.toured = true; saveUser(); if ($('#tour').open) $('#tour').close(); }
