// Machinery news: curated articles with links to the original publishers.
let newsFilter = 'all';
function renderNews() {
  const tags = ['all', 'taiwan', 'automation'];
  const items = NEWS.filter((n) => newsFilter === 'all' || n.tag === newsFilter);
  $('#news-filters').innerHTML = tags.map((tg) => `<button class="btn ghost sm" data-news="${tg}" aria-pressed="${newsFilter === tg}">${esc(t('nf_' + tg))}</button>`).join('');
  $('#news-list').innerHTML = items.map((n) => {
    const c = n[LANG] || n.en;
    return `<article class="card news">
      <p class="nmeta"><span class="ntag">${esc(t('nf_' + n.tag))}</span><span>${esc(n.source)}</span><span>${esc(new Date(n.date + 'T00:00:00').toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }))}</span></p>
      <h3><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(c.title)}</a></h3>
      <p>${esc(c.sum)}</p>
      <a class="nlink" href="${esc(n.url)}" target="_blank" rel="noopener">${esc(t('readAt', { s: n.source }))}${icon('external-link', 14)}</a>
    </article>`;
  }).join('');
  $('#news-updated').textContent = t('newsUpdated', { d: new Date(NEWS_UPDATED + 'T00:00:00').toLocaleDateString(locale(), { year: 'numeric', month: 'long', day: 'numeric' }) });
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-news]'); if (b) { newsFilter = b.dataset.news; renderNews(); } });
