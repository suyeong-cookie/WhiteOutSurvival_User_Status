'use strict';
const $ = s => document.querySelector(s), main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const isNum = v => typeof v === 'number' && isFinite(v);
function fmt(v) {
  if (!isNum(v)) return v == null || v === '' ? '–' : esc(v);
  const n = Math.abs(v);
  for (const [u, s] of [[1e12, '조'], [1e8, '억'], [1e4, '만']])
    if (n >= u) { const x = v / u, a = Math.abs(x); return (a >= 1000 ? Math.round(x).toLocaleString() : x.toFixed(a >= 100 ? 0 : a >= 10 ? 1 : 2)) + s; }
  return Number.isInteger(v) ? v.toLocaleString() : v.toFixed(1);
}
const when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
const furnace = n => !isNum(n) ? '–' : n >= 35 ? `${n} (FC${Math.floor((n - 30) / 5)})` : String(n);
const stage = n => { n %= 10000; return n > 0 ? `${Math.ceil(n / 10)}-${(n - 1) % 10 + 1}` : '–'; };

// ── 이름표 ──────────────────────────────
const BOARD = {
  personal_power: '전투력', kills: '처치', migrant_score: '이민 점수', labyrinth: '지심 탐험', building_power: '건물 전투력',
  troop_power: '부대 전투력', single_hero: '최강 영웅 전투력', hero_total: '영웅 총 전투력', chief_gear: '영주 장비 전투력',
  chief_charm: '영주 보석 전투력', research_power: '과학 기술 전투력', pet_power: '펫 전투력', master_power: '전문가 전투력',
  rebel_conquest: '탐험 단계', island_prosperity: '섬 번영도', furnace: '용광로 레벨',
  land_of_heroes: '영웅의 땅', cave_of_monsters: '야수 동굴', charm_mine: '보석 광갱', research_center: '지하 연구소', gear_forge: '장비 용광로', gaia_heart: '대지의 중심',
};
const STAGE = ['land_of_heroes', 'cave_of_monsters', 'charm_mine', 'research_center', 'gear_forge', 'gaia_heart'];
const score = (b, v) => STAGE.includes(b) ? stage(v) : b === 'furnace' ? furnace(v) : fmt(v);
// 왕국 지표: [필드, 이름, 종류] bar=클수록 우세, text=우열 없음
const KSTAT = [
  ['power', '총전투력', 'bar'], ['avg_power', '평균 전투력', 'bar'], ['power_gain_7d', '7일 전투력 변화', 'bar'], ['alliance_power', '연맹 전투력', 'bar'],
  ['kills', '처치', 'bar'], ['alliance_kills', '연맹 처치', 'bar'], ['hero_total', '영웅 총 전투력', 'bar'], ['hero_power', '최강 영웅 전투력', 'bar'],
  ['chief_gear_power', '영주 장비', 'bar'], ['chief_charm_power', '영주 보석', 'bar'], ['troop_power', '부대 전투력', 'bar'], ['pet_power', '펫', 'bar'],
  ['research_power', '과학 기술', 'bar'], ['building_power', '건물', 'bar'], ['master_power', '전문가', 'bar'], ['island_prosperity', '섬 번영도', 'bar'],
  ['migrant_score', '이민 점수', 'bar'], ['labyrinth', '지심 탐험', 'bar'], ['player_count', '플레이어', 'bar'], ['active_players', '맵 인원', 'bar'],
  ['active_7d', '7일 활동 인원', 'bar'], ['tc_pushers_7d', '7일간 용광로 올린 인원', 'bar'], ['alliance_count', '연맹 수', 'text'], ['age_days', '왕국 나이(일)', 'text'], ['health', '건강도', 'text'],
];
const KNAME = Object.fromEntries(KSTAT.map(([k, n]) => [k, n]));
const TROOP = { infantry: '보병', lancer: '창병', marksman: '궁병' };
const HERO = { Magnus: '마그누스', Gregory: '그레고리', Xura: '쇠라', Freya: '프레야', Blanchette: '블랑쉬', Jeronimo: '제로니모', Hector: '헥터', Reina: '레이나', Lynn: '린', Gwen: '그웬', Wayne: '웨인', Renee: '르네', Norah: '노라', Alonso: '알론소', Flint: '플린트', Mia: '미아', Molly: '몰리', Natalia: '나탈리아', Logan: '로건', Philly: '필리', Edith: '에디스', Gordon: '고든', Bradley: '브래들리' };
const GEAR = { helmet: '투구', gloves: '장갑', armor: '갑옷', boots: '신발' };
const FSTATE = { protected: '보호 중', vulnerable: '공격 가능', capturing: '점령 중', unoccupied: '빈 시설', locked: '잠김' };

// ── 그림 ────────────────────────────────
const AVA = 'https://gof-formal-avatar.akamaized.net/avatar/';
const PERSON = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#9db4c9"/><circle cx="20" cy="15" r="7" fill="#e8f0f7"/><path d="M6 40c0-10 6-15 14-15s14 5 14 15z" fill="#e8f0f7"/></svg>');
const FLAG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#9db4c9"/><path d="M11 8h18v17l-9 8-9-8z" fill="#e8f0f7"/></svg>');
const pic = u => !u ? '' : u.startsWith(AVA) ? u : u.startsWith('https://gof-') ? u : /\.png$/.test(u) && /whiteoutstats|^\//.test(u) ? 'data/img/' + u.split('/').pop() : /^\d{4}\//.test(u) ? AVA + u : '';
const img = (u, c, dflt) => `<img class="pic ${c || ''}" src="${esc(pic(u) || dflt)}" data-d="${esc(dflt)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
const face = (u, c) => img(u, c, PERSON), flag = (u, c) => img(u, c, FLAG);
document.addEventListener('error', e => {
  const i = e.target;
  if (i.tagName === 'IMG' && i.dataset.d && i.src !== i.dataset.d) i.src = i.dataset.d;
  else if (i.tagName === 'image') i.remove();
}, true);

// ── 데이터 ──────────────────────────────
const cache = {};
const get = p => cache[p] ??= fetch('data/' + p, { cache: 'no-cache' }).then(r => { if (r.status === 404) return null; if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); }).catch(e => { delete cache[p]; throw e; });

let kingdomsP;
const kingdoms = () => kingdomsP ??= get('summary.json').then(s => {
  const list = (s?.rows || []).map(r => Object.fromEntries(s.fields.map((f, i) => [f, r[i]])));
  list.sort((a, b) => (b.power || 0) - (a.power || 0)).forEach((k, i) => { k.rank = i + 1; k.kid = String(k.kid); });
  return { list, by: Object.fromEntries(list.map(k => [k.kid, k])), at: s?.fetched_at };
}).catch(e => { kingdomsP = null; throw e; });

const worlds = {};
const world = kid => worlds[kid] ??= loadWorld(kid).catch(e => { delete worlds[kid]; throw e; });
async function loadWorld(kid) {
  const [K, index] = await Promise.all([kingdoms(), get('index.json')]);
  const tracked = !!index?.servers.some(s => s.kid === kid);
  const W = { kid, tracked, s: { ...K.by[kid] }, boards: {}, alliances: [], al: {}, by: {}, fs: [], at: K.at };
  const person = (c, o) => c ? Object.assign(W.by[c] ??= { c, ranks: {} }, Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ''))) : null;
  const ally = (aid, o) => { if (!aid) return; if (!W.al[aid]) W.alliances.push(W.al[aid] = { aid }); Object.assign(W.al[aid], Object.fromEntries(Object.entries(o).filter(([, v]) => v != null))); };
  if (tracked) {
    const [S, R, P, F, C] = await Promise.all(['states', 'roster', 'players', 'facilities', 'cities'].map(d => get(`${d}/${kid}.json`)));
    if (S) { W.s = { ...S.state, ...{ rank: W.s.rank }, kid }; W.at = S.fetched_at; }
    for (const r of S?.boards.alliance_power || []) ally(r.aid, { abbr: r.abbr, name: r.name, power: r.score });
    for (const a of R?.alliances || []) ally(a.aid, { abbr: a.abbr, name: a.name, flag: a.flag_url, count: a.count, leader: a.leader_name });
    for (const m of R?.members || []) person(m.c, { u: m.u, n: m.n, p: m.p, f: m.f, k: m.k, r: m.r, a: m.a, v: m.v });
    for (const [b, rows] of Object.entries(S?.boards || {})) if (BOARD[b]) {
      W.boards[b] = rows.map(r => { person(r.chief_id, { u: r.uid, n: r.nick_name, a: r.aid }); return [r.chief_id, r.score]; });
    }
    for (const c of C?.rows || []) person(c.c, { x: c.x, y: c.y });
    for (const w of P?.players || []) {
      const p = w.player || {}, a = p.alliance;
      person(p.chief_id ?? w.chief_id, { u: p.uid, n: p.nick_name, p: p.power, f: p.furnace_level, k: p.kills, v: p.avatar_url, x: p.x || null, y: p.y || null, a: a?.aid, r: a?.rank_label, w });
    }
    W.fs = F?.facilities || [];
    for (const f of W.fs) if (f.owner?.aid) ally(f.owner.aid, { abbr: f.owner.abbr, name: f.owner.name, flag: f.owner.flag_url });
    Object.assign(W, { pAt: P?.fetched_at, rAt: R?.fetched_at, fAt: F?.fetched_at, cAt: C?.fetched_at });
  } else {
    const k = await get(`k/${kid}.json`);
    W.full = !!k;
    if (k) {
      W.at = k.fetched_at;
      for (const [aid, abbr, name, sc] of k.al) ally(aid, { abbr, name, power: sc });
      for (const [aid, f] of Object.entries(k.flags)) ally(aid, { flag: f[0], count: f[1], leader: f[2] });
      for (const [c, p] of Object.entries(k.p)) person(+c, { n: p[0], u: p[1], a: p[2] });
      for (const m of k.m) person(m[0], { u: m[1], n: m[2], p: m[3], f: m[4], k: m[5], r: m[6], a: m[7], v: m[8] });
      for (const [b, rows] of Object.entries(k.b)) if (BOARD[b]) W.boards[b] = rows;
    }
  }
  for (const [b, rows] of Object.entries(W.boards)) rows.forEach(([c, v], i) => {
    const m = W.by[c]; if (!m) return;
    m.ranks[b] = [i + 1, v];
    if (b === 'personal_power') m.p ??= v; if (b === 'kills') m.k ??= v; if (b === 'furnace') m.f ??= v;
  });
  W.members = Object.values(W.by).sort((a, b) => (b.p || 0) - (a.p || 0));
  for (const a of W.alliances) a.members = W.members.filter(m => m.a === a.aid);
  W.alliances.sort((a, b) => (b.power || 0) - (a.power || 0));
  return W;
}

// ── 공용 조각 ────────────────────────────
const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}"${k === String(sel) ? ' selected' : ''}>${esc(v)}</option>`).join('');
const tile = (n, v, sub) => `<div class="tile"><dt>${n}</dt><dd>${v}${sub ? `<small>${sub}</small>` : ''}</dd></div>`;
const tagOf = (W, m) => W.al[m.a] ? `[${esc(W.al[m.a].abbr)}]` : '';
const out = (href, text) => `<a class="btn" href="https://whiteoutstats.com/${href}" target="_blank" rel="noopener">${text} ↗</a>`;
const li = (W, m, i, val) => `<a class="li" href="#/p/${W.kid}/${m.c}"><span class="no">${i}</span>${face(m.v)}<span class="nm"><b>${esc(m.n)}</b><small>${tagOf(W, m)} ${esc(W.al[m.a]?.name || '')}</small></span><span class="val">${val}</span></a>`;
const none = t => `<p class="sub">${t}</p>`;
const tabs = (items, cur) => `<nav class="tabs">${items.map(([h, n]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;

function duel(rows, la, lb) {
  let w = [0, 0, 0], h = '';
  for (const [name, a, b, kind, show = fmt] of rows) {
    if (a == null && b == null) continue;
    let win = 0, diff = '';
    if (isNum(a) && isNum(b) && kind === 'bar' && a !== b) {
      win = a > b ? 1 : 2; w[win]++;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (lo > 0) diff = hi / lo >= 2 ? `${(hi / lo).toFixed(1)}배` : `${((hi / lo - 1) * 100).toFixed(1)}%`;
    }
    const mx = Math.max(a || 0, b || 0), bar = (s, v) => `<div class="bar ${s}">${kind === 'bar' && isNum(v) && v > 0 ? `<i style="width:${v / mx * 100}%"></i>` : ''}</div>`;
    h += `<div class="duel"><div class="va${win === 1 ? ' win' : ''}">${show(a)}</div>${bar('a', a)}<div class="l">${name}${diff ? `<small>${diff} 차이</small>` : ''}</div>${bar('b', b)}<div class="vb${win === 2 ? ' win' : ''}">${show(b)}</div></div>`;
  }
  const t = w[1] + w[2], v = !t ? '' : w[1] === w[2] ? '앞서는 항목 수가 같습니다.' : `${t}개 항목 중 ${Math.max(w[1], w[2])}개에서 ${esc(w[1] > w[2] ? la : lb)} 우세`;
  return `<p class="verdict">${v}</p>${h}`;
}

function chart(el, series) {
  const all = series.flatMap(s => s.pts), days = [...new Set(all.map(p => p.x))].sort((a, b) => a - b);
  if (days.length < 2) { el.innerHTML = none('기록이 이틀치 이상 쌓이면 그래프가 나옵니다.'); return; }
  const W = Math.max(280, el.clientWidth), H = 220, L = 58, R = 12, T = 10, B = 26;
  let lo = Math.min(...all.map(p => p.v)), hi = Math.max(...all.map(p => p.v)); const pad = (hi - lo || hi || 1) * .1; lo -= pad; hi += pad;
  const raw = (hi - lo) / 4, p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(x => x * p10).find(x => x >= raw);
  lo = Math.max(0, Math.floor(lo / step) * step); hi = Math.ceil(hi / step) * step;
  const X = x => L + (x - days[0]) / (days.at(-1) - days[0]) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const day = x => { const d = new Date(x); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; }, col = ['var(--a)', 'var(--b)'];
  let g = ''; for (let v = lo; v <= hi + step / 2; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  el.innerHTML = `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="추이 그래프">${g}<text x="${L}" y="${H - 4}">${day(days[0])}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${day(days.at(-1))}</text><line class="cr" y1="${T}" y2="${H - B}" stroke="var(--sub)" visibility="hidden"/>${series.map((s, i) => s.pts.length ? `<polyline fill="none" stroke="${col[i]}" stroke-width="2" stroke-linejoin="round" points="${s.pts.map(p => X(p.x) + ',' + Y(p.v)).join(' ')}"/><circle cx="${X(s.pts.at(-1).x)}" cy="${Y(s.pts.at(-1).v)}" r="5" fill="${col[i]}" stroke="var(--card)" stroke-width="2"/>` : '').join('')}</svg><div class="tip" hidden></div></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cr = el.querySelector('.cr');
  svg.onpointermove = e => {
    const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, d = days.reduce((p, x) => Math.abs(X(x) - mx) < Math.abs(X(p) - mx) ? x : p);
    cr.setAttribute('x1', X(d)); cr.setAttribute('x2', X(d)); cr.setAttribute('visibility', 'visible');
    tip.innerHTML = `${day(d)} ` + series.map(s => { const p = s.pts.find(p => p.x === d); return p ? `<b>${fmt(p.v)}</b>` : ''; }).join(' / ');
    tip.hidden = false; const px = X(d) * r.width / W; tip.style.left = Math.max(0, px > r.width / 2 ? px - tip.offsetWidth - 10 : px + 10) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; cr.setAttribute('visibility', 'hidden'); };
}

const SLOT = {
  helmet: 'M4 16v-4a8 8 0 0 1 16 0v4h-5l-1-4h-4l-1 4z', gloves: 'M8 21v-5l-4-5 2-2 2 2V4h2v6h1V3h2v7h1V4h2v7h1V7h2v9l-2 5z',
  armor: 'M8 3l4 2 4-2 5 4-3 4v10H6V11L3 7z', boots: 'M8 3h7v10l5 3v5H7z', weapon: 'M21 3l-9 9-2-2 8-7zM9 11l4 4-2 1 1 2-2 2-2-2-3 3-2-2 3-3-2-2 2-2 2 1z',
};
const ARM = { 1: ['보병', 'M4 4l8-2 8 2v8c0 5-4 8-8 10-4-2-8-5-8-10z'], 2: ['창병', 'M21 3l-5 2 1 1L3 20l1 1L18 7l1 1z'], 3: ['궁병', 'M5 3c9 0 14 7 14 9s-5 9-14 9l8-9zM2 11h14v2H2z'] };
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
function gearTile(slot, name, lv, plus, cls, troop) {
  const arm = ARM[troop];
  return `<div class="gt ${cls}" title="${esc(name)}${arm ? ' ' + arm[0] : ''}">${svgI(SLOT[slot] || SLOT.armor)}${arm ? `<i class="gb">${svgI(arm[1])}</i>` : ''}${plus != null ? `<b class="gp">+${esc(plus)}</b>` : ''}<span>Lv. ${esc(lv ?? 0)}</span></div>`;
}
const heroCard = h => `<article class="hc"><div class="hh">${img(h.icon, 'hp', PERSON)}<div><h3>${esc(HERO[h.name] || h.name)}</h3><div class="stars" aria-label="${esc(h.stars)}성">${'★'.repeat(Math.min(5, h.stars || 0))}</div><dl><dt>성급</dt><dd>${esc(h.stars ?? '–')}성</dd><dt>영웅 레벨</dt><dd>${esc(h.level ?? '–')}</dd><dt>전용 장비 레벨</dt><dd>${esc(h.exclusive_gear_level || '–')}</dd><dt>슬롯</dt><dd>${esc(h.position ?? '–')}</dd></dl></div></div><p class="gl">장비</p><div class="gts">${h.exclusive_gear_level ? gearTile('weapon', h.exclusive_gear?.name || '전용 장비', h.exclusive_gear_level, null, 'gold') : ''}${(h.gear || []).map(g => { const s = String(g.slot).toLowerCase(); return gearTile(s, `${GEAR[s] || ''} ${g.name || ''}`, g.refine_level, g.enhancement_level ?? 0, g.red ? 'redg' : g.quality >= 5 ? 'gold' : g.quality === 4 ? 'epic' : 'rare', g.troop); }).join('')}</div></article>`;
const LB = { 'Personal Power': 'personal_power', 'Kill Count': 'kills', 'Furnace Level': 'furnace', 'Migrant Score': 'migrant_score', 'The Labyrinth': 'labyrinth', 'Exploration Stage': 'rebel_conquest', 'Island Prosperity': 'island_prosperity', 'Land of Heroes': 'land_of_heroes', 'Cave of Monsters': 'cave_of_monsters', 'Charm Mine': 'charm_mine', 'Research Center': 'research_center', 'Gear Forge': 'gear_forge', 'Gaia Heart': 'gaia_heart' };

// ── 1. 전체 왕국 ──────────────────────────
const L = { q: '', band: '', sort: 'power', desc: true, size: 24, page: 1 };
async function pageKingdoms() {
  const K = await kingdoms(), tot = f => K.list.reduce((s, k) => s + (k[f] || 0), 0);
  const sorts = Object.fromEntries(KSTAT.filter(x => x[0] !== 'health').map(([k, n]) => [k, n]));
  main.innerHTML = `<section class="hero home"><img class="biglogo" src="logo.jpg" alt="화이트아웃 서바이벌"><div><h1>모든 왕국을 한눈에</h1><dl class="stats"><div><dt>왕국</dt><dd>${K.list.length.toLocaleString()}</dd></div><div><dt>플레이어</dt><dd>${tot('player_count').toLocaleString()}</dd></div><div><dt>맵 인원</dt><dd>${tot('active_players').toLocaleString()}</dd></div></dl></div></section>
  <div class="bar-f"><input id="q" type="search" placeholder="왕국 번호 (예: 3730, 1-20)" value="${esc(L.q)}" aria-label="왕국 번호 검색"><select id="band" aria-label="순위 구간">${opts({ '': '모든 순위', '1-20': '1–20위', '21-50': '21–50위', '51-100': '51–100위', '101-500': '101–500위', '501-1000': '501–1000위', '1001-99999': '1001위 이하' }, L.band)}</select><select id="sort" aria-label="정렬 기준">${opts(sorts, L.sort)}</select><button class="btn" id="dir"></button><select id="size" aria-label="한 번에 볼 개수">${opts({ 12: '12개', 24: '24개', 48: '48개', 96: '96개' }, L.size)}</select></div><div id="res"></div>`;
  const draw = () => {
    let rows = K.list; const q = L.q.replace(/[#\s]/g, ''), m = q.match(/^(\d+)[-–~](\d+)$/);
    if (m) rows = rows.filter(k => +k.kid >= +m[1] && +k.kid <= +m[2]); else if (q) rows = rows.filter(k => k.kid.startsWith(q)).sort((a, b) => (b.kid === q) - (a.kid === q));
    if (L.band) { const [a, b] = L.band.split('-'); rows = rows.filter(k => k.rank >= +a && k.rank <= +b); }
    if (!q || m) rows = [...rows].sort((a, b) => ((b[L.sort] ?? -1e30) - (a[L.sort] ?? -1e30)) * (L.desc ? 1 : -1));
    const pages = Math.max(1, Math.ceil(rows.length / L.size)); L.page = Math.min(L.page, pages);
    const extra = ['power', 'player_count', 'power_gain_7d'].includes(L.sort) ? 'hero_total' : L.sort;
    $('#dir').textContent = L.desc ? '높은 순' : '낮은 순';
    $('#res').innerHTML = `<div class="kgrid">${rows.slice((L.page - 1) * L.size, L.page * L.size).map(k => `<a class="kc" href="#/k/${k.kid}"><span class="kh"><b>#${k.kid}</b><span>전투력 ${k.rank.toLocaleString()}위</span></span><dl><div><dt>총전투력</dt><dd>${fmt(k.power)}</dd></div><div><dt>7일 변화</dt><dd>${k.power_gain_7d > 0 ? '+' : ''}${fmt(k.power_gain_7d)}</dd></div><div><dt>플레이어</dt><dd>${fmt(k.player_count)}</dd></div><div><dt>${KNAME[extra]}</dt><dd>${fmt(k[extra])}</dd></div></dl></a>`).join('') || none('맞는 왕국이 없습니다.')}</div><div class="pager"><button class="btn" data-g="-1"${L.page < 2 ? ' disabled' : ''}>이전</button><span>${L.page} / ${pages}</span><button class="btn" data-g="1"${L.page >= pages ? ' disabled' : ''}>다음</button></div>`;
    $('#res').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { L.page += +b.dataset.g; draw(); scrollTo(0, 0); });
  };
  for (const k of ['q', 'band', 'sort', 'size']) $('#' + k).oninput = e => { L[k] = k === 'size' ? +e.target.value : e.target.value; L.page = 1; draw(); };
  $('#dir').onclick = () => { L.desc = !L.desc; L.page = 1; draw(); };
  draw();
}

// ── 2. 전체 순위 ──────────────────────────
async function pageTop() {
  const t = await get('top.json');
  main.innerHTML = `<section class="hero"><h1>전체 순위</h1><p>지금까지 랭킹을 받은 왕국 ${fmt((t?.count || 0) + 1)}곳 기준입니다.</p></section>` + (t ? `<div class="two"><section class="card"><h2>플레이어 100</h2>${t.players.map((r, i) => `<a class="li" href="#/p/${r[0]}/${r[1]}"><span class="no">${i + 1}</span>${face(r[5])}<span class="nm"><b>${esc(r[2])}</b><small>${r[3] ? `[${esc(r[3])}] ` : ''}왕국 #${esc(r[0])}</small></span><span class="val">${fmt(r[4])}</span></a>`).join('')}</section><section class="card"><h2>연맹 100</h2>${t.alliances.map((r, i) => `<a class="li" href="#/k/${r[0]}/a/${r[1]}"><span class="no">${i + 1}</span>${flag(r[5])}<span class="nm"><b>[${esc(r[2])}] ${esc(r[3])}</b><small>왕국 #${esc(r[0])}</small></span><span class="val">${fmt(r[4])}</span></a>`).join('')}</section></div>` : none('아직 데이터가 없습니다.'));
}

// ── 3. 왕국 ─────────────────────────────
const KT = { '': '개요', players: '플레이어', alliances: '연맹', map: '지도', changes: '변화' };
function kHead(W, tab) {
  const s = W.s;
  return `<section class="hero"><a class="back" href="#/">← 전체 왕국</a><h1>왕국 #${W.kid}</h1><p>개설 ${fmt(s.age_days)}일, 총전투력 ${s.rank ? s.rank.toLocaleString() + '위' : '–'}, 건강도 ${fmt(s.health)}. ${when(W.at)} 기준</p>${tabs(Object.entries(KT).filter(([k]) => W.tracked || !['map', 'changes'].includes(k)).map(([k, n]) => [`#/k/${W.kid}${k ? '/' + k : ''}`, n]), `#/k/${W.kid}${tab ? '/' + tab : ''}`)}</section>`;
}
const wait = W => W.tracked || W.full ? '' : `<section class="card"><p style="margin:0"><b>이 왕국의 순위는 아직 수집 전입니다.</b> 전투력이 높은 왕국부터 차례로 받고 있습니다.</p></section>`;
let kBoard = 'personal_power';
async function pageKingdom(kid, tab = '', sub) {
  const W = await world(kid);
  if (!W.s.power) { main.innerHTML = `<section class="hero"><h1>왕국 #${esc(kid)}</h1><p>이 왕국을 찾지 못했습니다.</p></section>`; return; }
  if (tab === 'a') return pageAlliance(W, sub);
  const head = kHead(W, tab);
  if (tab === 'players') return kPlayers(W, head);
  if (tab === 'map') return kMap(W, head, sub);
  if (tab === 'changes') return kChanges(W, head);
  if (tab === 'alliances') {
    main.innerHTML = head + wait(W) + `<section class="card"><h2>연맹 순위</h2>${W.alliances.map((a, i) => allyLi(W, a, i + 1)).join('') || none('데이터가 없습니다.')}</section>`;
    return;
  }
  const avail = Object.fromEntries(Object.entries(BOARD).filter(([b]) => W.boards[b]?.length));
  if (!avail[kBoard]) kBoard = 'personal_power';
  main.innerHTML = head + `<div class="acts"><a class="btn" href="#/vs/${kid}">다른 왕국과 비교</a>${out('state/' + kid, 'SvS·성 전투·전입 기록')}${out('map?kid=' + kid, '자원 지도')}</div><section class="card"><h2>왕국 정보</h2><dl class="tiles">${KSTAT.filter(([k]) => W.s[k] != null).map(([k, n]) => tile(n, fmt(W.s[k]))).join('')}</dl></section>${wait(W)}
  ${W.alliances.length ? `<div class="two"><section class="card"><div class="row"><h2>플레이어 순위</h2><select id="bd" aria-label="순위 종류">${opts(avail, kBoard)}</select></div><div id="bl"></div></section><section class="card"><div class="row"><h2>연맹 순위</h2></div>${W.alliances.slice(0, 20).map((a, i) => allyLi(W, a, i + 1)).join('')}</section></div>` : ''}${W.tracked ? '<section class="card"><h2>총전투력 추이</h2><div id="ch"></div></section>' : ''}`;
  if ($('#bd')) {
    const draw = () => $('#bl').innerHTML = (W.boards[kBoard] || []).slice(0, 100).map(([c, v], i) => W.by[c] ? li(W, W.by[c], i + 1, score(kBoard, v)) : '').join('') || none('데이터가 없습니다.');
    $('#bd').onchange = e => { kBoard = e.target.value; draw(); }; draw();
  }
  if (W.tracked) { const h = await get(`history/${kid}.json`); if ($('#ch')) chart($('#ch'), [{ pts: (h || []).filter(r => isNum(r.power)).map(r => ({ x: Date.parse(r.d), v: r.power })) }]); }
}
const allyLi = (W, a, i) => `<a class="li" href="#/k/${W.kid}/a/${a.aid}"><span class="no">${i}</span>${flag(a.flag)}<span class="nm"><b>[${esc(a.abbr)}] ${esc(a.name)}</b><small>${a.count ? `멤버 ${a.count}명` : '&nbsp;'}${a.leader ? `, 맹주 ${esc(a.leader)}` : ''}</small></span><span class="val">${fmt(a.power)}</span></a>`;

function kPlayers(W, head) {
  let q = '', n = 60;
  main.innerHTML = head + wait(W) + `<div class="bar-f"><input id="q" type="search" placeholder="닉네임, 연맹 태그, 영주 ID" aria-label="플레이어 검색"></div><div id="res"></div>`;
  const draw = () => {
    const s = q.toLowerCase(), rows = s ? W.members.filter(m => `${m.n} ${W.al[m.a]?.abbr || ''} ${m.c}`.toLowerCase().includes(s)) : W.members;
    $('#res').innerHTML = `<p class="sub">${rows.length.toLocaleString()}명${W.tracked ? ' (상위 연맹 40개 명단)' : ' (순위권과 상위 2개 연맹 명단)'}</p><div class="pgrid">${rows.slice(0, n).map(m => `<a class="pc" href="#/p/${W.kid}/${m.c}">${face(m.v, 'm')}<span class="nm"><b>${esc(m.n)}</b><small>${tagOf(W, m)} 용광로 ${furnace(m.f)}</small><span>${fmt(m.p)}</span></span></a>`).join('')}</div>${rows.length > n ? '<div class="pager"><button class="btn" id="more">더 보기</button></div>' : ''}`;
    if ($('#more')) $('#more').onclick = () => { n += 120; draw(); };
  };
  $('#q').oninput = e => { q = e.target.value.trim(); n = 60; draw(); }; draw();
}

const EV = { out: '서버 이전', left: '연맹 탈퇴', new: '새로 등장', move: '연맹 이동', name: '닉네임 변경', fc: '용광로 상승' };
const evText = e => ({ out: `[${esc(e.from)}]에서 왕국 #${esc(e.to)}(으)로 이전`, left: `[${esc(e.from)}] 명단에서 나감`, new: `[${esc(e.to)}] 명단에 새로 등장`, move: `[${esc(e.from)}]에서 [${esc(e.to)}](으)로 이동`, name: `이전 닉네임 ${esc(e.from)}`, fc: `FC${esc(e.from)}에서 FC${esc(e.to)}(으)로` })[e.t] || '';
async function kChanges(W, head) {
  const [ev, h] = await Promise.all([get(`events/${W.kid}.json`), get(`phist/${W.kid}.json`)]);
  let f = '';
  const gain = h?.days.length > 1 ? Object.entries(h.p).map(([u, r]) => { const v = r.slice(-8).filter(isNum); return [u, v.length > 1 ? v.at(-1) - v[0] : 0]; }).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0).slice(0, 20) : [];
  const byU = Object.fromEntries(W.members.map(m => [m.u, m]));
  main.innerHTML = head + `<div class="two"><section class="card"><div class="row"><h2>이전과 변화</h2><select id="ef" aria-label="종류">${opts({ '': '전체', ...EV }, '')}</select></div><div id="el"></div></section><section class="card"><div class="row"><h2>최근 7일 전투력 상승</h2></div>${gain.map(([u, g], i) => byU[u] ? li(W, byU[u], i + 1, '+' + fmt(g)) : '').join('') || none('기록이 이틀치 이상 쌓이면 나옵니다.')}</section></div>`;
  const draw = () => $('#el').innerHTML = (ev || []).filter(e => !f || e.t === f).slice(0, 200).map(e => `<a class="li" href="#/p/${W.kid}/${e.c}"><span class="no">${esc(e.d.slice(5).replace('-', '/'))}</span>${face(W.by[e.c]?.v)}<span class="nm"><b>${esc(e.n)}</b><small>${evText(e)}</small></span><span class="val">${fmt(e.p)}</span></a>`).join('') || none('오늘부터 매일 명단을 비교해 기록합니다. 첫 기록은 내일 나옵니다.');
  $('#ef').onchange = e => { f = e.target.value; draw(); }; draw();
}

// ── 4. 연맹 ─────────────────────────────
function pageAlliance(W, aid) {
  const a = W.al[aid];
  if (!a) { main.innerHTML = kHead(W, 'alliances') + none('연맹을 찾지 못했습니다.'); return; }
  const ms = a.members, fac = W.fs.filter(f => f.owner?.aid === a.aid).length, sel = W.alliances.filter(x => x !== a && x.members.length);
  main.innerHTML = `<section class="hero"><a class="back" href="#/k/${W.kid}/alliances">← 왕국 #${W.kid}</a><div class="who">${flag(a.flag, 'xl')}<div><h1>[${esc(a.abbr)}] ${esc(a.name)}</h1><p>${a.leader ? `맹주 ${esc(a.leader)}, ` : ''}왕국 #${W.kid}</p></div></div></section>
  <div class="acts">${ms.length ? '<button class="btn" id="csv">엑셀(CSV)로 저장</button>' : ''}${W.tracked ? `<a class="btn" href="#/k/${W.kid}/map/a${a.aid}">지도에서 보기</a>` : ''}${sel.length && ms.length ? `<select id="vs" aria-label="비교할 연맹"><option value="">다른 연맹과 비교</option>${sel.map(x => `<option value="${x.aid}">[${esc(x.abbr)}] ${esc(x.name)}</option>`).join('')}</select>` : ''}</div><div id="vr"></div>
  <section class="card"><dl class="tiles">${tile('연맹 전투력', fmt(a.power))}${tile('멤버', a.count ? a.count + '명' : '–')}${ms.length ? tile('평균 전투력', fmt(avg(ms, 'p'))) + tile('처치 합계', fmt(sum(ms, 'k'))) + tile('FC8 이상', ms.filter(m => m.f >= 70).length + '명') : ''}${W.fs.length ? tile('보유 시설', fac + '개') : ''}</dl></section>
  <section class="card"><h2>연맹원</h2>${ms.map((m, i) => `<a class="li" href="#/p/${W.kid}/${m.c}"><span class="no">${i + 1}</span>${face(m.v)}<span class="nm"><b>${esc(m.n)}</b><small>${esc(m.r || '')} 용광로 ${furnace(m.f)}, 처치 ${fmt(m.k)}</small></span><span class="val">${fmt(m.p)}</span></a>`).join('') || none('이 연맹의 명단은 수집하지 않았습니다.')}</section>`;
  if ($('#csv')) $('#csv').onclick = () => {
    const c = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const t = [['순위', '닉네임', '영주 ID', '계급', '전투력', '용광로', '처치'], ...ms.map((m, i) => [i + 1, m.n, m.c, m.r, m.p, m.f, m.k])].map(r => r.map(c).join(',')).join('\r\n');
    const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv' })); el.download = `${W.kid}_${String(a.abbr).replace(/[^\w가-힣]/g, '_')}.csv`; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 1000);
  };
  if ($('#vs')) $('#vs').onchange = e => {
    const b = W.al[e.target.value]; if (!b) { $('#vr').innerHTML = ''; return; }
    const f = (n, g) => [n, g(a), g(b), 'bar'];
    $('#vr').innerHTML = `<section class="card"><h2>[${esc(a.abbr)}] 대 [${esc(b.abbr)}]</h2>${duel([f('연맹 전투력', x => x.power), f('멤버', x => x.members.length), f('평균 전투력', x => avg(x.members, 'p')), f('상위 10명 전투력', x => sum(x.members.slice(0, 10), 'p')), f('처치 합계', x => sum(x.members, 'k')), f('FC8 이상 인원', x => x.members.filter(m => m.f >= 70).length), f('보유 시설', x => W.fs.filter(q => q.owner?.aid === x.aid).length)], `[${a.abbr}]`, `[${b.abbr}]`)}</section>`;
  };
}
const sum = (a, k) => a.reduce((s, m) => s + (m[k] || 0), 0), avg = (a, k) => a.length ? Math.round(sum(a, k) / a.length) : 0;

// ── 5. 플레이어 ───────────────────────────
async function pagePlayer(kid, c, tab = '') {
  const W = await world(kid), m = W.by[c], my = seq;
  if (!m) { main.innerHTML = `<section class="hero"><a class="back" href="#/k/${esc(kid)}">← 왕국 #${esc(kid)}</a><h1>플레이어를 찾지 못했습니다</h1></section>`; return; }
  if (!m.w && !W.tracked) {
    const d = await get(`d/${kid}/${c}.json`);
    if (my !== seq) return;
    if (d) { const q = d.player || {}; m.w = d; m.x ||= q.x; m.y ||= q.y; m.v ||= q.avatar_url; m.f ??= q.furnace_level; m.k ??= q.kills; m.r ||= q.alliance?.rank_label; }
  }
  for (const r of m.w?.ranks?.leaderboards || []) { const b = LB[r.name]; if (b && r.state_rank && !m.ranks[b]) m.ranks[b] = [r.state_rank, r.value]; }
  const a = W.al[m.a], base = `#/p/${kid}/${c}`, w = m.w, p = w?.player || {};
  const act = (tag, icon, text) => `<${tag} class="act"><span>${icon}</span>${text}</a>`;
  const head = `<section class="hero center"><a class="back" href="#/k/${kid}" aria-label="왕국 #${kid}(으)로">←</a>${face(m.v, 'xl')}<h1>${esc(m.n)}</h1><p>ID ${m.c}</p><p><a class="klink" href="#/k/${kid}">왕국 #${kid}</a></p></section><section class="card prof"><div class="prow">${a ? `<a class="apill" href="#/k/${kid}/a/${a.aid}">${flag(a.flag)}<span class="nm"><b><em>[${esc(a.abbr)}]</em> ${esc(a.name)}</b><small>${m.r ? `<i>${esc(m.r)}</i> ` : ''}${a.count ? `멤버 ${a.count}명 ` : ''}왕국 ${kid}</small></span></a>` : '<span class="apill">연맹 없음</span>'}${act(`a href="#/vsp/${kid}-${c}"`, '⇄', '비교')}${m.u ? act(`a href="https://whiteoutstats.com/player/${m.u}" target="_blank" rel="noopener"`, '↗', '실시간') : ''}</div>${tabs([[base, '프로필'], [base + '/history', '기록'], [base + '/alliance', '연맹']], base + (tab ? '/' + tab : ''))}</section>`;
  if (tab === 'history') {
    const [h, ev] = W.tracked ? await Promise.all([get(`phist/${kid}.json`), get(`events/${kid}.json`)]) : [];
    const pts = (h?.p[m.u] || []).map((v, i) => ({ x: Date.parse(h.days[i]), v })).filter(q => isNum(q.v)), mine = (ev || []).filter(e => e.u === m.u);
    main.innerHTML = head + `<section class="card"><h2>전투력 기록</h2><div id="ch"></div></section><section class="card"><h2>변화</h2>${mine.map(e => `<p><b>${esc(e.d)}</b> ${EV[e.t]}: ${evText(e)}</p>`).join('') || none('아직 기록된 변화가 없습니다.')}</section>`;
    if (W.tracked) chart($('#ch'), [{ pts }]); else $('#ch').innerHTML = none('기록은 추적 중인 왕국만 쌓습니다.');
    return;
  }
  if (tab === 'alliance') { main.innerHTML = head + `<section class="card"><h2>연맹원</h2>${(a?.members || []).map((x, i) => li(W, x, i + 1, fmt(x.p))).join('') || none('연맹 정보가 없습니다.')}</section>`; return; }
  const heroes = w?.heroes || [], cg = w?.chief_gear || {}, troops = w?.troops || [];
  const attr = Object.keys(BOARD).filter(b => !STAGE.includes(b) && b !== 'furnace' && m.ranks[b]);
  const shield = p.shield_endtime && p.shield_endtime * 1000 > Date.now();
  main.innerHTML = head + `<section class="card sec"><h2>군사정보</h2><dl class="tiles kv">${tile('용광로', furnace(m.f))}${w ? tile('보호막', shield ? when(p.shield_endtime * 1000) + '까지' : '보호막 없음') + tile('화염', p.burn_endtime && p.burn_endtime * 1000 > Date.now() ? '불타는 중' : '불타지 않음') : ''}${m.x ? tile('위치', `X ${m.x} · Y ${m.y}${W.tracked ? ` <a class="lnk" href="#/k/${kid}/map/p${c}">지도 열기</a>` : ''}`) : ''}${tile('영주 ID', m.c)}${tile('왕국', '#' + kid)}${tile('연맹 계급', esc(m.r || '–'))}${tile('수집 시각', when(w ? w.fetched_at || W.pAt : W.rAt || W.at))}</dl></section>
  <section class="card sec"><h2>속성</h2><dl class="tiles kv">${!m.ranks.personal_power ? tile('전투력', fmt(m.p)) : ''}${!m.ranks.kills ? tile('처치', fmt(m.k)) : ''}${attr.map(b => tile(BOARD[b], score(b, m.ranks[b][1]), `왕국 ${kid}에서 <b>#${m.ranks[b][0]}</b>`)).join('')}</dl>${attr.length < 4 ? none(`나머지 항목은 왕국 순위 ${W.tracked ? 100 : 20}위 안에 들어야 나옵니다.`) : ''}</section>
  <section class="card sec"><h2>경기장 영웅</h2>${heroes.length ? `<div class="heroes">${heroes.map(heroCard).join('')}</div>` : none('영웅 정보는 전투력이 높은 플레이어부터 차례로 수집합니다. 지금은 위의 실시간 버튼에서 볼 수 있습니다.')}</section>
  ${w ? `<div class="two"><section class="card sec"><h2>병력 등급</h2><div class="troops">${troops.map(t => `<div><div class="tp">${img(t.icon, 'm', PERSON)}${t.fire_crystal_level ? `<b>${esc(t.fire_crystal_level)}</b>` : ''}</div><b>${TROOP[t.type] || esc(t.type)}</b><span>T${esc(t.tier)}${t.fire_crystal_level ? `<br>FC${esc(t.fire_crystal_level)}` : ''}</span></div>`).join('') || none('정보 없음')}</div></section><section class="card sec"><h2>영주 장비</h2>${cg.hidden ? none('🔒 이 영주가 장비를 비공개로 설정했습니다.') : `<div class="troops">${(cg.items || []).map(x => `<div title="${esc(x.name)}">${img(x.icon, 'm', FLAG)}<b>${esc(x.tier || '')}</b><span>★${esc(x.star ?? 0)}</span></div>`).join('') || none('정보 없음')}</div>`}</section></div>` : ''}
  ${['furnace', ...STAGE].some(b => m.ranks[b]) ? `<section class="card sec"><h2>왕국 랭킹</h2><dl class="tiles kv">${['furnace', ...STAGE].filter(b => m.ranks[b]).map(b => tile(BOARD[b], score(b, m.ranks[b][1]), `<b>#${m.ranks[b][0]}</b>`)).join('')}</dl></section>` : ''}`;
}

// ── 6. 비교 ─────────────────────────────
async function pageVs(x, y) {
  const [K, index] = await Promise.all([kingdoms(), get('index.json')]);
  x ||= index?.servers[0]?.kid || K.list[0].kid; y ||= K.list.find(k => k.kid !== x).kid;
  main.innerHTML = `<section class="hero"><h1>왕국 비교</h1></section><section class="card"><form class="pick"><label><i class="key ka"></i><input id="x" inputmode="numeric" value="${esc(x)}" aria-label="왼쪽 왕국"></label><button class="btn">비교</button><label><i class="key kb"></i><input id="y" inputmode="numeric" value="${esc(y)}" aria-label="오른쪽 왕국"></label></form><div id="vr"></div></section>`;
  $('.pick').onsubmit = e => { e.preventDefault(); location.hash = `#/vs/${$('#x').value.replace(/\D/g, '')}/${$('#y').value.replace(/\D/g, '')}`; };
  const a = K.by[x], b = K.by[y];
  $('#vr').innerHTML = a && b ? duel(KSTAT.map(([k, n, t]) => [n, a[k], b[k], t]), '#' + x, '#' + y) + `<div class="acts"><a class="btn" href="#/k/${a.kid}">#${a.kid} 보기</a><a class="btn" href="#/k/${b.kid}">#${b.kid} 보기</a></div>` : none('없는 왕국 번호입니다.');
}
async function pageVsp(A, B) {
  const load = async s => { const [k, c] = (s || '').split('-'); if (!c) return null; const W = await world(k); return W.by[c] ? { W, m: W.by[c] } : null; };
  const a = await load(A); if (!a) { main.innerHTML = none('플레이어를 찾지 못했습니다.'); return; }
  const b = await load(B), who = o => `<a class="li" href="#/p/${o.W.kid}/${o.m.c}"><span></span>${face(o.m.v, 'm')}<span class="nm"><b>${esc(o.m.n)}</b><small>${tagOf(o.W, o.m)} 왕국 #${o.W.kid}</small></span></a>`;
  const gear = m => m.w ? (m.w.heroes || []).flatMap(h => h.gear || []).reduce((s, g) => s + (g.enhancement_level || 0), 0) : null, ex = m => m.w ? (m.w.heroes || []).reduce((s, h) => s + (h.exclusive_gear_level || 0), 0) : null;
  const f = (n, g, show) => [n, g(a.m), g(b.m), 'bar', show];
  main.innerHTML = `<section class="hero"><h1>플레이어 비교</h1></section><section class="card"><div class="two" style="margin:0">${who(a)}${b ? who(b) : '<div></div>'}</div>${b ? duel([f('전투력', m => m.p), f('처치', m => m.k), f('용광로', m => m.f, furnace), ...Object.keys(BOARD).filter(k => !['personal_power', 'kills', 'furnace'].includes(k) && (a.m.ranks[k] || b.m.ranks[k])).map(k => f(BOARD[k], m => m.ranks[k]?.[1], v => v == null ? '순위 밖' : score(k, v))), f('영웅 장비 강화 합계', gear), f('전용 장비 레벨 합계', ex)], a.m.n, b.m.n) : ''}</section><section class="card"><h2>${b ? '상대 바꾸기' : '비교할 상대 고르기'}</h2><div class="bar-f"><input id="q" type="search" placeholder="왕국 #${a.W.kid}의 닉네임 또는 영주 ID" aria-label="상대 검색"></div><div id="res"></div></section>`;
  const draw = q => $('#res').innerHTML = a.W.members.filter(m => m !== a.m && `${m.n} ${m.c}`.toLowerCase().includes(q)).slice(0, 12).map((m, i) => li(a.W, m, i + 1, fmt(m.p)).replace(`#/p/${a.W.kid}/${m.c}`, `#/vsp/${A}/${a.W.kid}-${m.c}`)).join('');
  $('#q').oninput = e => draw(e.target.value.trim().toLowerCase()); draw('');
}

// ── 7. 지도 ─────────────────────────────
function kMap(W, head, focus = '') {
  const N = 1200, cnt = {};
  for (const f of W.fs) if (f.owner?.aid) (cnt[f.owner.aid] ??= { n: [0, 0, 0, 0, 0] }).n[f.level]++;
  const own = Object.entries(cnt).map(([aid, c]) => ({ aid, n: c.n, t: c.n.reduce((x, y) => x + y, 0), w: c.n.reduce((x, y, l) => x + y * l, 0) })).sort((x, y) => y.w - x.w);
  const col = {}; own.slice(0, 3).forEach((o, i) => col[o.aid] = ['var(--a)', 'var(--b)', 'var(--c)'][i]);
  const color = aid => col[aid] || 'var(--none)';
  const pts = [...W.fs.filter(f => isNum(f.x)).map(f => ({ f, x: f.x, y: f.y, a: f.owner?.aid })), ...W.members.filter(m => m.x).reverse().map(m => ({ m, x: m.x, y: m.y, a: m.a }))];
  const mark = (o, i) => {
    const at = `data-i="${i}" data-x="${o.x}" data-y="${N - o.y}"`;
    if (o.f) { const s = 4 + (+o.f.level || 1) * 1.6, e = !o.a; return `<g class="mk" ${at}><circle r="13" fill="transparent"/><rect x="${-s}" y="${-s}" width="${2 * s}" height="${2 * s}" rx="2" transform="rotate(45)" fill="${e ? 'var(--card)' : color(o.a)}" stroke="${e ? 'var(--none)' : 'var(--card)'}" stroke-width="2"/></g>`; }
    const u = pic(o.m.v);
    return `<g class="mk" ${at}><circle class="dot" r="4" fill="${color(o.a)}" stroke="var(--card)"/><g class="ava"><circle r="15" fill="var(--card)" stroke="${color(o.a)}" stroke-width="3"/><image data-h="${esc(u || PERSON)}" x="-14" y="-14" width="28" height="28" clip-path="url(#rd)" preserveAspectRatio="xMidYMid slice"/></g></g>`;
  };
  let grid = ''; for (let v = 200; v < N; v += 200) grid += `<path d="M${v} 0V${N}M0 ${v}H${N}" stroke="var(--line)" vector-effect="non-scaling-stroke"/>`;
  const als = Object.fromEntries(W.alliances.filter(a => pts.some(p => p.a === a.aid)).map(a => ['a' + a.aid, `[${a.abbr}] ${a.name}`]));
  main.innerHTML = head + `<section class="card"><div class="bar-f"><select id="fa" aria-label="연맹">${opts({ '': '모든 연맹', ...als }, focus)}</select><select id="fl" aria-label="종류">${opts({ '': '시설과 플레이어', p: '플레이어만', f: '시설만', 4: '4레벨 시설', 3: '3레벨 시설', 2: '2레벨 시설', 1: '1레벨 시설', v: '공격 가능한 시설' }, '')}</select><form id="go"><input id="xy" placeholder="좌표 또는 닉네임" aria-label="좌표 또는 닉네임으로 이동"><button class="btn">이동</button></form></div>
  <div class="mapgrid"><div class="mapbox"><svg role="img" aria-label="왕국 지도" viewBox="0 0 ${N} ${N}"><defs><clipPath id="rd" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath></defs>${grid}<g data-x="600" data-y="600"><path d="M-11 8V-5l5 4 6-9 6 9 5-4V8Z" fill="var(--ink)"/></g>${pts.map(mark).join('')}</svg><div class="zoom"><button class="btn" data-z="0.6" aria-label="확대">+</button><button class="btn" data-z="1.667" aria-label="축소">−</button><button class="btn" data-z="0" aria-label="전체 보기">⟲</button></div></div>
  <div><div class="info" id="info" aria-live="polite"><span class="sub">시설(◆)이나 플레이어(●)를 누르면 정보가 나옵니다. 확대하면 프로필 사진이 보입니다.</span></div><table><thead><tr><th class="t">시설 보유</th><th>Lv4</th><th>Lv3</th><th>Lv2</th><th>Lv1</th></tr></thead><tbody>${own.map(o => `<tr><td class="t"><i class="dia" style="background:${color(o.aid)}"></i> <a href="#/k/${W.kid}/a/${o.aid}">[${esc(W.al[o.aid]?.abbr)}]</a></td>${[4, 3, 2, 1].map(l => `<td>${o.n[l] || '–'}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="sub">시설 ${when(W.fAt)}, 플레이어 ${when(W.cAt)} 기준</p></div></div></section>`;
  const svg = $('.mapbox svg'); let vx = 0, vy = 0, vw = N;
  const draw = () => {
    vw = Math.min(N, Math.max(60, vw)); vx = Math.min(N - vw, Math.max(0, vx)); vy = Math.min(N - vw, Math.max(0, vy));
    svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vw}`); svg.style.touchAction = vw < N ? 'none' : 'auto';
    const near = vw < 260; svg.classList.toggle('near', near);
    if (near) svg.querySelectorAll('image[data-h]').forEach(i => { const g = i.closest('.mk'), x = +g.dataset.x, y = +g.dataset.y; if (x > vx - 20 && x < vx + vw + 20 && y > vy - 20 && y < vy + vw + 20) { i.setAttribute('href', i.dataset.h); i.removeAttribute('data-h'); } });
    const k = vw / (svg.clientWidth || 600); svg.querySelectorAll('[data-x]').forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k})`));
  };
  const zoom = (z, cx = .5, cy = .5) => { const o = vw; vw = z ? Math.min(N, Math.max(60, vw * z)) : N; vx += (o - vw) * cx; vy += (o - vw) * cy; draw(); };
  const goto = (x, y) => { vw = 120; vx = x - 60; vy = N - y - 60; draw(); };
  const info = o => {
    if (o.f) { const f = o.f, w = f.owner, end = isNum(f.end_time) && f.end_time * 1000 > Date.now(); $('#info').innerHTML = `<div class="who">${w?.aid ? flag(w.flag_url) : ''}<div><b>${esc(f.name)}</b><br><span class="sub">${w?.aid ? `[${esc(w.abbr)}] ${esc(w.name)}` : '주인 없음'}, ${FSTATE[f.state] || '확인 중'}${end ? ` (${when(f.end_time * 1000)}까지)` : ''}<br>X ${f.x} · Y ${f.y}${f.buff ? `, ${esc(f.buff.name)} +${esc(f.buff.pct)}%` : ''}</span></div></div>`; }
    else $('#info').innerHTML = li(W, o.m, '', fmt(o.m.p)) + `<span class="sub">X ${o.x} · Y ${o.y}</span>`;
  };
  main.querySelectorAll('[data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z));
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY < 0 ? .8 : 1.25, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
  let drag = null, moved = false;
  svg.onpointerdown = e => { drag = [e.clientX, e.clientY, vx, vy]; moved = false; };
  svg.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (!moved && Math.hypot(dx, dy) < 5) return; if (!moved) { moved = true; svg.setPointerCapture(e.pointerId); } const k = vw / svg.clientWidth; vx = drag[2] - dx * k; vy = drag[3] - dy * k; draw(); };
  svg.onpointerup = svg.onpointercancel = () => drag = null;
  svg.onclick = e => { const g = e.target.closest('[data-i]'); if (g && !moved) info(pts[g.dataset.i]); };
  const filter = () => { const a = $('#fa').value.slice(1), l = $('#fl').value; svg.querySelectorAll('.mk').forEach(g => { const o = pts[g.dataset.i]; g.style.display = (!a || String(o.a) === a) && (!l || (l === 'p' ? o.m : l === 'f' ? o.f : l === 'v' ? o.f?.state === 'vulnerable' : o.f && +o.f.level === +l)) ? '' : 'none'; }); };
  $('#fa').onchange = $('#fl').onchange = filter;
  $('#go').onsubmit = e => {
    e.preventDefault(); const v = $('#xy').value.trim(), c = v.match(/^\D*(\d{1,4})\D+(\d{1,4})$/);
    if (c) return goto(+c[1], +c[2]);
    const o = v && pts.find(o => o.m && o.m.n.toLowerCase().includes(v.toLowerCase()));
    if (o) { goto(o.x, o.y); info(o); } else $('#info').innerHTML = none('지도에 위치가 있는 플레이어(상위 300명) 중에 없습니다.');
  };
  filter(); draw(); new ResizeObserver(draw).observe(svg);
  if (focus[0] === 'p') { const o = pts.find(o => o.m && String(o.m.c) === focus.slice(1)); if (o) { goto(o.x, o.y); info(o); } }
}

// ── 주소와 테마 ───────────────────────────
let seq = 0, last = '';
async function route() {
  const my = ++seq, [pg = '', ...r] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  document.querySelectorAll('.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + (pg === 'vs' || pg === 'vsp' ? 'vs' : pg === 'top' ? 'top' : '')));
  const key = pg + r[0] + r[1]; if (key !== last) { main.innerHTML = none('불러오는 중…'); scrollTo(0, 0); } last = key;
  try {
    // 늦게 끝난 이전 화면이 새 화면을 덮지 않게, 데이터부터 받아 둔다
    if (pg === 'k' || pg === 'p') await world(r[0]); else await kingdoms();
    if (my !== seq) return;
    await (pg === 'k' ? pageKingdom(...r) : pg === 'p' ? pagePlayer(...r) : pg === 'vs' ? pageVs(...r) : pg === 'vsp' ? pageVsp(...r) : pg === 'top' ? pageTop() : pageKingdoms());
  } catch (e) { console.error(e); if (my === seq) main.innerHTML = `<section class="card">데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</section>`; }
}
$('#find').onsubmit = e => { e.preventDefault(); const k = $('#find input').value.replace(/\D/g, ''); if (k) { location.hash = '#/k/' + k; $('#find input').value = ''; } };
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.theme = t; } catch { } };
addEventListener('hashchange', route);
route();
