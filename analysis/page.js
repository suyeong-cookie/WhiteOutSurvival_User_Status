// '데이터 분석' 탭. 숫자는 report.json(build.py 가 계산), 글은 text.<언어>.json 에 둔다.
// 글 속의 {이름} 자리는 아래 facts() 가 계산 결과로 채우므로 글과 그래프의 숫자가 어긋나지 않는다.
const HERE = new URL('.', import.meta.url).href;
const get = f => fetch(HERE + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return f.endsWith('.json') ? r.json() : r.text(); });
const esc = v => String(v ?? '').replace(/NaN/g, '–').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// 주마다 데이터가 달라 어떤 줄(예: 어느 언어)이 빠질 수 있다. 빠진 값은 오류 대신 '–' 로 보이게 감싼다
const NONE = new Proxy(function () { }, { get: (o, k) => k === Symbol.toPrimitive ? () => NaN : NONE, apply: () => NONE });
const safe = v => v == null ? NONE : typeof v !== 'object' ? v : new Proxy(v, { get(o, k) { const x = o[k]; return typeof x === 'function' ? (...a) => safe(x.apply(o, a)) : safe(x); } });
const G = ['whale', 'payer', 'light', 'unknown'];
const SKINS = { whale: [6000220, 6000470, 6000500], payer: [6000570, 6000590, 6000310], light: [6000200, 6000390, 6000120, 6000420], unknown: [6000010, 6000017, 6000030] };

let ready, topic = '';  // topic: 지금 보고 있는 주제
const load = lang => ready ??= Promise.all([get('report.json'), get(`text.${lang}.json`).catch(() => get('text.en.json')), new Promise((ok, no) => {
  const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: HERE + 'page.css', onload: ok, onerror: no }); document.head.append(l);
})]).catch(e => { ready = null; throw e; });

const pct = (v, d = 0) => (v * 100).toFixed(d) + '%';
const num = v => Math.round(v).toLocaleString('en-US');
const big = v => v >= 1e9 ? (v / 1e9).toFixed(v >= 1e10 ? 1 : 2) + 'B' : (v / 1e6).toFixed(0) + 'M';
const by = (rows, key) => safe(Object.fromEntries(rows.map(r => [r[key], r])));

/** 글에 넣을 숫자 */
function facts(R, T) {
  const F = rawFacts(safe(R), T);
  for (const k in F) if (typeof F[k] === 'number' ? isNaN(F[k]) : String(F[k]).includes('NaN')) F[k] = '–';
  return F;
}
function rawFacts(R, T) {
  const o = R['00_overview'][0], sk = by(R['01_skin_level'], 'skin'), st = R['02_planet_steps'], sh = by(R['03_power_share'], 'grp');
  const t1 = R['04_power_position'][0], t10 = R['04_top10'][0], gap = by(R['04_gear_gap'].filter(r => r.band === 2), 'grp');
  const f = R['05_fights'], h = R['06_officers'], cl = by(R['07_cluster'], 'whales'), cr = (b, w) => R['09_crowded'].find(r => r.age_band === b && r.whales === w).people_mid;
  const cc = (b, q) => R['10_concentration'].find(r => r.age_band === b && r.quart === q).people_mid, mv = R['11_moved'], peak = mv.reduce((a, b) => b.moved > a.moved ? b : a);
  const mg = by(R['12_moved_by_group'], 'grp'), la = by(R['13_language'], 'lang'), sp = by(R['08_shield_place'], 'grp');
  const stay = by(R['14_leave_when'], 'day'), stop = by(R['15_leave_level'], 'lo'), ck = (t, m) => R['00_gone_check'].find(r => r.tracked === t && r.onmap === m), ph = by(R['18_photo_all'], 'plain'), lg = by(R['19_leave_language'], 'lang');
  const tr = R['21_transfer'], add = k => tr.reduce((a, r) => a + r[k], 0), gp = (f, t) => R['22_alliance_gap'].find(r => r.only_full === f && r.age_band === 4 && r.third === t).people_mid;
  const pt = v => Math.abs(v * 100).toFixed(0), am = R['16_alliance_mid'], al = R['16_alliance_low'], of = R['17_officer_leave'], pp = R['18_photo_pair'], mi = R['20_moved_leave'];
  const one = v => v.toFixed(1), sum = (k, col) => R[k].reduce((a, r) => a + r[col], 0);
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
    v_n: num(stay[7].people), s7: pct(stay[7].stay), s30: pct(stay[30].stay), s60: pct(stay[60].stay), s360: pct(stay[360].stay), s_early: pct((1 - stay[60].stay) / stay[60].gone),
    q10: pct(stop[10].stop_rate), q15: pct(stop[15].stop_rate), q20: pct(stop[20].stop_rate), q30: pct(stop[30].stop_rate),
    a_mid: pct(am.mid), a_mt: pct(am.top), a_low: pct(al.low), a_lt: pct(al.top), r_o: pct(of.officer), r_m: pct(of.member), r_lo: pt(of.lo), r_hi: pt(of.hi),
    ph_p: pct(ph[1].gone), ph_c: pct(ph[0].gone), pp_p: pct(pp.plain), pp_c: pct(pp.custom), pp_lo: pt(pp.lo), pp_hi: pt(pp.hi),
    l_es: pct(lg.es.gone), l_en: pct(lg.en.gone), l_ru: pct(lg.ru.gone), l_ko: pct(lg.ko.gone), l_kn: num(lg.ko.people), mv_m: pct(mi.moved), mv_n: pct(mi.native), mv_lo: pt(mi.hi), mv_hi: pt(mi.lo),
    tr_n: num(add('moved')), tr_top: num(tr[0].moved + tr[1].moved), tr_q1: pct(tr[0].share), tr_q4: pct(tr[3].share, 1), tr_new: num(add('to_newer')), tr_pw: pct(add('moved_power') / add('power')),
    g_lo: num(gp(0, 1)), g_hi: num(gp(0, 3)), gf_lo: num(gp(1, 1)), gf_hi: num(gp(1, 3)), gf_n: num(R['22_alliance_gap'].reduce((a, r) => a + r.only_full * r.servers, 0)),
    ck_off: pct(ck(1, 0).idle7), ck_on: pct(ck(1, 1).idle7), ck_oth: pct(ck(0, 0).idle7), ck_on_n: num(ck(0, 0).people),
    e_n: num(sum('01_skin_level', 'people')), sh_n: num(sum('08_shield_place', 'people')), cr_n: num(sum('09_crowded', 'servers')), cc_n: num(sum('10_concentration', 'servers')), mv_sn: num(sum('11_moved', 'servers')),
    mg_n: num(mg.payer.people + mg.light.people), la_n: num(sum('13_language', 'people')), lg_n: num(sum('19_leave_language', 'people')), a_n: num(am.pairs + al.pairs), r_n: num(of.pairs), mv_p: num(mi.pairs), tr_act: num(add('people')),
    gap_n: num(R['22_alliance_gap'].reduce((a, r) => a + (r.only_full ? 0 : r.servers), 0)), ro_s: num(R['00_roster'][0].servers), ro_p: num(R['00_roster'][0].people),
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
    const v = r.v[g]; return v < .0005 ? '' : mark('s-' + g + (v >= .1 ? ' an-w' : ''), `flex:${v}`, [r.l, T.groups[g].name, pct(v, v < .1 ? 1 : 0) + (r.x ? ` (${r.x})` : '')].join(' · '), v >= .1 ? pct(v) : '');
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
  R = safe(R);
  const c = T.chart, gn = g => T.groups[g].name, n = v => T.n(num(v));
  const skinS = { planet: 'whale', other: 'payer', mushroom: 'light', snowman: 'light', ship: 'light', volcano: 'light', default: 'unknown', dark: 'unknown' };
  const pairBars = (w, p, t) => bars([{ l: gn('whale'), bars: [{ v: w, s: 'whale', t: t(w) }] }, { l: c.nearPayer, bars: [{ v: p, s: 'payer', t: t(p) }] }]);
  const share = R['03_power_share'], col = k => Object.fromEntries(share.map(r => [r.grp, r[k]]));
  const gTable = (rows, first) => [[first, ...G.map(gn), c.people], ...rows.map(r => [r.l, ...G.map(g => pct(r.v[g], 1)), r.x])];
  const pos = R['04_power_position'].map(r => ({ l: c.pos[r.upto], v: r, x: n(r.people) })), lang = R['13_language'].map(r => ({ l: c.lang[r.lang], v: r, x: n(r.people) }));
  const crowd = (b, w) => R['09_crowded'].find(r => r.age_band === b && r.whales === w), conc = (b, q) => R['10_concentration'].find(r => r.age_band === b && r.quart === q), B6 = [1, 2, 3, 4, 5, 6];
  const mg = by(R['12_moved_by_group'], 'grp'), sp = by(R['08_shield_place'], 'grp');
  // 이탈 비교는 진한 막대가 대상, 옅은 막대가 비교한 유저다
  const al = R['16_alliance_low'], am = R['16_alliance_mid'], of = R['17_officer_leave'], pp = R['18_photo_pair'], ph = by(R['18_photo_all'], 'plain'), mi = R['20_moved_leave'];
  const gap = (f, b, t) => R['22_alliance_gap'].find(r => r.only_full === f && r.age_band === b && r.third === t), gapRows = [4, 5, 6].flatMap(b => [0, 1].map(f => [f, b, (f ? c.gapFull : c.gapAll)(c.age[b])]));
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
    14: [bars(R['14_leave_when'].map(r => ({ l: c.day(r.day), bars: [{ v: r.stay, s: 'o1', t: pct(r.stay) }] })), { max: 1 }),
      [[c.stayH, c.stay, c.kingdom(3730), c.kingdom(3713), c.people], ...R['14_leave_when'].map(r => [c.day(r.day), pct(r.stay, 1), pct(r.stay_3730, 1), pct(r.stay_3713, 1), n(r.people)])]],
    15: [bars(R['15_leave_level'].map(r => ({ l: c.fur[r.lo], bars: [{ v: r.stop_rate, s: 'o1', t: pct(r.stop_rate, r.stop_rate < .01 ? 1 : 0), x: n(r.reached) }] }))),
      [[c.furH, c.left, c.kingdom(3730), c.kingdom(3713), c.reached, c.stopped], ...R['15_leave_level'].map(r => [c.fur[r.lo], pct(r.stop_rate, 1), pct(r.rate_3730, 1), pct(r.rate_3713, 1), n(r.reached), n(r.stopped)])]],
    16: [bars([[c.low, al.low, al.top, al.pairs], [c.mid, am.mid, am.top, am.pairs]].map(([l, x, y, m]) => ({ l, bars: [{ v: x, s: 'o2', t: pct(x), x: n(m) }, { n: c.top, v: y, s: 'o0', t: pct(y) }] })), { keys: [['o2', `${c.low}, ${c.mid}`], ['o0', c.top]] }),
      [[c.group, c.left, c.top, c.pairs], [c.low, pct(al.low, 1), pct(al.top, 1), n(al.pairs)], [c.mid, pct(am.mid, 1), pct(am.top, 1), n(am.pairs)]]],
    17: [bars([{ l: c.officerR4, bars: [{ v: of.officer, s: 'o2', t: pct(of.officer), x: n(of.pairs) }] }, { l: c.memberR3, bars: [{ v: of.member, s: 'o0', t: pct(of.member) }] }], { max: .2 }),
      [[c.group, c.left, c.pairs], [c.officerR4, pct(of.officer, 1), n(of.pairs)], [c.memberR3, pct(of.member, 1), n(of.pairs)]]],
    18: [bars([[c.all, ph[1].gone, ph[0].gone, ph[1].people], [c.matched, pp.plain, pp.custom, pp.pairs]].map(([l, x, y, m]) => ({ l, bars: [{ n: c.plain, v: x, s: 'o2', t: pct(x), x: n(m) }, { n: c.custom, v: y, s: 'o0', t: pct(y) }] })), { keys: [['o2', c.plain], ['o0', c.custom]] }),
      [[c.group, c.plain, c.custom], [c.all, `${pct(ph[1].gone, 1)} (${n(ph[1].people)})`, `${pct(ph[0].gone, 1)} (${n(ph[0].people)})`], [c.matched, `${pct(pp.plain, 1)} (${n(pp.pairs)})`, pct(pp.custom, 1)]]],
    19: [bars(R['19_leave_language'].map(r => ({ l: c.lang[r.lang], bars: [{ v: r.gone, s: 'o1', t: pct(r.gone), x: n(r.people) }] })), { max: 1 }),
      [[c.langH, c.left, c.kingdom(3730), c.kingdom(3713), c.people], ...R['19_leave_language'].map(r => [c.lang[r.lang], pct(r.gone, 1), pct(r.gone_3730, 1), pct(r.gone_3713, 1), n(r.people)])]],
    20: [bars([{ l: c.movedIn, bars: [{ v: mi.moved, s: 'o2', t: pct(mi.moved), x: n(mi.pairs) }] }, { l: c.native, bars: [{ v: mi.native, s: 'o0', t: pct(mi.native) }] }]),
      [[c.group, c.left, c.pairs], [c.movedIn, pct(mi.moved, 1), n(mi.pairs)], [c.native, pct(mi.native, 1), n(mi.pairs)]]],
    21: [bars(R['21_transfer'].map(r => ({ l: c.quart[r.quart], bars: [{ v: r.share, s: 'o1', t: pct(r.share, r.share < .01 ? 1 : 0), x: `${num(r.moved)}/${num(r.people)}` }] }))),
      [[c.quartH, c.movedShare, c.movedN, c.newer, c.people], ...R['21_transfer'].map(r => [c.quart[r.quart], pct(r.share, 1), n(r.moved), n(r.to_newer), n(r.people)])]],
    22: [bars(gapRows.map(([f, b, l]) => ({ l, bars: [[1, 'o0', c.gapLow], [3, 'o2', c.gapHigh]].map(([t, s, m]) => ({ n: m, v: gap(f, b, t).people_mid, s, t: num(gap(f, b, t).people_mid), x: c.servers(gap(f, b, t).servers) })) })), { keys: [['o0', c.gapLow], ['o2', c.gapHigh]] }),
      [[c.gapH, c.gapLow, c.gapHigh], ...[...[1, 2, 3].map(b => [0, b, c.gapAll(c.age[b])]), ...gapRows].map(([f, b, l]) => [l, ...[1, 3].map(t => `${num(gap(f, b, t).people_mid)} (${c.servers(gap(f, b, t).servers)})`)])]],
    8: [bars(G.map(g => ({ l: gn(g), bars: [{ v: sp[g].shield, s: g, t: pct(sp[g].shield, 1), x: n(sp[g].people) }] })), { max: .1 }),
      [[c.group, c.shield, c.dist, c.people], ...G.map(g => [gn(g), pct(sp[g].shield, 1), num(sp[g].dist), n(sp[g].people)])]],
  };
}

const table = t => `<div class="an-tw"><table><thead><tr>${t[0].map((h, i) => `<th${i ? '' : ' class="t"'}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.slice(1).map(r => `<tr>${r.map((v, i) => `<td${i ? '' : ' class="t"'}>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export async function render(main, lang, alive) {
  const [R, raw] = await load(lang);
  if (!alive()) return;
  // 언어마다 모양이 다른 문구는 "{n}명" 같은 틀로 적어 두고 여기서 함수로 바꾼다
  const c = raw.chart, put = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m), rom = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const T = { ...raw, n: n => put(raw.n, { n }), million: v => put(raw.million, { man: Math.round(v / 1e4), m: (v / 1e6).toFixed(2) }), years: y => put(raw.years, { y: Math.round(y) }),
    chart: { ...c, tier: t => put(t < 6 ? c.tier : c.tierOnly, { t: rom[t] }), tierOnly: t => put(c.tierOnly, { t: rom[t] }), rank: n => put(c.rank, { n }), servers: n => put(c.servers, { n: num(n) }), yearTick: y => put(c.yearTick, { y }),
      day: d => put(c.day, { d }), kingdom: k => put(c.kingdom, { k }), gapAll: a => put(c.gapAll, { a }), gapFull: a => put(c.gapFull, { a }),
      quarter: q => q ? put(q === 14 ? c.monthsUp : c.months, { a: q * 3, b: q * 3 + 3 }) : put(c.months, { a: 0, b: 3 }) } };
  const fill = (s, F) => esc(s).replace(/\{(\w+)\}/g, (m, k) => k in F ? `<b>${esc(F[k])}</b>` : m).replace(/%(<\/b>)?(?=[가-힣])/g, '%$1\u2060');
  const F = facts(R, T), t = s => fill(s, F), C = charts(R, T), L = T.label;
  const badge = v => `<span class="an-v v-${v}">${{ yes: '✓', no: '✕', part: '△', hold: '?' }[v]} ${esc(T.verdict[v])}</span>`;
  const skin = id => `<img src="data/img/skin_icon_${id}.png" alt="" loading="lazy">`;
  const row = (k, v) => `<dt>${esc(L[k])}</dt><dd>${t(v)}</dd>`, link = i => `<a href="#/analysis/${i}">${esc(L.hypo)} ${i}</a>`;
  // 주제마다 맨 위에 분석 방법을 짧게 설명한다. 과금 유저는 네 묶음, 나머지는 세 단계로 보여 준다
  const intro = p => `<section class="card an-how"><h2>${esc(p.head)}</h2>${p.steps ? `<ol class="an-st3">${p.steps.map(([h, x]) => `<li><h3>${esc(h)}</h3><p>${t(x)}</p></li>`).join('')}</ol>` : `<div class="an-gr">${G.map(g => `<div class="an-gc"><div class="an-sk">${SKINS[g].map(skin).join('')}</div><h3><i class="s-${g}"></i>${esc(T.groups[g].name)}</h3><p>${esc(T.groups[g].desc)}</p><b>${pct(by(R['03_power_share'], 'grp')[g].people_share, 1)}</b></div>`).join('')}</div>`}${p.note ? `<p class="sub">${t(p.note)}</p>` : ''}</section>`;
  // 카드에는 결론, 이유, 방법, 근거, 인사이트만 보이고 자세한 설명과 표, SQL 은 접어 둔다
  const card = i => { const h = T.items[i - 1]; return `<article class="card an-h" id="h${i}"><header><span class="an-no">${esc(L.hypo)} ${i}</span>${badge(h.verdict)}<h3>${esc(h.title)}</h3></header><p class="an-key">${t(h.key)}</p>
    <div class="an-2"><figure><figcaption>${esc(h.chart)}</figcaption>${C[i][0]}</figure><dl class="an-dl">${['why', 'how', 'base', 'insight'].map(k => `<div class="an-${k}">${row(k, h[k])}</div>`).join('')}</dl></div>
    <div class="an-more"><details><summary>${esc(L.more)}</summary><p>${t(h.result)}</p><p>${t(h.caution)}</p></details><details><summary>${esc(L.table)}</summary>${table(C[i][1])}</details><details data-sql="${h.sql.join(',')}"><summary>${esc(L.sql)}</summary></details></div></article>`; };
  main.innerHTML = `<section class="hero"><h1>${esc(T.title)}</h1><p>${t(T.lead)}</p><p class="an-wk">🔄 ${esc(L.weekly)}</p><dl class="stats">${T.stats.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(put(v, F))}</dd></div>`).join('')}</dl></section>
  <section class="card"><h2>${esc(L.top)}</h2><div class="an-top">${T.top.map(([v, x, i]) => `<a href="#/analysis/${i}"><b>${esc(put(v, F))}</b><span>${esc(x)}</span></a>`).join('')}</div>
    <details class="an-all"><summary>${esc(put(L.index, F))}</summary><div class="an-ix">${T.items.map((h, i) => `<a href="#/analysis/${i + 1}"><span class="no">${i + 1}</span><span>${esc(h.title)}</span>${badge(h.verdict)}</a>`).join('')}</div></details></section>
  <div class="an-tabs" role="tablist" aria-label="${esc(L.topics)}">${T.topics.map(p => `<button role="tab" id="t-${p.id}" aria-controls="p-${p.id}" data-go="${p.id}">${esc(p.name)} <small>${p.items.length}</small></button>`).join('')}<button role="tab" id="t-past" aria-controls="p-past" data-go="past">🗂 ${esc(L.past)}</button></div>
  ${T.topics.map((p, i) => { const next = T.topics[i + 1]; return `<div class="an-p" role="tabpanel" id="p-${p.id}" aria-labelledby="t-${p.id}">${intro(p)}${p.items.map(card).join('')}${next ? `<button class="btn an-nx" data-go="${next.id}" data-up>${esc(L.next)}: ${esc(next.name)} →</button>` : ''}</div>`; }).join('')}
  <div class="an-p" role="tabpanel" id="p-past" aria-labelledby="t-past" hidden><section class="card"><h2>${esc(L.past)}</h2><p class="sub">${esc(L.pastNote)}</p><div class="an-past"></div></section></div>
  <h2 class="an-sec">${esc(L.ideas)}</h2><p class="sub an-sb">${esc(T.ideasNote)}</p><div class="an-id">${T.ideas.map((d, i) => `<section class="card"><span class="an-no">${esc(L.idea)} ${i + 1}</span><h3>${esc(d.title)}</h3><p>${t(d.what)}</p><details><summary>${esc(L.ideaMore)}</summary><dl><dt>${esc(L.reason)}</dt><dd>${t(d.why)} ${d.from.map(link).join(', ')}</dd><dt>${esc(L.check)}</dt><dd>${t(d.check)}</dd></dl></details></section>`).join('')}</div>
  <section class="card an-me"><details><summary>${esc(L.method)}</summary><ul>${T.method.map(x => `<li>${t(x)}</li>`).join('')}</ul></details><details><summary>${esc(L.todo)}</summary><ul>${T.next.map(x => `<li>${t(x)}</li>`).join('')}</ul></details></section><div class="an-tip" hidden></div>`;
  // 지난 기록: 주마다 접어 두고, 펼칠 때 그 주의 결과를 읽어 가설별 핵심 결과만 보여 준다
  const past = main.querySelector('.an-past');
  get('history/index.json').then(days => {
    past.innerHTML = days.map(d => `<details data-day="${esc(d)}"><summary>${esc(d)}</summary></details>`).join('');
    past.querySelectorAll('details').forEach(d => d.ontoggle = async () => {
      if (!d.open || d.querySelector('ol, p')) return;
      let html;
      try { const P = await get(`history/${d.dataset.day}.json`), PF = facts(P, T); html = `<ol class="an-pl">${T.items.map((h, i) => `<li><b>${esc(L.hypo)} ${i + 1}. ${esc(h.title)}</b><span>${fill(h.key, PF)}</span></li>`).join('')}</ol>`; }
      catch { html = `<p class="sub">${esc(L.pastFail)}</p>`; }
      if (!d.querySelector('ol, p')) d.insertAdjacentHTML('beforeend', html);
    });
    if (topic === 'past') openTopic('past');
  }).catch(() => { past.innerHTML = `<p class="sub">${esc(L.pastFail)}</p>`; });
  openTopic(topic && (topic === 'past' || T.topics.some(p => p.id === topic)) ? topic : T.topics[0].id);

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
  main.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { openTopic(g.dataset.go); if ('up' in g.dataset) document.querySelector('.an-tabs').scrollIntoView({ block: 'start' }); return; }
    const a = e.target.closest('a[href^="#/analysis/"]'); if (a && a.getAttribute('href') === location.hash) jump(a.hash.split('/')[2]); };
}
addEventListener('scroll', () => { const t = document.querySelector('.an-tip'); if (t) t.hidden = true; }, { passive: true });

/** 고른 주제만 보여 준다 */
function openTopic(id) {
  topic = id;
  document.querySelectorAll('.an-p').forEach(p => { p.hidden = p.id !== 'p-' + id; });
  document.querySelectorAll('.an-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.go === id));
  const first = id === 'past' && document.querySelector('.an-past details'); // 처음 열면 가장 최근 주를 펼친다
  if (first && !first.dataset.seen) { first.dataset.seen = 1; first.open = true; }
}

/** 가설 n 이 있는 주제를 열고 그 자리로 간다 */
export function jump(n) {
  const h = document.getElementById('h' + n); if (!h) return;
  openTopic(h.closest('.an-p').id.slice(2));
  h.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}
