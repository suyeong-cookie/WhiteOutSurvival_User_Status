// '데이터 분석' 탭. 숫자는 report.json(build.py 가 계산), 글은 text.<언어>.json 에 둔다.
// 글 속의 {이름} 자리는 아래 facts() 가 계산 결과로 채우므로 글과 그래프의 숫자가 어긋나지 않는다.
const HERE = new URL('.', import.meta.url).href;
const get = f => fetch(HERE + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return f.endsWith('.json') ? r.json() : r.text(); });
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const G = ['whale', 'payer', 'light', 'unknown'];
const SKINS = { whale: [6000220, 6000470, 6000500], payer: [6000570, 6000590, 6000310], light: [6000200, 6000390, 6000120, 6000420], unknown: [6000010, 6000017, 6000030] };

let ready;
const load = lang => ready ??= Promise.all([get('report.json'), get(`text.${lang}.json`), new Promise((ok, no) => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: HERE + 'page.css', onload: ok, onerror: no }); document.head.append(l);
})]).catch(e => { ready = null; throw e; });

const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
const num = v => Math.round(v).toLocaleString('en-US');
const big = v => v >= 1e9 ? (v / 1e9).toFixed(v >= 1e10 ? 1 : 2) + 'B' : (v / 1e6).toFixed(0) + 'M';
const by = (rows, key) => Object.fromEntries(rows.map(r => [r[key], r]));

/** 글에 넣을 숫자 */
function facts(R, T) {
  const o = R['00_overview'][0], sk = by(R['01_skin_level'], 'skin'), st = R['02_planet_steps'], sh = by(R['03_power_share'], 'grp');
  const t1 = R['04_power_position'][0], t10 = R['04_top10'][0], gap = by(R['04_gear_gap'].filter(r => r.band === 2), 'grp');
  const f = R['05_fights'], h = R['06_officers'], cl = by(R['07_cluster'], 'whales'), cr = (b, w) => R['09_crowded'].find(r => r.age_band === b && r.whales === w).people_mid;
  const cc = (b, q) => R['10_concentration'].find(r => r.age_band === b && r.quart === q).people_mid, mv = R['11_moved'], peak = mv.reduce((a, b) => b.moved > a.moved ? b : a);
  const mg = by(R['12_moved_by_group'], 'grp'), la = by(R['13_language'], 'lang'), sp = by(R['08_shield_place'], 'grp');
  const one = v => v.toFixed(1);
  return {
    date: R.at.slice(0, 10), servers: num(o.servers), people: T.million(o.people), full_servers: num(o.full_servers), full_people: num(o.full_people),
    whales: num(o.whales), whale_servers: num(o.whale_servers), hypos: T.items.length,
    e_planet: one(sk.planet.exclusive), e_other: one(sk.other.exclusive), e_default: one(sk.default.exclusive), e_mush: one(sk.mushroom.exclusive), e_snow: one(sk.snowman.exclusive), e_ship: one(sk.ship.exclusive), e_volc: one(sk.volcano.exclusive),
    t2: num(st[1].at_least), t3: num(st[2].at_least), t4: num(st[3].at_least), t6: num(st[5].people), r2: pct(st[1].at_least / st[0].at_least), r3: pct(st[2].at_least / st[1].at_least), r5: pct(st[4].at_least / st[3].at_least), p1: big(st[0].power_mid), p3: big(st[2].power_mid),
    w_people: pct(sh.whale.people_share, 1), w_power: pct(sh.whale.power_share, 1), w_times: (sh.whale.power_share / sh.whale.people_share).toFixed(0), l_people: pct(sh.light.people_share), l_power: pct(sh.light.power_share), y_people: pct(sh.payer.people_share), y_power: pct(sh.payer.power_share),
    paid1: pct(t1.whale + t1.payer), paid10: pct(t10.whale + t10.payer), light10: pct(t10.light), light_per: num(t10.light_per_server), g_light: one(gap.light.exclusive), g_payer: one(gap.payer.exclusive),
    f_x: one(f.value), f_lo: one(f.lo), f_hi: one(f.hi), f_pairs: num(f.pairs), f_win: pct(f.win / f.pairs),
    o_w: pct(h.whale), o_p: pct(h.payer), o_pairs: num(h.pairs), o_lo: (h.lo * 100).toFixed(0), o_hi: (h.hi * 100).toFixed(0),
    c0: num(cl[0].actual), c0r: num(cl[0].random), c10: num(cl['10+'].actual), c10r: num(cl['10+'].random),
    s0: num(cr(4, 0)), s2: num(cr(4, 2)), q_more: [1, 2, 3, 4, 5, 6].filter(b => cc(b, 4) > cc(b, 1)).length,
    m_peak: pct(peak.moved), m_year: T.years(peak.quarter * 90 / 365),
    mp1: pct(mg.payer.older_only), ml1: pct(mg.light.older_only), mp2: pct(mg.payer.both_ways), ml2: pct(mg.light.both_ways),
    ar_w: pct(la.arab.whale), ar_n: num(la.arab.people), ja_w: pct(la.ja.whale), ja_p: pct(la.ja.payer), ko_w: pct(la.ko.whale), ko_p: pct(la.ko.payer),
    sh_w: pct(sp.whale.shield, 1), sh_p: pct(sp.payer.shield, 1), sh_l: pct(sp.light.shield, 1), d_w: num(sp.whale.dist), d_p: num(sp.payer.dist),
  };
}

// ── 그래프 ──────────────────────────────
// 막대 하나 = { l: 이름, v: 값, s: 색 이름, t: 표시 글자 }
const mark = (cls, style, tip, inner = '') => `<i class="an-m ${cls}" style="${style}" data-t="${esc(tip)}">${inner}</i>`;
const legend = L => `<ul class="an-leg">${L.map(([s, n]) => `<li><i class="s-${s}"></i>${esc(n)}</li>`).join('')}</ul>`;

/** 가로 막대. rows = [{ l, bars: [{ n, v, s, t }] }] */
function bars(rows, { max, keys } = {}) {
  max ??= Math.max(...rows.flatMap(r => r.bars.map(b => b.v))) || 1;
  return (keys ? legend(keys) : '') + `<div class="an-bars">${rows.map(r => `<div class="an-r"><span class="an-l">${esc(r.l)}</span><div class="an-g">${r.bars.map(b =>
    `<div class="an-b">${mark('s-' + b.s, `width:${(b.v / max * 100).toFixed(2)}%`, [r.l, b.n, b.t + (b.x ? ` (${b.x})` : '')].filter(Boolean).join(' · '))}<b>${esc(b.t)}</b></div>`).join('')}</div></div>`).join('')}</div>`;
}

/** 전체를 100%로 나눈 막대. rows = [{ l, x, v: { whale, payer, light, unknown } }] */
function stack(rows, T) {
  return legend(G.map(g => [g, T.groups[g].name])) + `<div class="an-bars">${rows.map(r => `<div class="an-r"><span class="an-l">${esc(r.l)}</span><div class="an-st">${G.map(g => {
    const v = r.v[g]; return v < .0005 ? '' : mark('s-' + g + (v >= .09 ? ' an-w' : ''), `flex:${v}`, [r.l, T.groups[g].name, pct(v, v < .1 ? 1 : 0) + (r.x ? ` (${r.x})` : '')].join(' · '), v >= .09 ? pct(v) : '');
  }).join('')}</div></div>`).join('')}</div>`;
}

/** 꺾은선. pts = [{ x: 이름, v, t }] */
function line(pts, label) {
  const W = 520, H = 230, L = 40, R = 14, Tp = 16, B = 30, top = Math.ceil(Math.max(...pts.map(p => p.v)) * 10) / 10;
  const X = i => L + i / (pts.length - 1) * (W - L - R), Y = v => Tp + (1 - v / top) * (H - Tp - B), hi = pts.reduce((a, p, i) => p.v > pts[a].v ? i : a, 0);
  let g = ''; for (let v = 0; v <= top + .001; v += .1) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${pct(v)}</text>`;
  const step = (W - L - R) / (pts.length - 1);
  return `<svg class="an-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><g class="an-grid">${g}</g>${pts.map((p, i) => p.k ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(p.k)}</text>` : '').join('')}<polyline points="${pts.map((p, i) => X(i) + ',' + Y(p.v)).join(' ')}"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4"/><rect class="an-m" x="${X(i) - step / 2}" y="${Tp}" width="${step}" height="${H - Tp - B}" data-t="${esc(p.t)}"/>`).join('')}<text class="an-pk" x="${X(hi)}" y="${Y(pts[hi].v) - 10}" text-anchor="middle">${pct(pts[hi].v)}</text></svg>`;
}

/** 가설 번호 → { 그래프, 표 } */
function charts(R, T) {
  const c = T.chart, gn = g => T.groups[g].name, n = v => T.n(num(v));
  const skinS = { planet: 'whale', other: 'payer', mushroom: 'light', snowman: 'light', ship: 'light', volcano: 'light', default: 'unknown', dark: 'unknown' };
  const pairBars = (w, p, t) => bars([{ l: gn('whale'), bars: [{ v: w, s: 'whale', t: t(w) }] }, { l: c.nearPayer, bars: [{ v: p, s: 'payer', t: t(p) }] }]);
  const share = R['03_power_share'], col = k => Object.fromEntries(share.map(r => [r.grp, r[k]]));
  const gTable = (rows, first) => [[first, ...G.map(gn), c.people], ...rows.map(r => [r.l, ...G.map(g => pct(r.v[g], 1)), r.x])];
  const pos = R['04_power_position'].map(r => ({ l: c.pos[r.upto], v: r, x: n(r.people) })), lang = R['13_language'].map(r => ({ l: c.lang[r.lang], v: r, x: n(r.people) }));
  const crowd = (b, w) => R['09_crowded'].find(r => r.age_band === b && r.whales === w), conc = (b, q) => R['10_concentration'].find(r => r.age_band === b && r.quart === q), B6 = [1, 2, 3, 4, 5, 6];
  const mg = by(R['12_moved_by_group'], 'grp'), sp = by(R['08_shield_place'], 'grp');
  return {
    1: [bars(R['01_skin_level'].map(r => ({ l: c.skin[r.skin], bars: [{ v: r.exclusive, s: skinS[r.skin], t: r.exclusive.toFixed(1), x: n(r.people) }] })), { max: 10, keys: G.map(g => [g, gn(g)]) }),
      [[c.skinH, c.level, c.red, c.people], ...R['01_skin_level'].map(r => [c.skin[r.skin], r.exclusive.toFixed(1), pct(r.red_share), n(r.people)])]],
    2: [bars(R['02_planet_steps'].map(r => ({ l: c.tier(r.tier), bars: [{ v: r.at_least, s: 'whale', t: n(r.at_least) }] }))),
      [[c.tierH, c.atLeast, c.now, c.powerMid, c.posMid, c.known], ...R['02_planet_steps'].map(r => [c.tierOnly(r.tier), n(r.at_least), n(r.people), big(r.power_mid), c.rank(Math.round(r.pos_mid)), n(r.known)])]],
    3: [stack([{ l: c.sharePeople, v: col('people_share') }, { l: c.sharePower, v: col('power_share') }], T),
      [[c.group, c.sharePeople, c.sharePower, c.powerMid, c.people], ...G.map(g => { const r = by(share, 'grp')[g]; return [gn(g), pct(r.people_share, 1), pct(r.power_share, 1), big(r.power_mid), n(r.people)]; })]],
    4: [stack(pos, T), gTable(pos, c.posH)],
    5: [pairBars(R['05_fights'].whale * 100, R['05_fights'].payer * 100, v => v.toFixed(1)), [[c.group, c.kills], [gn('whale'), (R['05_fights'].whale * 100).toFixed(1)], [c.nearPayer, (R['05_fights'].payer * 100).toFixed(1)]]],
    6: [pairBars(R['06_officers'].whale, R['06_officers'].payer, v => pct(v)), [[c.group, c.officer], [gn('whale'), pct(R['06_officers'].whale, 1)], [c.nearPayer, pct(R['06_officers'].payer, 1)]]],
    7: [bars(R['07_cluster'].map(r => ({ l: c.whalesIn[r.whales], bars: [{ n: c.actual, v: r.actual, s: 'whale', t: num(r.actual) }, { n: c.random, v: r.random, s: 'unknown', t: num(r.random) }] })), { keys: [['whale', c.actual], ['unknown', c.random]] }),
      [[c.whalesH, c.actual, c.random], ...R['07_cluster'].map(r => [c.whalesIn[r.whales], num(r.actual), num(r.random)])]],
    9: [bars(B6.map(b => ({ l: c.age[b], bars: [0, 1, 2].map(w => ({ n: c.whaleN[w], v: crowd(b, w).people_mid, s: 'o' + w, t: num(crowd(b, w).people_mid), x: c.servers(crowd(b, w).servers) })) })), { keys: [0, 1, 2].map(w => ['o' + w, c.whaleN[w]]) }),
      [[c.ageH, ...c.whaleN], ...B6.map(b => [c.age[b], ...[0, 1, 2].map(w => `${num(crowd(b, w).people_mid)} (${c.servers(crowd(b, w).servers)})`)])]],
    10: [bars(B6.map(b => ({ l: c.age[b], bars: [[1, 'o0'], [4, 'o2']].map(([q, s]) => ({ n: c.conc[q], v: conc(b, q).people_mid, s, t: num(conc(b, q).people_mid), x: c.servers(conc(b, q).servers) })) })), { keys: [['o0', c.conc[1]], ['o2', c.conc[4]]] }),
      [[c.ageH, c.conc[1], c.conc[4]], ...B6.map(b => [c.age[b], ...[1, 4].map(q => `${num(conc(b, q).people_mid)} (${c.top5} ${pct(conc(b, q).top5)})`)])]],
    11: [line(R['11_moved'].map(r => ({ v: r.moved, k: r.quarter % 4 === 0 ? c.yearTick(r.quarter / 4) : '', t: `${c.quarter(r.quarter)} · ${pct(r.moved)} (${c.servers(r.servers)})` })), T.items[10].chart),
      [[c.ageH, c.moved, c.serversH], ...R['11_moved'].map(r => [c.quarter(r.quarter), pct(r.moved), num(r.servers)])]],
    12: [bars(['older_only', 'both_ways'].map(k => ({ l: c.count[k], bars: ['payer', 'light'].map(g => ({ n: gn(g), v: mg[g][k], s: g, t: pct(mg[g][k]), x: n(mg[g].people) })) })), { keys: [['payer', gn('payer')], ['light', gn('light')]] }),
      [[c.group, c.count.older_only, c.count.both_ways, c.people], ...G.map(g => [gn(g), pct(mg[g].older_only, 1), pct(mg[g].both_ways, 1), n(mg[g].people)])]],
    13: [stack(lang, T), gTable(lang, c.langH)],
    8: [bars(G.map(g => ({ l: gn(g), bars: [{ v: sp[g].shield, s: g, t: pct(sp[g].shield, 1), x: n(sp[g].people) }] })), { max: .1 }),
      [[c.group, c.shield, c.dist, c.people], ...G.map(g => [gn(g), pct(sp[g].shield, 1), num(sp[g].dist), n(sp[g].people)])]],
  };
}

const table = t => `<div class="an-tw"><table><thead><tr>${t[0].map((h, i) => `<th${i ? '' : ' class="t"'}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map((v, i) => `<td${i ? '' : ' class="t"'}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export async function render(main, lang, alive) {
  const [R, raw] = await load(lang === 'ko' ? 'ko' : 'en');
  if (!alive()) return;
  // 언어마다 모양이 다른 문구는 "{n}명" 같은 틀로 적어 두고 여기서 함수로 바꾼다
  const c = raw.chart, put = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m), rom = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const T = { ...raw, n: n => put(raw.n, { n }), million: v => put(raw.million, { man: Math.round(v / 1e4), m: (v / 1e6).toFixed(2) }), years: y => put(raw.years, { y: Math.round(y) }),
    chart: { ...c, tier: t => put(t < 6 ? c.tier : c.tierOnly, { t: rom[t] }), tierOnly: t => put(c.tierOnly, { t: rom[t] }), rank: n => put(c.rank, { n }), servers: n => put(c.servers, { n: num(n) }), yearTick: y => put(c.yearTick, { y }),
      quarter: q => q ? put(q === 14 ? c.monthsUp : c.months, { a: q * 3, b: q * 3 + 3 }) : put(c.months, { a: 0, b: 3 }) } };
  const F = facts(R, T), t = s => esc(s).replace(/\{(\w+)\}/g, (m, k) => k in F ? `<b>${esc(F[k])}</b>` : m).replace(/%(<\/b>)?(?=[가-힣])/g, '%$1\u2060'), C = charts(R, T), L = T.label;
  const badge = v => `<span class="an-v v-${v}">${{ yes: '✓', no: '✕', part: '△', hold: '?' }[v]} ${esc(T.verdict[v])}</span>`;
  const skin = id => `<img src="data/img/skin_icon_${id}.png" alt="" loading="lazy">`;
  main.innerHTML = `<section class="hero"><h1>${esc(T.title)}</h1><p>${t(T.lead)}</p><dl class="stats">${T.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(put(v, F))}</dd></div>`).join('')}</dl></section>
  <section class="card"><h2>${esc(L.summary)}</h2><ol class="an-sum">${T.summary.map(s => `<li>${t(s)}</li>`).join('')}</ol></section>
  <section class="card"><h2>${esc(L.groups)}</h2><p class="sub">${t(T.groupNote)}</p><div class="an-gr">${G.map(g => `<div class="an-gc"><div class="an-sk">${SKINS[g].map(skin).join('')}</div><h3><i class="s-${g}"></i>${esc(T.groups[g].name)}</h3><p>${esc(T.groups[g].desc)}</p><b>${pct(by(R['03_power_share'], 'grp')[g].people_share, 1)}</b></div>`).join('')}</div></section>
  <section class="card"><h2>${esc(L.index)}</h2><div class="an-ix">${T.items.map((h, i) => `<a href="#/analysis/${i + 1}"><span class="no">${i + 1}</span><span>${esc(h.title)}</span>${badge(h.verdict)}</a>`).join('')}</div></section>
  ${T.sections.map(s => `<h2 class="an-sec">${esc(s.name)}</h2>${s.items.map(i => { const h = T.items[i - 1]; return `<article class="card an-h" id="h${i}"><header><span class="an-no">${esc(L.hypo)} ${i}</span>${badge(h.verdict)}<h3>${esc(h.title)}</h3></header>
    <div class="an-2"><figure><figcaption>${esc(h.chart)}</figcaption>${C[i][0]}</figure><div class="an-tx"><h4>${esc(L.result)}</h4><p>${t(h.result)}</p><div class="an-in"><h4>${esc(L.insight)}</h4><p>${t(h.insight)}</p></div><h4>${esc(L.caution)}</h4><p class="an-ca">${t(h.caution)}</p></div></div>
    <details><summary>${esc(L.table)}</summary>${table(C[i][1])}</details><details data-sql="${h.sql.join(',')}"><summary>${esc(L.sql)}</summary></details></article>`; }).join('')}`).join('')}
  <h2 class="an-sec">${esc(L.ideas)}</h2><p class="sub an-sb">${esc(T.ideasNote)}</p><div class="an-id">${T.ideas.map((d, i) => `<section class="card"><span class="an-no">${esc(L.idea)} ${i + 1}</span><h3>${esc(d.title)}</h3><dl><dt>${esc(L.why)}</dt><dd>${t(d.why)} ${d.from.map(n => `<a href="#/analysis/${n}">${esc(L.hypo)} ${n}</a>`).join(', ')}</dd><dt>${esc(L.what)}</dt><dd>${t(d.what)}</dd><dt>${esc(L.check)}</dt><dd>${t(d.check)}</dd></dl></section>`).join('')}</div>
  <section class="card an-me"><h2>${esc(L.method)}</h2><ul>${T.method.map(s => `<li>${t(s)}</li>`).join('')}</ul><h2>${esc(L.next)}</h2><ul>${T.next.map(s => `<li>${t(s)}</li>`).join('')}</ul></section><div class="an-tip" hidden></div>`;

  // SQL 은 펼칠 때 파일을 읽어 보여 준다
  main.querySelectorAll('[data-sql]').forEach(d => d.ontoggle = async () => {
    if (!d.open || d.querySelector('pre')) return;
    const q = await Promise.all(d.dataset.sql.split(',').map(f => get(`sql/${f}.sql`))).catch(() => null);
    if (!d.querySelector('pre')) d.insertAdjacentHTML('beforeend', q ? `<pre>${esc(q.join('\n'))}</pre>` : `<p class="sub">${esc(L.sqlFail)}</p>`);
  });
  // 막대에 올리거나 누르면 값을 보여 준다
  const tip = main.querySelector('.an-tip'), show = e => {
    const m = e.target.closest?.('.an-m'); tip.hidden = !m; if (!m) return;
    tip.textContent = m.dataset.t; tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, e.clientX + 12)) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
  };
  main.onpointermove = main.onpointerdown = show; main.onpointerleave = () => { tip.hidden = true; };
  // 이미 보고 있는 가설을 다시 눌러도 그 자리로 간다
  main.onclick = e => { const a = e.target.closest('a[href^="#/analysis/"]'); if (a && a.getAttribute('href') === location.hash) jump(a.hash.split('/')[2]); };
}
addEventListener('scroll', () => { const t = document.querySelector('.an-tip'); if (t) t.hidden = true; }, { passive: true });

export const jump = n => document.getElementById('h' + n)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
