// Book a maintenance company: machine → company → day → time → details → confirmation.
let bk = { machine: null, provider: null, date: null, time: null, contact: '', phone: '', urgency: 'normal', note: '', editing: null, done: null, error: null };
let cancelArmed = null;

function startBooking(mid) {
  const m = byId(mid) || MACHINES[0];
  bk = { machine: m.id, provider: null, date: null, time: null, contact: USER.name, phone: '', urgency: Sim.risk(m.id) === 'high' ? 'urgent' : 'normal', note: '', editing: null, done: null, error: null };
  if (location.hash !== '#service') location.hash = 'service'; else renderService();
  setTimeout(() => $('#v-service').scrollIntoView({ block: 'start' }), 0);
}

function readBookingForm() {
  if (!$('#bk-contact')) return;
  bk.contact = $('#bk-contact').value; bk.phone = $('#bk-phone').value; bk.urgency = $('#bk-urgency').value; bk.note = $('#bk-note').value;
}

function providerCard(p) {
  const on = bk.provider === p.id;
  return `<button type="button" class="prov${on ? ' on' : ''}" data-prov="${p.id}" aria-pressed="${on}">
    <span class="prov-h"><b>${esc(p.name)}</b><span class="rating" aria-label="${esc(t('rating'))} ${p.rating}">★ ${p.rating.toFixed(1)}</span></span>
    <span class="muted">${icon('map-pin', 14)}${esc(p.city)} · ${esc(t('replies', { h: p.response }))}</span>
    <span class="chips">${p.types.map((ty) => `<i>${esc(t('type_' + ty))}</i>`).join('')}</span>
    <span class="contact">${icon('phone', 14)}${esc(p.phone)}<br>${icon('mail', 14)}${esc(p.email)}</span>
  </button>`;
}

function renderService() {
  const form = $('#bk-form');
  if (!bk.machine) bk = { ...bk, machine: MACHINES[0].id, contact: USER.name };
  if (bk.done) {
    const b = bk.done, p = Bookings.provider(b.provider), m = byId(b.machine);
    form.innerHTML = `<div class="confirm">
      <span class="okicon">${icon('circle-check', 40)}</span>
      <p class="eyebrow">${esc(t(bk.wasEdit ? 'bkRescheduled' : 'bkConfirmed'))}</p>
      <h2>${esc(fmtDate(b.date, { weekday: 'long', month: 'long', day: 'numeric' }))} · ${esc(b.time)}</h2>
      <p class="ref">${esc(t('bkRef'))} <b>${esc(b.id)}</b></p>
      <dl class="dl">
        <dt>${esc(t('bkCompany'))}</dt><dd>${esc(p.name)}, ${esc(p.city)}</dd>
        <dt>${esc(t('bkPhone'))}</dt><dd>${esc(p.phone)}</dd>
        <dt>${esc(t('bkEmail'))}</dt><dd>${esc(p.email)}</dd>
        <dt>${esc(t('machine'))}</dt><dd>${esc(m ? m.id + ' · ' + t('type_' + m.type) : b.machine)}</dd>
        <dt>${esc(t('bkContactP'))}</dt><dd>${esc(b.contact)} · ${esc(b.phone)}</dd>
        ${b.note ? `<dt>${esc(t('bkNote'))}</dt><dd>${esc(b.note)}</dd>` : ''}
      </dl>
      <p class="demo-note">${icon('circle-help', 15)}${esc(t('bkDemoNote'))}</p>
      <div class="row"><button class="btn" id="bk-ics">${icon('calendar', 15)}${esc(t('bkIcs'))}</button><button class="btn ghost" id="bk-again">${esc(t('bkAnother'))}</button><a class="btn ghost" href="#maintenance">${esc(t('navMaint'))}</a></div>
    </div>`;
    renderBookingList();
    return;
  }
  const m = byId(bk.machine);
  const provs = Bookings.providersFor(m.type);
  if (bk.provider && !provs.some((p) => p.id === bk.provider)) bk.provider = null;
  const days = Bookings.days();
  const slots = bk.provider && bk.date ? Bookings.slots(bk.provider, bk.date, bk.editing) : [];
  if (bk.time && !slots.some((s) => s.time === bk.time && s.free)) bk.time = null;
  const p = Bookings.provider(bk.provider);
  const step = (n, title, body, on = true) => `<fieldset class="step${on ? '' : ' off'}" ${on ? '' : 'disabled'}><legend><span class="num">${n}</span>${esc(title)}</legend>${body}</fieldset>`;
  form.innerHTML = (can('book') ? '' : `<p class="rolenote">${icon('shield-check', 16)}${esc(t('roleNoBook'))}</p>`) +
    (bk.editing ? `<p class="editing">${icon('rotate-ccw', 15)}${esc(t('bkEditing', { r: bk.editing }))} <button type="button" class="btn ghost sm" id="bk-stopedit">${esc(t('cancelEdit'))}</button></p>` : '') +
    step(1, t('bkS1'), `<select id="bk-machine" ${bk.editing ? 'disabled' : ''}>${MACHINES.map((x) => `<option value="${x.id}"${x.id === bk.machine ? ' selected' : ''}>${esc(x.id)} · ${esc(t('type_' + x.type))} · ${esc(rulText(x.id))}</option>`).join('')}</select>
      <p class="muted small">${esc(plainLine(m))}</p>`, can('book')) +
    step(2, t('bkS2', { type: t('type_' + m.type) }), `<div class="provs">${provs.map(providerCard).join('')}</div>`, can('book')) +
    step(3, t('bkS3'), `<div class="days">${days.map((d) => `<button type="button" class="day${bk.date === d.date ? ' on' : ''}" data-day="${d.date}" ${d.closed ? 'disabled' : ''} aria-pressed="${bk.date === d.date}"><small>${esc(fmtDate(d.date, { weekday: 'short' }))}</small><b>${esc(fmtDate(d.date, { day: 'numeric' }))}</b><small>${esc(d.closed ? t('closed') : fmtDate(d.date, { month: 'short' }))}</small></button>`).join('')}</div>`, !!p) +
    step(4, t('bkS4'), bk.date ? `<div class="slots">${slots.map((s) => `<button type="button" class="slot${bk.time === s.time ? ' on' : ''}" data-slot="${s.time}" ${s.free ? '' : 'disabled'} aria-pressed="${bk.time === s.time}">${icon('clock', 14)}${s.time}${s.free ? '' : `<small>${esc(t('taken'))}</small>`}</button>`).join('')}</div>` : `<p class="muted small">${esc(t('bkPickDayFirst'))}</p>`, !!(p && bk.date)) +
    step(5, t('bkS5'), `<div class="grid2 tight">
      <div class="fld"><label for="bk-contact">${esc(t('bkContactP'))}</label><input id="bk-contact" value="${esc(bk.contact)}" autocomplete="name"></div>
      <div class="fld"><label for="bk-phone">${esc(t('bkYourPhone'))}</label><input id="bk-phone" value="${esc(bk.phone)}" inputmode="tel" autocomplete="tel" placeholder="0912 345 678"></div>
      <div class="fld"><label for="bk-urgency">${esc(t('bkUrgency'))}</label><select id="bk-urgency">${['normal', 'urgent'].map((u) => `<option value="${u}"${bk.urgency === u ? ' selected' : ''}>${esc(t('urg_' + u))}</option>`).join('')}</select></div>
      <div class="fld"><label for="bk-note">${esc(t('bkNote'))}</label><input id="bk-note" value="${esc(bk.note)}" placeholder="${esc(t('bkNotePh'))}"></div></div>`, !!(p && bk.time)) +
    `<div class="bk-sum">${p && bk.date && bk.time ? `<p>${esc(t('bkSummary', { m: m.id, p: p.name, d: fmtDate(bk.date, { weekday: 'long', month: 'long', day: 'numeric' }), t: bk.time }))}</p>` : `<p class="muted">${esc(t('bkSumEmpty'))}</p>`}
      <p class="err" id="bk-err" ${bk.error ? '' : 'hidden'}>${esc(bk.error ? t(bk.error) : '')}</p>
      <button class="btn big" id="bk-confirm" ${p && bk.date && bk.time && can('book') ? '' : 'disabled'}>${icon('calendar-check', 17)}${esc(t(bk.editing ? 'bkSaveNew' : 'bkConfirm'))}</button></div>`;
  renderBookingList();
}

function renderBookingList() {
  const list = Bookings.list(COMPANY.id);
  const up = list.filter((b) => b.status === 'confirmed'), old = list.filter((b) => b.status !== 'confirmed');
  const row = (b) => {
    const p = Bookings.provider(b.provider);
    return `<li class="appt ${b.status}"><div class="when"><b>${esc(fmtDate(b.date, { day: 'numeric' }))}</b><small>${esc(fmtDate(b.date, { month: 'short' }))}</small></div>
      <div class="what"><b>${esc(b.machine)} · ${esc(p ? p.name : b.provider)}</b><small>${esc(fmtDate(b.date, { weekday: 'long' }))} ${esc(b.time)} · ${esc(b.id)}${b.status === 'cancelled' ? ' · ' + esc(t('cancelled')) : ''}${b.urgency === 'urgent' ? ' · ' + esc(t('urg_urgent')) : ''}</small>
      ${p ? `<small class="muted">${esc(p.phone)} · ${esc(p.email)}</small>` : ''}</div>
      ${b.status === 'confirmed' && can('book') ? `<div class="acts"><button class="btn ghost sm" data-resched="${b.id}">${esc(t('reschedule'))}</button><button class="btn ghost sm danger" data-cancel="${b.id}">${esc(cancelArmed === b.id ? t('cancelSure') : t('cancelAppt'))}</button></div>` : ''}</li>`;
  };
  $('#bk-list').innerHTML = up.length || old.length ? `<ul class="appts">${up.map(row).join('')}${old.slice(-3).map(row).join('')}</ul>` : `<p class="empty">${esc(t('noAppts'))}</p>`;
}

function serviceClick(e) {
  const tg = e.target;
  if (tg.closest('[data-book]')) { const id = tg.closest('[data-book]').dataset.book; if ($('#detail').open) $('#detail').close(); startBooking(id); return true; }
  if (!tg.closest('#v-service')) return false;
  readBookingForm();
  const pv = tg.closest('[data-prov]'); if (pv) { bk.provider = pv.dataset.prov; bk.time = null; bk.error = null; renderService(); return true; }
  const dy = tg.closest('[data-day]'); if (dy) { bk.date = dy.dataset.day; bk.time = null; bk.error = null; renderService(); return true; }
  const sl = tg.closest('[data-slot]'); if (sl) { bk.time = sl.dataset.slot; bk.error = null; renderService(); return true; }
  if (tg.closest('#bk-confirm')) {
    const r = Bookings.book({ ...bk, id: bk.editing, companyId: COMPANY.id, by: USER.email });
    if (r.error) { bk.error = r.error; renderService(); return true; }
    const p = Bookings.provider(r.booking.provider);
    Sim.raise(r.booking.machine, 'info', 'msgBooked', { p: p.name, d: r.booking.date, t: r.booking.time });
    bk.wasEdit = !!bk.editing; bk.done = r.booking; bk.editing = null;
    renderService(); $('#v-service').scrollIntoView({ block: 'start' });
    return true;
  }
  if (tg.closest('#bk-again')) { startBooking(bk.machine); return true; }
  if (tg.closest('#bk-stopedit')) { startBooking(bk.machine); return true; }
  if (tg.closest('#bk-ics')) {
    const b = bk.done, p = Bookings.provider(b.provider);
    const ok = download(`pulso-${b.id}.ics`, Bookings.ics(b, p, `${t('bkIcsTitle')} ${b.machine} · ${p.name}`), 'text/calendar');
    if (!ok) note(t('dlBlocked'), 'warn');
    return true;
  }
  const rs = tg.closest('[data-resched]');
  if (rs) {
    const b = Bookings.all().find((x) => x.id === rs.dataset.resched);
    bk = { machine: b.machine, provider: b.provider, date: b.date, time: b.time, contact: b.contact, phone: b.phone, urgency: b.urgency, note: b.note, editing: b.id, done: null, error: null };
    renderService(); $('#v-service').scrollIntoView({ block: 'start' });
    return true;
  }
  const cn = tg.closest('[data-cancel]');
  if (cn) {
    if (cancelArmed !== cn.dataset.cancel) { cancelArmed = cn.dataset.cancel; renderBookingList(); return true; }
    const b = Bookings.cancel(cn.dataset.cancel); cancelArmed = null;
    if (bk.editing === b.id) startBooking(b.machine);
    Sim.raise(b.machine, 'info', 'msgBookCancel', { r: b.id });
    renderBookingList(); note(t('apptCancelled', { r: b.id }));
    return true;
  }
  return false;
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'bk-machine') { readBookingForm(); startBooking(e.target.value); }
});
