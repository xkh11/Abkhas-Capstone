/* Plain-Arabic (and English) presentation of the backend's structured results.
   Rules: every sentence is built from real fields of the API response; nothing is invented; uncertainty is stated;
   "missing" (no value) and "low confidence / low data" are worded differently. Technical values live in «كيف حسبنا النتائج؟». */

const AR = () => LANG === 'ar';
const L = (ar, en) => (AR() ? ar : en);
const pctTxt = (v, d = 1) => `${Number(v).toFixed(d)}%`;
const n0 = v => num(v);
const present = v => v !== null && v !== undefined && !Number.isNaN(v);

const EV = {
  supported: { cls: 'green', ar: 'فرصة مدعومة بالأدلة', en: 'Evidence-supported opportunity',
    dar: 'كل المؤشرات متوفرة وبياناتها كافية. ومع ذلك هي فرصة تستحق الدراسة، وليست استثمارًا مضمونًا.',
    den: 'All indicators are available with enough data. It is still an opportunity worth studying, not a guaranteed investment.' },
  exploratory: { cls: 'gold', ar: 'فرصة محتملة تحتاج دراسة إضافية', en: 'Possible opportunity — needs more study',
    dar: 'أحد المؤشرات غير متوفر أو بياناته قليلة، فالصورة غير مكتملة.', den: 'At least one indicator is missing or based on little data, so the picture is incomplete.' },
  insufficient: { cls: 'burgundy', ar: 'الأدلة الحالية غير كافية', en: 'Current evidence is insufficient',
    dar: 'أكثر من مؤشر بياناته قليلة، فلا نعرضها كفرصة مؤكدة.', den: 'Several indicators rest on little data, so we do not present it as an opportunity.' },
};
function evLabel(level) { const e = EV[level] || EV.exploratory; return `<span class="badge ${e.cls}">${L(e.ar, e.en)}</span>`; }
function evText(level) { const e = EV[level] || EV.exploratory; return L(e.dar, e.den); }
const LEVEL = { high: ['مرتفعة', 'high'], medium: ['متوسطة', 'medium'], low: ['منخفضة', 'low'] };
const levelTxt = l => (LEVEL[l] ? L(...LEVEL[l]) : '');
const CONF = { high: ['عالية', 'high'], medium: ['متوسطة', 'medium'], 'low-medium': ['بين المنخفضة والمتوسطة', 'low to medium'], low: ['منخفضة', 'low'],
  'insufficient data': ['بيانات غير كافية', 'insufficient data'] };
const confTxt = c => { const k = String(c || '').toLowerCase(); return CONF[k] ? L(...CONF[k]) : (c || ''); };
const matchTxt = m => ({ strong: L('تشابه قوي', 'strong match'), moderate: L('تشابه متوسط', 'moderate match'), weak: L('تشابه ضعيف', 'weak match'),
  none: L('لا يوجد بديل قريب', 'no close match') }[String(m || '').toLowerCase()] || (m || '—'));
const basisTxt = b => (String(b || '').startsWith('sourced') ? L('من دليل رواتب منشور', 'published salary guide') : L('تقدير تقريبي', 'rough estimate'));
const monthName = m => (t('months') || [])[m - 1] || m;

/* which evidence is limited — distinguishes missing values from low-data / low-confidence ones */
function evidenceIssues(o) {
  const I = o.indicators || {}, out = [];
  const name = { gap: L('مقارنة المنتجات (الفجوة)', 'product comparison (gap)'), pain: L('تقييمات العملاء', 'customer reviews'),
    interest: L('توقع الاهتمام بالبحث', 'search-interest forecast'), regulatory: L('المؤشر التنظيمي', 'regulatory indicator') };
  const fi = I.future_search_interest || {};
  const chk = (key, ind, val) => {
    if (!ind || !present(val)) out.push({ kind: 'missing', text: L(`${name[key]}: غير متوفر لهذا المجال.`, `${name[key]}: not available for this field.`) });
    else if (ind.low_data) out.push({ kind: 'low', text: L(`${name[key]}: مبني على بيانات قليلة.`, `${name[key]}: based on little data.`) });
    else if (['low', 'low-medium'].includes(String(ind.confidence || '').toLowerCase())) out.push({ kind: 'low', text: L(`${name[key]}: درجة الثقة ${confTxt(ind.confidence)}.`, `${name[key]}: confidence ${confTxt(ind.confidence)}.`) });
  };
  chk('gap', I.gap, I.gap && I.gap.score);
  chk('pain', I.pain, I.pain && I.pain.score);
  if (!fi.forecast_available) out.push({ kind: 'missing', text: L('لا يوجد توقع لاهتمام البحث في السعودية لهذا المجال (لا توجد سلسلة بحث كافية).', 'No Saudi search-interest forecast exists for this field (not enough search data).') });
  else if (fi.low_data) out.push({ kind: 'low', text: L('توقع الاهتمام بالبحث مبني على بيانات قليلة.', 'The search-interest forecast is based on little data.') });
  else if (String(fi.reliability_level || '').toLowerCase() === 'low') out.push({ kind: 'low', text: L('موثوقية توقع الاهتمام بالبحث منخفضة.', 'The search-interest forecast has low reliability.') });
  chk('regulatory', I.regulatory, I.regulatory && I.regulatory.score);
  return out;
}
function issuesBlock(o) {
  const iss = evidenceIssues(o);
  if (!iss.length) return `<p class="small muted" style="margin:4px 0 0">${L('لا توجد مؤشرات ناقصة أو قليلة البيانات.', 'No missing or low-data indicators.')}</p>`;
  return `<ul class="issues">${iss.map(i => `<li class="${i.kind}"><b>${i.kind === 'missing' ? L('غير متوفر', 'Missing') : L('محدود', 'Limited')}</b> ${esc(i.text)}</li>`).join('')}</ul>`;
}

/* headline facts */
function painFact(o) {
  const p = (o.indicators || {}).pain || {};
  if (!present(p.score)) return null;
  return { value: pctTxt(p.score * 100), text: L('من التقييمات العربية المحللة كانت سلبية وتتضمن احتياجًا محليًا.', 'of the analysed Arabic reviews were negative and expressed a local need.'),
    sub: p.n_valid ? L(`${n0(p.n_local_negative)} من ${n0(p.n_valid)} تقييم`, `${n0(p.n_local_negative)} of ${n0(p.n_valid)} reviews`) : '' };
}
function growthFact(o) {
  const fi = (o.indicators || {}).future_search_interest || {};
  if (!fi.forecast_available || !present(fi.growth_pct)) return null;
  const g = Number(fi.growth_pct);
  return { value: `${g > 0 ? '+' : ''}${g.toFixed(1)}%`, text: L('النمو المتوقع في الاهتمام بالبحث خلال 12 شهرًا.', 'expected growth in search interest over the next 12 months.'),
    sub: L(`موثوقية التوقع: ${confTxt(fi.reliability_level)}`, `forecast reliability: ${confTxt(fi.reliability_level)}`) };
}
function gapFact(o) {
  const g = o.observed_feature_gaps || [];
  if (!g.length) return null;
  return { value: n0(g.length), text: L('ميزات توثّقها منتجات أجنبية ولا يوثّقها أي منتج سعودي في العينة.', 'features documented by foreign products but by no Saudi product in the sample.'),
    sub: L(`العينة: ${n0((o.indicators.gap || {}).n_foreign_products)} منتجًا أجنبيًا و${n0((o.indicators.gap || {}).n_saudi_products)} سعوديًا`, `sample: ${n0((o.indicators.gap || {}).n_foreign_products)} foreign and ${n0((o.indicators.gap || {}).n_saudi_products)} Saudi products`) };
}
function factTile(f, cls) { return f ? `<div class="fact ${cls || ''}"><b>${f.value}</b><p>${f.text}</p>${f.sub ? `<span>${esc(f.sub)}</span>` : ''}</div>` : ''; }

/* reasons in plain language — one sentence per available piece of evidence */
function arReasons(o, max) {
  const r = [], I = o.indicators || {};
  const g = o.observed_feature_gaps || [];
  if (g.length) r.push(L(`المنتجات الأجنبية توثّق ميزات مثل «${g.slice(0, 2).map(x => x.feature).join('» و«')}» ولا يوثّقها أي منتج سعودي في العينة.`,
    `Foreign products document features such as "${g.slice(0, 2).map(x => x.feature).join('" and "')}" that no Saudi product in the sample documents.`));
  const p = painFact(o);
  if (p) r.push(L(`${p.value} من التقييمات العربية المحللة سلبية وتعبّر عن احتياج محلي (${p.sub}).`, `${p.value} of analysed Arabic reviews are negative and express a local need (${p.sub}).`));
  const c = (o.customer_complaints || [])[0];
  if (c) r.push(L(`أكثر شكوى تكررت: ${c.aspect_ar} (${n0(c.negative_reviews)} تقييمًا سلبيًا).`, `Most frequent complaint: ${c.aspect_en} (${n0(c.negative_reviews)} negative reviews).`));
  const gr = growthFact(o);
  if (gr) r.push(L(`يُتوقع أن يتغير الاهتمام بالبحث عن هذا المجال في السعودية بنسبة ${gr.value} خلال 12 شهرًا.`, `Search interest in this field in Saudi Arabia is expected to change by ${gr.value} over 12 months.`));
  if (o.chosen_by_founder) r.push(L('اخترت هذا المجال ضمن خبرتك أو اهتماماتك.', 'You chose this field in your experience or interests.'));
  return max ? r.slice(0, max) : r;
}

/* risks and things to verify — from real metadata only */
function risksList(o) {
  const r = evidenceIssues(o).map(i => i.text), I = o.indicators || {}, p = I.pain || {}, fi = I.future_search_interest || {};
  r.push(L('الميزات «الناقصة» هي ميزات غير موثّقة في أوصاف المنتجات السعودية بالعينة — وهذا لا يعني أنها غير موجودة في السوق. تحقّق منها مع المنتجات والعملاء.',
    'The "missing" features are not documented in the sampled Saudi product descriptions — that does not mean they are absent from the market. Verify with products and customers.'));
  if (present(p.top_product_share) && p.top_product_share >= 0.4) r.push(L(`${pctTxt(p.top_product_share * 100, 0)} من التقييمات المحللة تخص منتجًا واحدًا، فقد لا تمثل المجال كله.`, `${pctTxt(p.top_product_share * 100, 0)} of analysed reviews concern a single product, so they may not represent the whole field.`));
  if (fi.forecast_available) r.push(L('الاهتمام بالبحث في Google مؤشر نسبي، وليس مبيعات أو طلبًا مؤكدًا في السوق.', 'Google search interest is a relative signal, not sales or confirmed market demand.'));
  r.push(L('المؤشر التنظيمي مأخوذ من لقطة ثابتة، وتفاصيل القواعد الخاصة بكل مجال لم تُسلَّم — راجع المصادر التنظيمية أدناه وتحقّق منها.', 'The regulatory indicator comes from a fixed snapshot and per-field rule details were not delivered — check the regulatory sources below.'));
  r.push(L('تكاليف الأدوار الناقصة تقديرية وليست أسعارًا مؤكدة.', 'Costs of missing roles are indicative, not confirmed prices.'));
  return r;
}

/* first steps — derived from the documented gaps, complaints and missing roles */
function startSteps(o) {
  const s = [], g = o.observed_feature_gaps || [], c = o.customer_complaints || [], ff = o.founder_fit || {};
  if (g[0]) s.push(L(`تحقّق من فجوة «${g[0].feature}»: يوثّقها ${n0(g[0].foreign_with)} من ${n0(g[0].foreign_total)} منتجًا أجنبيًا مقابل ${n0(g[0].saudi_with)} من ${n0(g[0].saudi_total)} سعوديًا. اسأل العملاء إن كانوا يحتاجونها فعلًا.`,
    `Validate the "${g[0].feature}" gap: documented by ${n0(g[0].foreign_with)}/${n0(g[0].foreign_total)} foreign vs ${n0(g[0].saudi_with)}/${n0(g[0].saudi_total)} Saudi products. Ask customers whether they really need it.`));
  if (c[0]) s.push(L(`اجعل حل شكوى «${c[0].aspect_ar}» جزءًا من النسخة الأولى (${n0(c[0].negative_reviews)} تقييمًا سلبيًا).`, `Make solving the "${c[0].aspect_en}" complaint part of the first version (${n0(c[0].negative_reviews)} negative reviews).`));
  const start = (ff.missing_roles || []).filter(r => r.when === 'من البداية');
  if (start.length) s.push(L(`غطِّ الأدوار الناقصة من البداية: ${start.map(r => r.role).join('، ')}.`, `Cover the roles missing from day one: ${start.map(r => r.role).join(', ')}.`));
  s.push(L('راجع المتطلبات التنظيمية للمجال من المصادر الرسمية قبل البناء.', 'Review the field\'s regulatory requirements from official sources before building.'));
  return s;
}

/* simple horizontal bar chart (real counts) */
function barChart(rows, cls) {
  if (!rows.length) return '';
  const max = Math.max(...rows.map(r => r.v));
  return `<div class="hbars">${rows.map(r => `<div class="hb"><span class="lbl">${esc(r.label)}</span><span class="track"><span class="fill ${cls || ''}" style="width:${max ? (r.v / max) * 100 : 0}%"></span></span><b>${n0(r.v)}</b></div>`).join('')}</div>`;
}
function scorePair(o, small) {
  const range = o.opportunity_range && o.opportunity_range[0] !== o.opportunity_range[1] ? ` <small>(${L('بين', 'between')} ${n0(o.opportunity_range[0])}–${n0(o.opportunity_range[1])})</small>` : '';
  return `<div class="score-pair ${small ? 'small' : ''}">
    <div class="sp green"><div class="label">${L('جاذبية فرصة التوطين', 'Localization opportunity appeal')}</div><div class="value">${fmt(o.localization_opportunity_score, 0)}<small>/100</small>${range}</div>
      <p>${L(`مقارنةً بالمجالات الـ16: ${levelTxt(o.opportunity_level) ? `جاذبيتها ${levelTxt(o.opportunity_level)}. ` : ''}الدرجة ترتيب نسبي وليست احتمال نجاح.`, `Compared with the 16 fields${levelTxt(o.opportunity_level) ? ` it is ${levelTxt(o.opportunity_level)}` : ''}. A relative ranking, not a probability of success.`)}</p></div>
    <div class="sp burgundy"><div class="label">${L('مدى مناسبتها لك', 'How well it fits you')}</div><div class="value">${fmt(o.founder_fit_score, 0)}<small>/100</small></div>
      <p>${L('محسوبة من مهاراتك ووقتك ورأس مالك وخبرتك.', 'Computed from your skills, time, capital and experience.')}</p></div></div>`;
}
