/* ABKHAS design system — shared page components (used by every internal page).
   Pure presentation: every value shown comes from existing API fields; nothing here computes results. */

/* Editorial page head: eyebrow, title, lead, actions, optional photographic detail */
function pageHead({ eyebrow = '', title = '', lead = '', actions = '', art = '', tone = '' } = {}) {
  return `<header class="phead ${art ? 'has-art' : ''} ${tone}">
    <div class="phead-txt">${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}
      ${actions ? `<div class="actions">${actions}</div>` : ''}</div>
    ${art ? `<figure class="phead-art" aria-hidden="true"><img src="${art}" alt="" decoding="async"></figure>` : ''}</header>`;
}

/* Numbered editorial chapter (replaces boxed cards for analytical sections) */
function chapter(n, title, body, { id = '', intro = '' } = {}) {
  return `<section class="chapter" ${id ? `id="${id}"` : ''}><div class="ch-num" aria-hidden="true">${String(n).padStart(2, '0')}</div>
    <div class="ch-body"><h2>${title}</h2>${intro ? `<p class="ch-intro">${intro}</p>` : ''}${body}</div></section>`;
}

/* "What next" band — every result page ends with one clear action */
function nextBand({ eyebrow = '', title = '', text = '', actions = '', art = '', tone = '' } = {}) {
  return `<section class="next-band ${tone}">${art ? `<figure aria-hidden="true"><img src="${art}" alt=""></figure>` : ''}
    <div><div class="eyebrow">${eyebrow}</div><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}<div class="actions">${actions}</div></div></section>`;
}

/* At-a-glance numbers row (borderless, like an editorial figures strip) */
function glance(items) {
  const xs = items.filter(Boolean);
  return xs.length ? `<div class="glance">${xs.map(x => `<div class="gl ${x.cls || ''}"><b>${x.value}</b><p>${x.text}</p>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</div>`).join('')}</div>` : '';
}

/* Localization gap: documented share among sampled foreign vs Saudi products (counts from the API) */
function gapChart(gaps) {
  if (!gaps || !gaps.length) return '';
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  return `<div class="gapchart" role="table" aria-label="${esc(L('مقارنة توثيق الميزات', 'Feature documentation comparison'))}">
    <div class="gc-legend"><span><i class="f"></i>${L('منتجات أجنبية توثّقها', 'Foreign products documenting it')}</span><span><i class="s"></i>${L('منتجات سعودية توثّقها', 'Saudi products documenting it')}</span></div>
    ${gaps.map(g => `<div class="gc-row" role="row"><div class="gc-name" role="cell">${esc(g.feature)}</div>
      <div class="gc-bars" role="cell">
        <div class="gc-bar f"><span style="width:${pct(g.foreign_with, g.foreign_total)}%"></span><em class="ltr">${num(g.foreign_with)} / ${num(g.foreign_total)}</em></div>
        <div class="gc-bar s"><span style="width:${pct(g.saudi_with, g.saudi_total)}%"></span><em class="ltr">${num(g.saudi_with)} / ${num(g.saudi_total)}</em></div></div></div>`).join('')}</div>`;
}

/* Foreign product → closest Saudi product (semantic match label from the API) */
function pairList(pairs) {
  if (!pairs || !pairs.length) return `<p class="muted">${t('none')}</p>`;
  return `<ul class="pairs">${pairs.map(p => `<li><span class="pf">${esc(p.foreign_product)}</span><span class="arrow" aria-hidden="true">←</span>
    <span class="ps">${esc(p.closest_saudi_product || '—')}</span><span class="badge ${({ strong: 'green', moderate: 'gold', weak: 'burgundy' })[String(p.semantic_match || '').toLowerCase()] || 'outline'}">${esc(matchTxt(p.semantic_match))}</span></li>`).join('')}</ul>`;
}
