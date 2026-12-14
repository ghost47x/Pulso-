// Company: who you work for, its lines and machines, the team and the invite code.
function renderCompany() {
  const c = COMPANY, users = Auth.users();
  const members = c.demo ? [USER] : Company.members(c, users);
  $('#co-name').textContent = c.name;
  $('#co-meta').textContent = [t('ind_' + c.industry), c.city].filter(Boolean).join(' · ');
  $('#co-stats').innerHTML = [
    ['factory', t('coLines'), LINES.length], ['cpu', t('coMachines'), MACHINES.length], ['users', t('coTeam'), members.length],
    ['radio-tower', t('coSource'), t(c.demo ? 'srcDemo' : 'srcSim')],
  ].map(([ic, l, v]) => `<div class="card stat"><span>${icon(ic, 16)}${esc(l)}</span><b>${esc(v)}</b></div>`).join('');
  $('#co-invite').innerHTML = can('manage')
    ? `<p class="muted">${esc(t('inviteSub'))}</p><div class="invite"><code id="co-code">${esc(c.invite)}</code><button class="btn ghost sm" id="co-copy">${icon('copy', 14)}${esc(t('copy'))}</button></div>`
    : `<p class="rolenote">${icon('shield-check', 16)}${esc(t('roleNoInvite'))}</p>`;
  $('#co-edit').hidden = !can('manage') || !!c.demo;
  $('#co-demo').hidden = !c.demo;
  $('#co-machines').innerHTML = LINES.map((l) => `<div class="coline"><h4><i style="background:${lineColor(l)}"></i>${esc(lineName(l))}</h4><ul>` +
    MACHINES.filter((m) => m.line === l).map((m) => `<li><img src="${img(m)}" alt=""><span><b>${esc(m.id)}</b><small>${esc(t('type_' + m.type))} · ${esc(t('limitsShort', { t: m.tMax, v: m.vMax }))}</small></span>${statusPill(Sim.state[m.id].status)}</li>`).join('') + '</ul></div>').join('');
  $('#co-team').innerHTML = `<ul class="team">${members.map((u) => `<li><span class="avatar">${esc(initials(u.name))}</span><span><b>${esc(u.name)}${u.email === USER.email ? ' · ' + esc(t('you')) : ''}</b><small>${esc(t('role_' + u.role))}${u.line ? ' · ' + esc(lineName(u.line)) : ''}</small></span></li>`).join('')}</ul>`;
}
document.addEventListener('click', async (e) => {
  if (e.target.closest('#co-copy')) note(t((await copyText(COMPANY.invite)) ? 'copied' : 'copyFail'));
  if (e.target.closest('#co-leave')) {
    const b = e.target.closest('#co-leave');
    if (!b._armed) { b._armed = true; b.textContent = t('leaveSure'); return; }
    USER.companyId = null; USER.line = null; saveUser(); location.href = 'setup.html';
  }
});
