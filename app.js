'use strict';
const $ = s => document.querySelector(s), main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const isNum = v => typeof v === 'number' && isFinite(v);
// ── 언어 ──────────────────────────────
// scripts/i18n.py 가 사이트를 올릴 때 아래 L10N 표시 사이를 언어마다 i18n/<언어>.js 로 바꾸고,
// 나머지 한국어 문구는 i18n/<언어>.json 으로 바꾼다. 숫자가 들어간 문장은 모두 여기(U)에 둔다.
/*L10N*/
const LANG = 'ko', LOC = 'ko-KR', NAMES = 'ko.json';
const U = {
  p: n => `${n}명`, r: n => `${n}위`, c: n => `${n}개`, stars: n => `${n}성`,
  ago: (n, u) => `${n}${{ s: '초', m: '분', h: '시간', d: '일' }[u]} 전`,
  dur: (d, h, m) => d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${m}분`,
  until: t => `${t}까지`, checked: t => `${t}에 확인`, left: t => `${t} 남음`, appointed: t => `임명 ${t}`,
  times: x => `${x}배 차이`, pctd: x => `${x}% 차이`, lead: s => `${s} 우세`,
  found: n => `지금까지 모은 유저 ${n}명 중에서 찾습니다.`,
  topBasis: n => `지금까지 랭킹을 받은 왕국 ${n}곳 기준입니다.`,
  kHead: (age, rank, grade, at) => `개설 ${age}일, 총전투력 ${rank}, 전투력 등급 ${grade}. ${at} 기준`,
  kRank: n => `전투력 ${n}위`, rankCastle: n => `총전투력 ${n}위`,
  elsewhere: k => `지금은 왕국 #${k}에 있는 플레이어입니다.`,
  rankIn: (k, r) => `왕국 ${k}에서 <b>#${r}</b>`,
  needTop: n => `나머지 항목은 왕국 순위 ${n}위 안에 들어야 나옵니다.`,
  gearSum: (v, r) => `장비 전투력 합계 <b>${v}</b>, 왕국 ${r}위`, charmSum: (v, r) => `보석 전투력 합계 <b>${v}</b>, 왕국 ${r}위`,
  members: n => `멤버 ${n}명`,
  allyAll: (n, k) => `왕국 ${k}곳의 연맹 ${n}개를 날마다 기록합니다.`, chg: n => `${n}일 변화`, allyOf: k => `왕국 #${k}의 모든 연맹 보기`,
  evOut: (a, k) => `[${a}]에서 왕국 #${k}(으)로 이전`, evLeft: a => `[${a}] 명단에서 나감`, evNew: a => `[${a}] 명단에 새로 등장`,
  evMove: (a, b) => `[${a}]에서 [${b}](으)로 이동`, evName: n => `이전 닉네임 ${n}`,
  backTo: k => `왕국 #${k}(으)로`, searchIn: k => `왕국 #${k}의 닉네임 또는 영주 ID`,
  loading: s => `장비, 영웅, 순위를 가져오는 중 (${s}초)`,
  mapNote: (n, daily) => `위치를 아는 플레이어 ${n}명. 위치, 도시 스킨, 보호막은 ${daily ? '하루에 한 번쯤' : '하루 몇 번만'} 확인하므로 지금과 다를 수 있습니다.`,
  facAt: t => `시설은 ${t} 기준.`, stronghold: n => `${n}번 성채`, fortress: n => `${n}번 요새`,
  hive: (a, n) => `${a} ${n}명`, trap: n => `사냥 함정 ${n}`,
  charm: n => `영주 보석 Lv.${n}`,
  evDays: n => `${n}일`, siegeK: (d, n) => `이 왕국은 D+${d}라 거점이 ${n}개입니다.`,
  season: n => `SvS 시즌 ${n}`, started: d => `${d} 시작`, svsTitle: (n, a, b) => `SvS 시즌 ${n}: #${a} 대 #${b}`,
  prepAt: d => `준비일 점수 · ${d}`, day: (n, live) => `${n}일차${live ? ' · 진행 중' : ''}`, prepDay: n => `준비 ${n}일차`,
  active: n => `활동 영주 <b class="big">${n}</b>명`,
  zone: n => `${n} 경기 구역`, zoneOf: (lo, hi) => `왕국 #${lo}~#${hi}`, kCount: n => `왕국 ${n}개`, ageSpan: (a, b) => a === b ? `개설 ${a}일` : `개설 ${a}~${b}일`,
  inTop: n => `구역 상위 영주 ${n}명`, planets: n => `행성 스킨 ${n}명`, empBasis: m => `경기 구역 범위는 ${m} 엠페러 화면 기준입니다.`,
  lastRank: (a, p) => `이 예측으로는 연맹 ${a}, 영주 ${p}`, empAt: d => `${d} 순위 기준`,
};
/*L10N-END*/
function fmt(v) {
  if (!isNum(v)) return v == null || v === '' ? '–' : esc(v);
  const n = Math.abs(v);
  for (const [u, s, from] of [[1e12, 'T', 9.995e11], [1e9, 'B', 9.995e8], [1e6, 'M', 9.995e5], [1e3, 'K', 1e4]])
    if (n >= from) { const x = v / u; return x.toFixed(Math.abs(x) >= 10 ? 1 : 2) + s; }
  return Number.isInteger(v) ? v.toLocaleString() : v.toFixed(1);
}
const when = t => t ? new Date(t).toLocaleString(LOC, { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
// 게임 속 파이어 크리스탈 배지: 1~3 갈색 테, 4~5 파란 테, 6~8 보라 꽃, 9부터 금색 꽃
const ring = (r, deg) => [24 + r * Math.cos(deg * Math.PI / 180), 26 + r * Math.sin(deg * Math.PI / 180)].map(v => v.toFixed(1)).join(' ');
const hex6 = r => 'M' + [0, 1, 2, 3, 4, 5].map(k => ring(r, k * 60 - 90)).join('L') + 'Z';
const flower = (R, r) => 'M' + ring(R, -90) + [0, 1, 2, 3, 4, 5].map(k => { const d = k * 60 - 90; return `Q${ring(R * .8, d + 19)} ${ring(r, d + 30)}Q${ring(R * .8, d + 41)} ${ring(R, d + 60)}`; }).join('') + 'Z';
const FC_ART = [
  `<path d="${hex6(24)}" fill="#4f3a36"/><path d="${hex6(22.5)}" fill="#947a72"/><path d="${hex6(18.5)}" fill="#4a0f0c"/>`,
  `<path d="${hex6(24)}" fill="#174a86"/><path d="${hex6(22.5)}" fill="#4aa8f0"/><path d="${hex6(20.5)}" fill="#a9e4ff"/><path d="${hex6(18.5)}" fill="#4a0f0c"/>`,
].map(a => a + `<path d="${hex6(17.5)}" fill="#d81f12"/><path d="M24 26 ${ring(17.5, -90)}L${ring(17.5, -30)}Z" fill="#f0402a"/><path d="M24 26 ${ring(17.5, 90)}L${ring(17.5, 150)}Z" fill="#a8140d"/><path d="M11 25 21 20l3-7 4 8 9 3-9 5-3 9-5-8z" fill="#ff8a1c"/>`);
for (const [edge, back, petal, line, light] of [['#4b0b6e', '#a31fd0', '#f07bf5', '#7a1aa0', '#ffc0ff'], ['#5e3a08', '#b87a18', '#f6c65a', '#8a5a10', '#fff0b0']]) FC_ART.push(`<path d="${hex6(25)}" fill="${edge}"/><path d="${hex6(23.5)}" fill="${back}"/><path d="${flower(25, 17)}" fill="${petal}" stroke="${line}"/><path d="${flower(21.5, 13.5)}" fill="${light}"/><path d="${flower(20, 11.5)}" fill="#5c0d14"/><path d="${flower(18.5, 10.5)}" fill="#cf2416"/><circle cx="24" cy="26" r="9" fill="#f2701c"/>`);
const fc = n => `<svg class="fcb" viewBox="-1 0 50 52" role="img" aria-label="FC${esc(n)}"><title>FC${esc(n)}</title>${FC_ART[n >= 9 ? 3 : n >= 6 ? 2 : n >= 4 ? 1 : 0]}<text x="24" y="33.5" text-anchor="middle"${n > 9 ? ' textLength="23" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(n)}</text></svg>`;
const furnace = n => !isNum(n) ? '–' : n >= 35 ? fc(Math.floor((n - 30) / 5)) : String(n);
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
  ['active_7d', '7일 활동 인원', 'bar'], ['tc_pushers_7d', '7일간 용광로 올린 인원', 'bar'], ['alliance_count', '연맹 수', 'text'], ['age_days', '왕국 나이(일)', 'text'], ['health', '전투력 등급', 'text'],
];
const KNAME = Object.fromEntries(KSTAT.map(([k, n]) => [k, n]));
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const TROOP = { infantry: '방패병', lancer: '창병', marksman: '궁병' };
const HERO = { Smith: '스미스', Eugene: '유진', Charlie: '찰리', Cloris: '클로리스', Sergey: '세르게이', Patrick: '패트릭', Bahiti: '바히티', Jessie: '제시', Gina: '지나', Jasser: '제셀', 'Seo-yoon': '서윤', 'Ling Xue': '링쉐', 'Lumak Bokan': '룸 보겐', 'Walis Bokan': '월리스 보겐', Natalia: '나탈리아', Jeronimo: '제로니모', Molly: '몰리', Zinman: '진먼', Flint: '플린트', Philly: '필리', Alonso: '알론소', Logan: '로건', Mia: '미아', Greg: '그렉', Ahmose: '아모세', Reina: '레이나', Lynn: '린', Hector: '헥터', Norah: '노라', Gwen: '그웬', 'Wu Ming': '무명', Renee: '레니', Wayne: '웨인', Edith: '에디스', Gordon: '고든', Bradley: '브래들리', Gatot: '가토', Sonya: '소냐', Hendrik: '헨드릭', Magnus: '마그누스', Fred: '프레드', Xura: '쇠라', Gregory: '그레고리', Freya: '프레야', Blanchette: '블랑쉬', Eleonora: '엘레오노라', Lloyd: '로이드', Rufus: '루퍼스', Hervor: '헤르보르', Karol: '가로얼', Ligeia: '리지아', Gisela: '기젤라', Flora: '플로라', Vulcanus: '볼카누스', Elif: '엘리프', Dominic: '도미닉', Cara: '카라', Hank: '행크', Estrella: '에스텔라', Viveca: '비비카', Seigel: '시걸', Ursar: '우르사', Aisling: '애슐린', Aiden: '에이든', Bertha: '베르타', Eleanor: '엘레오노르', Jordan: '조던', Nikola: '니콜라', Aisha: '아이시아' };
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

// 게임 속 한국어 이름 (스킨, 관직, 장비, 영웅)
let KO = {};
const KO2 = { 'Chief Minister': '부집행관', 'Vice President': '부집행관', 'Supreme President': '최고 집행관', Strongest: '전투력 1위', 'Active Players': '활동 영주', 'Migrant Score': '이민 점수', 'Cross-State': '크로스 왕국', Title: '칭호', Office: '관직' };
const tr = s => KO[s] || KO2[s] || KO[String(s).replace(/\s+/g, ' ')] || s;
const agoKo = s => String(s || '').replace(/^(\d+)([smhd]) ago$/, (_, n, u) => U.ago(n, u));

// ── 데이터 ──────────────────────────────
const cache = {};
const get = p => cache[p] ??= fetch('data/' + p, { cache: 'no-cache' }).then(r => { if (r.status === 404) return null; if (!r.ok) throw Error(p + ' ' + r.status); return r.json(); }).catch(e => { delete cache[p]; throw e; });

let kingdomsP;
const kingdoms = () => kingdomsP ??= Promise.all([get('summary.json'), NAMES ? get(NAMES).catch(() => null) : null]).then(([s, ko]) => {
  KO = ko || {};
  const list = (s?.rows || []).map(r => Object.fromEntries(s.fields.map((f, i) => [f, r[i]])));
  list.sort((a, b) => (b.power || 0) - (a.power || 0)).forEach((k, i) => { k.rank = i + 1; k.kid = String(k.kid); });
  return { list, by: Object.fromEntries(list.map(k => [k.kid, k])), at: s?.fetched_at };
}).catch(e => { kingdomsP = null; throw e; });

const worlds = {};
const world = kid => worlds[kid] ??= loadWorld(kid).catch(e => { delete worlds[kid]; throw e; });
async function loadWorld(kid) {
  const [K, index] = await Promise.all([kingdoms(), get('index.json')]);
  const tracked = !!index?.servers.some(s => s.kid === kid);
  const W = { kid, tracked, s: { ...K.by[kid] }, boards: {}, alliances: [], al: {}, by: {}, fs: [], at: K.at, map: tracked };
  const person = (c, o) => c ? Object.assign(W.by[c] ??= { c, ranks: {} }, Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ''))) : null;
  const ally = (aid, o) => { if (!aid) return; if (!W.al[aid]) W.alliances.push(W.al[aid] = { aid }); Object.assign(W.al[aid], Object.fromEntries(Object.entries(o).filter(([, v]) => v != null))); };
  if (tracked) {
    const [S, R, P, F, C, M] = await Promise.all(['states', 'roster', 'players', 'facilities', 'cities', 'skins'].map(d => get(`${d}/${kid}.json`)));
    if (S) { W.s = { ...S.state, ...{ rank: W.s.rank }, kid }; W.at = S.fetched_at; }
    for (const [aid, abbr, name, fl] of M?.al || []) ally(aid, { abbr, name, flag: fl });
    for (const [c, u, n, p, f, al, x, y, sk, sh] of M?.rows || []) person(c, { u, n, p, f, a: al, x, y, t: M.at, sk, sh });
    for (const r of S?.boards.alliance_power || []) ally(r.aid, { abbr: r.abbr, name: r.name, power: r.score });
    for (const a of R?.alliances || []) ally(a.aid, { abbr: a.abbr, name: a.name, flag: a.flag_url, count: a.count, leader: a.leader_name });
    for (const m of R?.members || []) person(m.c, { u: m.u, n: m.n, p: m.p, f: m.f, k: m.k, r: m.r, a: m.a, v: m.v });
    for (const [b, rows] of Object.entries(S?.boards || {})) if (BOARD[b]) {
      W.boards[b] = rows.map(r => { person(r.chief_id, { u: r.uid, n: r.nick_name, a: r.aid }); return [r.chief_id, r.score]; });
    }
    for (const c of C?.rows || []) person(c.c, { x: c.x, y: c.y, t: c.t });
    for (const w of P?.players || []) {
      const p = w.player || {}, a = p.alliance;
      person(p.chief_id ?? w.chief_id, { u: p.uid, n: p.nick_name, p: p.power, f: p.furnace_level, k: p.kills, v: p.avatar_url, x: p.x || null, y: p.y || null, a: a?.aid, r: a?.rank_label, w, sh: p.shield_endtime && (w.fetched_at || P.fetched_at) > (M?.at || '') ? p.shield_endtime : null });
    }
    for (const c of C?.rows || []) if (!W.by[c.c]?.n) delete W.by[c.c]; // 예전 위치만 남고 이름을 모르는 사람은 떠난 유저라 지도에서 뺀다
    W.fs = F?.facilities || [];
    for (const f of W.fs) if (f.owner?.aid) ally(f.owner.aid, { abbr: f.owner.abbr, name: f.owner.name, flag: f.owner.flag_url });
    Object.assign(W, { pAt: P?.fetched_at, rAt: R?.fetched_at, fAt: F?.fetched_at, cAt: C?.fetched_at });
  } else {
    const [k, M] = await Promise.all([get(`k/${kid}.json`), get(`skins/${kid}.json`)]);
    W.map = !!(M?.rows || M?.c); W.all = !!M?.rows;
    for (const [aid, abbr, name, fl] of M?.al || []) ally(aid, { abbr, name, flag: fl });
    for (const [c, u, n, p, f, al, x, y, sk, sh] of M?.rows || []) person(c, { u, n, p, f, a: al, x, y, t: M.at, sk, sh });
    W.full = !!k;
    if (k) {
      W.at = k.fetched_at;
      for (const [aid, abbr, name, sc] of k.al) ally(aid, { abbr, name, power: sc });
      for (const [aid, f] of Object.entries(k.flags)) ally(aid, { flag: f[0], count: f[1], leader: f[2] });
      for (const [c, p] of Object.entries(k.p)) person(+c, { n: p[0], u: p[1], a: p[2] });
      for (const m of k.m) person(m[0], { u: m[1], n: m[2], p: m[3], f: m[4], k: m[5], r: m[6], a: m[7], v: m[8] });
      for (const [b, rows] of Object.entries(k.b)) if (BOARD[b]) W.boards[b] = rows;
    }
    for (const [c, x, y, sk] of M?.c || []) if (W.by[c]) person(c, { x, y, sk, t: M.at });
  }
  for (const [b, rows] of Object.entries(W.boards)) rows.forEach(([c, v], i) => {
    const m = W.by[c]; if (!m) return;
    m.ranks[b] = [i + 1, v];
    if (b === 'personal_power') m.p ??= v; if (b === 'kills') m.k ??= v; if (b === 'furnace') m.f ??= v;
  });
  const group = () => {
    W.members = Object.values(W.by).sort((a, b) => (b.p || 0) - (a.p || 0));
    const by = Object.groupBy ? Object.groupBy(W.members, m => m.a) : null;
    for (const a of W.alliances) a.members = by ? by[a.aid] || [] : W.members.filter(m => m.a === a.aid);
    W.alliances.sort((a, b) => (b.power || 0) - (a.power || 0));
  };
  group();
  // 지도에서 바로 받은 왕국 전원을 더한다
  W.addAll = j => {
    const t = j.stats?.location_updated_at ? new Date(j.stats.location_updated_at * 1000).toISOString() : new Date().toISOString(), cs = (j.cities || []).filter(c => c.fid && String(c.kid) === kid);
    if (!cs.length) return;
    for (const c of cs) person(c.fid, { u: c.uid, n: c.nick_name, p: c.power, f: c.stove_lv, r: W.by[c.fid]?.r || (c.alliance_rank ? 'R' + c.alliance_rank : null), x: c.x, y: c.y, t, sk: c.city_skin_id, sh: c.shield_endtime }).a = c.aid;
    const n = {}; for (const c of cs) n[c.aid] = (n[c.aid] || 0) + 1;
    for (const a of j.alliances || []) if (n[a.aid]) { const o = W.al[a.aid]; ally(a.aid, { abbr: a.abbr, name: a.name, flag: a.flag_url, power: o?.power ?? a.power_sum, count: o?.count ?? n[a.aid] }); }
    W.all = W.map = true; group();
  };
  return W;
}
// 작은 왕국은 순위에 든 사람만 저장해 두므로, 화면을 열 때 공개 지도에서 전원을 불러온다
async function loadAll(W) {
  if (W.tracked || W.all || !REFRESH) return;
  W.x4 ??= fetch(`${REFRESH}/x/m/${W.kid}`).then(r => r.ok ? r.json() : null).then(j => j && W.addAll(j)).catch(() => { W.x4 = null; });
  await Promise.race([W.x4, new Promise(r => setTimeout(r, 8000))]); // 늦으면 저장해 둔 것만 먼저 보여 준다
}

// ── 공용 조각 ────────────────────────────
const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${esc(k)}"${k === String(sel) ? ' selected' : ''}>${esc(v)}</option>`).join('');
const tile = (n, v, sub) => `<div class="tile"><dt>${n}</dt><dd>${v}${sub ? `<small>${sub}</small>` : ''}</dd></div>`;
const tagOf = (W, m) => W.al[m.a] ? `[${esc(W.al[m.a].abbr)}]` : '';
const out = (href, text) => `<a class="btn" href="https://whiteoutstats.com/${href}" target="_blank" rel="noopener">${text} ↗</a>`;
const li = (W, m, i, val) => `<a class="li" href="#/p/${W.kid}/${m.c}"><span class="no">${i}</span>${face(m.v)}<span class="nm"><b>${esc(m.n)}</b><small>${tagOf(W, m)} ${esc(W.al[m.a]?.name || '')}</small></span><span class="val">${val}</span></a>`;
const none = t => `<p class="sub">${t}</p>`;
const tabs = (items, cur) => `<nav class="tabs">${items.map(([h, n]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;

// 서버전 대결 화면. rows: [이름, 왼쪽, 오른쪽, 종류, 표시] 또는 '소제목'
const CASTLE = `<svg class="castle" viewBox="0 0 160 130" aria-hidden="true"><ellipse cx="80" cy="108" rx="70" ry="18" fill="#0006"/><path d="M8 88 80 56l72 32-72 34z" fill="#4a4658"/><path d="M8 88v10l72 32 72-32V88l-72 34z" fill="#2b2936"/><path d="M30 86 80 64l50 22-50 24z" fill="#7a2b22"/><path d="M38 86 80 68l42 18-42 20z" fill="#ff7a2d" opacity=".55"/><g fill="#5c566c"><path d="M10 92V66h16v30zM134 96V66h16v26zM70 124V98h20v26z"/></g><g fill="#3c3848"><path d="M8 66h20l-4-8H12zM132 66h20l-4-8h-12zM67 98h26l-5-9H72z"/></g><path d="M48 92V58l32-14 32 14v34l-32 14z" fill="#6f5446"/><path d="M80 44v62l32-14V58z" fill="#54402f"/><path d="M56 60V40l24-11 24 11v20L80 70z" fill="#8b6b55"/><path d="M80 29v41l24-10V40z" fill="#6b5040"/><g fill="#ffc24a"><path d="M62 72h7v13h-7zM91 72h7v13h-7zM65 47h6v10h-6zM89 47h6v10h-6zM76 112h8v10h-8z"/></g><path d="M80 2c9 10 15 14 12 24-2 6-7 8-12 8s-10-2-12-8c-3-9 6-11 5-19 4 2 5 5 5 9 3-3 4-8 2-14z" fill="#ff8a1f"/><path d="M80 15c5 5 7 8 6 12-1 4-3 5-6 5s-5-1-6-5c0-4 4-6 6-12z" fill="#ffe27a"/><path d="M8 58h20l-10-5zM132 58h20l-10-5zM52 41l28-13 28 13-28 11z" fill="#eaf4ff" opacity=".85"/></svg>`;
const CROWN = '<svg class="crown" viewBox="0 0 24 18" aria-label="우세"><path d="M2 16 0 4l7 5 5-9 5 9 7-5-2 12z" fill="currentColor"/></svg>';
const side = (pic, kind, name, sub, href) => `<a class="vs-s" href="${href}">${pic}<small>${kind}</small><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</a>`;
function duel(rows, la, lb, left = '', right = '', form = '') {
  let w = [0, 0, 0], h = '';
  for (const r of rows) {
    if (typeof r === 'string') { h += `<h3>${r}</h3>`; continue; }
    const [name, a, b, kind, show = fmt] = r;
    if (a == null && b == null) continue;
    let win = 0, diff = '';
    const both = isNum(a) && isNum(b) && kind === 'bar';
    if (both && a !== b) {
      win = a > b ? 1 : 2; w[win]++;
      const lo = Math.min(a, b), hi = Math.max(a, b);
      if (lo > 0) diff = hi / lo >= 2 ? U.times((hi / lo).toFixed(1)) : U.pctd(((hi / lo - 1) * 100).toFixed(1));
    }
    const p = both && a >= 0 && b >= 0 && a + b > 0 ? Math.min(96, Math.max(4, a / (a + b) * 100)) : null;
    const exact = v => isNum(v) ? v.toLocaleString() : '–';
    h += `<div class="fight" title="${esc(exact(a))} / ${esc(exact(b))}"><span class="fa${win === 1 ? ' win' : ''}">${win === 1 ? CROWN : ''}${show(a)}</span><span class="fn">${name}</span><span class="fb${win === 2 ? ' win' : ''}">${show(b)}${win === 2 ? CROWN : ''}</span>${p != null ? `<div class="fbar"><i style="width:${p.toFixed(1)}%"></i></div>${diff ? `<small>${diff}</small>` : ''}` : ''}</div>`;
  }
  const t = w[1] + w[2], lead = w[1] === w[2] ? '' : w[1] > w[2] ? la : lb;
  const score = t ? `<p class="score"><b class="${w[1] > w[2] ? 'up' : ''}">${w[1]}</b><span>${lead ? U.lead(esc(lead)) : '막상막하'}</span><b class="${w[2] > w[1] ? 'up' : ''}">${w[2]}</b></p>` : '';
  return `<div class="arena">${left ? `<div class="vs-h">${left}<span class="vs-x" aria-label="대">VS</span>${right}</div>` : ''}${form}${score}<div class="fights">${h}</div></div>`;
}

function chart(el, series, least = 0) { // least: 눈금 사이의 최소 간격 (인원은 1)
  const all = series.flatMap(s => s.pts), days = [...new Set(all.map(p => p.x))].sort((a, b) => a - b);
  if (days.length < 2) { el.innerHTML = none('기록이 이틀치 이상 쌓이면 그래프가 나옵니다.'); return; }
  const W = Math.max(280, el.clientWidth), H = 220, L = 58, R = 12, T = 10, B = 26;
  let lo = Math.min(...all.map(p => p.v)), hi = Math.max(...all.map(p => p.v)); const pad = (hi - lo || hi || 1) * .1; lo -= pad; hi += pad;
  const raw = Math.max((hi - lo) / 4, least), p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(x => x * p10).find(x => x >= raw);
  lo = Math.max(0, Math.floor(lo / step) * step); hi = Math.ceil(hi / step) * step;
  const X = x => L + (x - days[0]) / (days.at(-1) - days[0]) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const [unit, mark] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K'], [1, '']].find(([u]) => hi >= u) || [1, ''], digits = Math.max(0, Math.ceil(-Math.log10(step / unit) - 1e-9)), tick = v => (v / unit).toFixed(digits) + mark;
  const day = x => { const d = new Date(x); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; }, col = ['var(--a)', 'var(--b)'];
  let g = ''; for (let v = lo; v <= hi + step / 2; v += step) g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${tick(v)}</text>`;
  el.innerHTML = `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="추이 그래프">${g}<text x="${L}" y="${H - 4}">${day(days[0])}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${day(days.at(-1))}</text><line class="cr" y1="${T}" y2="${H - B}" stroke="var(--sub)" visibility="hidden"/>${series.map((s, i) => s.pts.length ? `<polyline fill="none" stroke="${col[i]}" stroke-width="2" stroke-linejoin="round" points="${s.pts.map(p => X(p.x) + ',' + Y(p.v)).join(' ')}"/><circle cx="${X(s.pts.at(-1).x)}" cy="${Y(s.pts.at(-1).v)}" r="5" fill="${col[i]}" stroke="var(--card)" stroke-width="2"/>` : '').join('')}</svg><div class="tip" hidden></div></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cr = el.querySelector('.cr');
  svg.onpointermove = e => {
    const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width, d = days.reduce((p, x) => Math.abs(X(x) - mx) < Math.abs(X(p) - mx) ? x : p);
    cr.setAttribute('x1', X(d)); cr.setAttribute('x2', X(d)); cr.setAttribute('visibility', 'visible');
    tip.innerHTML = `${day(d)} ` + series.map(s => { const p = s.pts.find(p => p.x === d); return p ? `<b>${p.v.toLocaleString()}</b>` : ''; }).join(' / ');
    tip.hidden = false; const px = X(d) * r.width / W; tip.style.left = Math.max(0, px > r.width / 2 ? px - tip.offsetWidth - 10 : px + 10) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; cr.setAttribute('visibility', 'hidden'); };
}

const SLOT = {
  helmet: 'M4 16v-4a8 8 0 0 1 16 0v4h-5l-1-4h-4l-1 4z', gloves: 'M8 21v-5l-4-5 2-2 2 2V4h2v6h1V3h2v7h1V4h2v7h1V7h2v9l-2 5z',
  armor: 'M8 3l4 2 4-2 5 4-3 4v10H6V11L3 7z', boots: 'M8 3h7v10l5 3v5H7z', weapon: 'M21 3l-9 9-2-2 8-7zM9 11l4 4-2 1 1 2-2 2-2-2-3 3-2-2 3-3-2-2 2-2 2 1z',
};
// 게임 장비 칸의 병종 표시. 어두운 테두리 위에 흰 그림을 한 번 더 그린다
const inked = (d, w = 0) => `<g stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${d}" stroke="#123f66" stroke-width="${w + 3}"/><path d="${d}" stroke="#fff" stroke-width="${w}"/></g>`;
const tip = d => `<path d="${d}" fill="#fff" stroke="#123f66" stroke-width="1.5" stroke-linejoin="round"/>`;
const ARM = {
  1: ['방패병', tip('M20 7.5q5 2.6 10 2.6v11.4q0 8-10 13-10-5-10-13V10.1q5 0 10-2.6z') + '<path d="M20 11q3.4 1.6 7 2v8.5q0 5.6-7 9.4-7-3.8-7-9.4V13q3.600-.4 7-2z" fill="#2477b3"/><path d="M20 11v19.900q-7-3.800-7-9.400V13q3.600-.4 7-2z" fill="#7fd0f5"/><path d="M20 11v19.900" stroke="#fff" stroke-width="2"/>'],
  2: ['창병', inked('M18 16.500 30 32', 3.4) + tip('M9 6.500 25.500 12.300 20.600 16 18.600 18.900 13.200 23z') + '<path d="M10.800 8.600 18.600 17.200" stroke="#8fc4e4" stroke-width="1.300"/>'],
  3: ['궁병', inked('M9 29.500 31.500 11.500', 1.2) + inked('M9 29.500C5.500 20 8.500 14 13 11.500 18 8 25 7.500 31.500 11.500', 2.8) + inked('M15 12.500 29.500 31.500', 2.2) + inked('M25.800 31.200 29.500 31.500 30 27.700', 1.6) + tip('M9.500 5.500 19 9.500 12.500 15.500z')],
};
const armBadge = a => `<svg class="gb" viewBox="0 0 40 45" role="img" aria-label="${a[0]}"><path d="M4 2.500Q20-.5 36 2.500q3 .6 2.800 3.500L37 31q-.2 2-2 3.200L20 44 5 34.200Q3.200 33 3 31L1.200 6Q1 3.100 4 2.500z" fill="#103f68"/><path d="M4.500 4Q20 1.200 35.500 4q1.900.4 1.700 2.300L35.500 30.500q-.1 1.600-1.500 2.500L20 42 6 33q-1.400-.9-1.500-2.500L2.800 6.300Q2.600 4.400 4.500 4z" fill="#a5e3fb"/><path d="M5.500 5.500Q20 3 34.500 5.500q1.100.2 1 1.400L34 30q-.1 1-1 1.600L20 40 7 31.600Q6.100 31 6 30L4.500 6.900q-.1-1.200 1-1.400z" fill="#3a97d0"/><path d="M5.500 5.500Q20 3 34.500 5.500q1.100.2 1 1.400L34.800 18Q20 23 5.200 18L4.500 6.900q-.1-1.200 1-1.400z" fill="#56b7e8"/>${a[1]}</svg>`;
const svgI = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor"/></svg>`;
// 장비 그림은 gear/ 폴더 (부위 + 병종 번호, 전용 장비는 영웅 이름)
const EXG = { Hector: '글레이브', Gwen: '호프윙', Renee: '마법 환상 구체', Molly: 'Yeti Spirit' };
function gearTile(slot, name, lv, plus, cls, troop, art) {
  const arm = ARM[troop], red = cls === 'redg', p = red && plus >= 100 ? plus - 100 : plus; // 빨간 장비는 게임처럼 101부터 +1
  const tone = !red ? '' : ['', 'g20', 'g40', 'g60', 'g80', 'g100'][Math.min(5, Math.floor(p / 20))];
  return `<div class="gt ${cls}" title="${esc(name)}${arm ? ' ' + arm[0] : ''}">${art ? `<img src="gear/${art}.png" alt="" loading="lazy">` : svgI(SLOT[slot] || SLOT.armor)}${arm ? armBadge(arm) : ''}${p != null ? `<b class="gp ${tone}">+${esc(p)}</b>` : ''}<span>Lv.${esc(lv ?? 0)}</span></div>`;
}
// 영웅 등급: 5 노랑, 4 보라, 3 파랑. 등급이 빠진 데이터는 이름으로 안다
const HQ = Object.fromEntries([...['Smith', 'Eugene', 'Charlie', 'Cloris'].map(n => [n, 3]), ...['Sergey', 'Jessie', 'Patrick', 'Bahiti', 'Gina', 'Jasser', 'Seo-yoon', 'Ling Xue', 'Lumak Bokan', 'Walis Bokan'].map(n => [n, 4])]);
const heroCard = h => `<a class="hc q${Math.min(5, Math.max(3, h.quality || HQ[h.name] || 5))}" href="#/hero/${encodeURIComponent(h.name)}"><div class="hh">${img(h.icon, 'hp', PERSON)}<div><h3>${esc(KO[h.name] || HERO[h.name] || h.name)}</h3><div class="stars" aria-label="${esc(U.stars(h.stars))}">${'★'.repeat(Math.min(5, h.stars || 0))}</div><dl><dt>성급</dt><dd>${h.stars == null ? '–' : esc(U.stars(h.stars))}</dd><dt>영웅 레벨</dt><dd>${esc(h.level ?? '–')}</dd><dt>전용 장비 레벨</dt><dd>${esc(h.exclusive_gear_level || '–')}</dd><dt>슬롯</dt><dd>${esc(h.position ?? '–')}</dd></dl></div></div><p class="gl">장비</p><div class="gts">${h.exclusive_gear_level ? gearTile('weapon', EXG[h.name] || h.exclusive_gear?.name || '전용 장비', h.exclusive_gear_level, null, 'exg', null, EXG[h.name] && h.name.toLowerCase()) : ''}${(h.gear || []).map(g => { const s = String(g.slot).toLowerCase(); return gearTile(s, `${GEAR[s] || ''} ${g.name || ''}`, g.refine_level, g.enhancement_level ?? 0, g.red ? 'redg' : g.quality >= 5 ? 'gold' : g.quality === 4 ? 'epic' : 'rare', g.troop, GEAR[s] && ARM[g.troop] ? s + g.troop : ''); }).join('')}</div></a>`;
const LB = { 'Personal Power': 'personal_power', 'Kill Count': 'kills', 'Furnace Level': 'furnace', 'Migrant Score': 'migrant_score', 'The Labyrinth': 'labyrinth', 'Exploration Stage': 'rebel_conquest', 'Island Prosperity': 'island_prosperity', 'Land of Heroes': 'land_of_heroes', 'Cave of Monsters': 'cave_of_monsters', 'Charm Mine': 'charm_mine', 'Research Center': 'research_center', 'Gear Forge': 'gear_forge', 'Gaia Heart': 'gaia_heart' };

// ── 1. 전체 왕국 ──────────────────────────
const L = { q: '', band: '', sort: 'power-d', size: 24, page: 1 };
async function pageKingdoms() {
  const K = await kingdoms(), tot = f => K.list.reduce((s, k) => s + (k[f] || 0), 0);
  const main7 = { 'power-d': '전투력 높은 순', 'power-a': '전투력 낮은 순', 'player_count-d': '유저 많은 순', 'player_count-a': '유저 적은 순', 'kid-a': '왕국 번호 작은 순', 'kid-d': '왕국 번호 큰 순', 'power_gain_7d-d': '7일 성장 높은 순' };
  const sorts = `<optgroup label="자주 쓰는 정렬">${opts(main7, L.sort)}</optgroup><optgroup label="다른 기준 (높은 순)">${opts(Object.fromEntries(KSTAT.filter(x => x[0] !== 'health' && !main7[x[0] + '-d']).map(([k, n]) => [k + '-d', n])), L.sort)}</optgroup>`;
  main.innerHTML = `<section class="hero home"><img class="biglogo" src="planet.jpg" alt="화이트아웃 서바이벌"><div><h1>모든 왕국을 한눈에</h1><dl class="stats"><div><dt>왕국</dt><dd>${K.list.length.toLocaleString()}</dd></div><div><dt>플레이어</dt><dd>${tot('player_count').toLocaleString()}</dd></div><div><dt>맵 인원</dt><dd>${tot('active_players').toLocaleString()}</dd></div></dl></div></section>
  ${findForm()}<section class="uf kf"><h2>왕국 찾기</h2><div class="bar-f"><input id="q" type="search" placeholder="왕국 번호 (예: 3730, 1-20)" value="${esc(L.q)}" aria-label="왕국 번호 검색"><select id="band" aria-label="순위 구간">${opts({ '': '모든 순위', '1-20': '1–20위', '21-50': '21–50위', '51-100': '51–100위', '101-500': '101–500위', '501-1000': '501–1000위', '1001-99999': '1001위 이하' }, L.band)}</select><select id="sort" aria-label="정렬 기준">${sorts}</select><select id="size" aria-label="한 번에 볼 개수">${opts({ 12: '12개', 24: '24개', 48: '48개', 96: '96개' }, L.size)}</select></div></section><div id="res"></div>`;
  const draw = () => {
    let rows = K.list; const q = L.q.replace(/[#\s]/g, ''), m = q.match(/^(\d+)[-–~](\d+)$/);
    if (m) rows = rows.filter(k => +k.kid >= +m[1] && +k.kid <= +m[2]); else if (q) rows = rows.filter(k => k.kid.startsWith(q)).sort((a, b) => (b.kid === q) - (a.kid === q));
    if (L.band) { const [a, b] = L.band.split('-'); rows = rows.filter(k => k.rank >= +a && k.rank <= +b); }
    if (!q || m) { const [f, d] = L.sort.split('-'), s = d === 'd' ? -1 : 1; rows = [...rows].sort((a, b) => (a[f] == null) - (b[f] == null) || (a[f] == null ? 0 : (a[f] - b[f]) * s)); }
    const pages = Math.max(1, Math.ceil(rows.length / L.size)); L.page = Math.min(L.page, pages);
    const key = L.sort.split('-')[0], extra = ['power', 'player_count', 'power_gain_7d', 'kid'].includes(key) ? 'hero_total' : key;
    $('#res').innerHTML = `<div class="kgrid">${rows.slice((L.page - 1) * L.size, L.page * L.size).map(k => `<a class="kc" href="#/k/${k.kid}"><span class="kh"><b>#${k.kid}</b><span>${U.kRank(k.rank.toLocaleString())}</span></span><dl><div><dt>총전투력</dt><dd>${fmt(k.power)}</dd></div><div><dt>7일 변화</dt><dd>${k.power_gain_7d > 0 ? '+' : ''}${fmt(k.power_gain_7d)}</dd></div><div><dt>플레이어</dt><dd>${fmt(k.player_count)}</dd></div><div><dt>${KNAME[extra]}</dt><dd>${fmt(k[extra])}</dd></div></dl></a>`).join('') || none('맞는 왕국이 없습니다.')}</div><div class="pager"><button class="btn" data-g="-1"${L.page < 2 ? ' disabled' : ''}>이전</button><span>${L.page} / ${pages}</span><button class="btn" data-g="1"${L.page >= pages ? ' disabled' : ''}>다음</button></div>`;
    $('#res').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { L.page += +b.dataset.g; draw(); scrollTo(0, 0); });
  };
  for (const k of ['q', 'band', 'sort', 'size']) $('#' + k).oninput = e => { L[k] = k === 'size' ? +e.target.value : e.target.value; L.page = 1; draw(); };
  $('#q').onkeydown = e => { const q = L.q.replace(/[#\s]/g, ''); if (e.key === 'Enter' && K.list.some(k => k.kid === q)) location.hash = '#/k/' + q; };
  bindFind(); draw();
}

// ── 유저 찾기 ──────────────────────────
// nameWords 와 색인 번호는 scripts/fetch.py 의 name_words, name_shards 와 같아야 한다
const nameWords = s => { const n = String(s ?? '').normalize('NFKC').toLowerCase(); return n.match(/[\p{L}\p{N}]+/gu) || [n.replace(/\s+/g, '')]; };
const findForm = (q = '', kid = '') => `<form class="uf" role="search"><h2>유저 찾기</h2><div><input id="uq" type="search" placeholder="닉네임 또는 영주 ID" value="${esc(q)}" aria-label="닉네임 또는 영주 ID" autocomplete="off"><input id="uk" inputmode="numeric" placeholder="왕국 번호 (선택)" value="${esc(kid)}" aria-label="왕국 번호, 안 적어도 됩니다"><button class="btn">찾기</button><button class="btn" name="map">지도에서 보기</button></div></form>`;
const bindFind = () => { $('.uf').onsubmit = e => { e.preventDefault(); const q = $('#uq').value.trim(), k = $('#uk').value.replace(/\D/g, ''), map = e.submitter?.name === 'map'; if (q) location.hash = `#/find/${encodeURIComponent(q)}${k || map ? '/' + k : ''}${map ? '/map' : ''}`; else if (k) location.hash = `#/k/${k}/${map ? 'map' : 'players'}`; else if (map) { mapCam = null; location.hash = '#/map'; } else $('#uq').focus(); }; };
const WAIT = '전체 유저에서 더 찾는 중…';
// 찾은 유저 줄: [왕국, 영주 ID, 닉네임, 연맹, 전투력, 사진]
const pRow = (W, m) => [+W.kid, m.c, m.n, W.al[m.a]?.abbr, m.p, m.v];
function hits(q, kid) {
  const h = { want: nameWords(q).join(''), isId: /^\d{4,}$/.test(q), same: [], near: [], byId: [] };
  h.put = r => { const w = nameWords(r[2]), n = w.join(''); if (n === h.want) h.same.push(r); else if (kid ? n.includes(h.want) : w.some((_, i) => i < 4 && w.slice(i).join('').startsWith(h.want))) h.near.push(r); };
  h.add = rows => { const have = new Set([...h.byId, ...h.same, ...h.near].map(r => +r[1])); for (const r of rows) { found[r[1]] = r; if (have.has(+r[1])) continue; have.add(+r[1]); if (h.isId && String(r[1]) === q) h.byId.push(r); else h.put(r); } };
  return h;
}
// 모아 둔 색인에서 찾기
async function seek(q, h) {
  if (h.isId) { const k = (await get(`search/i/${+q % 256}.json`))?.[q]; if (k) { const W = await world(String(k)), m = W.by[q]; if (m) h.byId.push(pRow(W, m)); } }
  const c = [...h.want]; for (const r of await get(`search/n/${(c[0].codePointAt(0) * 31 + (c[1]?.codePointAt(0) || 0)) % 256}.json`) || []) h.put(r);
}
// whiteoutstats 전체 검색 (한 번에 100명까지 준다). 안 되면 null
const wide = q => fetch(`${REFRESH}/x/s?q=${encodeURIComponent(q)}`).then(r => r.ok ? r.json() : null).catch(() => null);
async function pageFind(q = '', kid = '', as = '') {
  const my = seq, info = await get('search/info.json');
  if (my !== seq) return;
  main.innerHTML = `<section class="hero"><h1>유저 찾기</h1><p>${U.found((info?.count || 0).toLocaleString())}</p></section>${findForm(q, kid)}<div id="ur">${q ? none('찾는 중…') : none('닉네임이나 영주 ID를 적어 주세요. 왕국 번호를 알면 같이 적으면 더 빨리 찾습니다.')}</div>`;
  bindFind(); if (!q) return;
  const h = hits(q, kid), { want, isId, same, near, byId, put } = h;
  if (kid) {
    const W = await world(kid); await loadAll(W); if (my !== seq) return;
    for (const m of Object.values(W.by)) if (isId && String(m.c) === q) byId.push(pRow(W, m)); else put(pRow(W, m));
  } else await seek(q, h);
  if (my !== seq) return;
  // '지도에서 보기'로 찾으면 누를 때 지도로 가고, 한 명뿐이면 바로 그 도시를 연다
  const map = as === 'map'; if (map) for (const r of [...byId, ...same, ...near]) found[r[1]] ??= r;
  const to = r => map ? `#/k/${r[0]}/map/p${r[1]}` : `#/p/${r[0]}/${r[1]}`;
  const jump = () => { const hit = [byId, same, near].find(l => l.length); if (!map || hit?.length !== 1) return false; location.replace(to(hit[0])); return true; };
  if ((kid || byId.length) && jump()) return;
  const order = (a, b) => a[0] - b[0] || (b[4] || 0) - (a[4] || 0); same.sort(order); near.sort(order); // 작은 왕국부터
  const list = (t, rows, max) => rows.length ? `<section class="card"><h2>${t} ${U.p(rows.length.toLocaleString())}</h2>${rows.slice(0, max).map(r => `<a class="li ur" href="${to(r)}"><span class="kno">#${r[0]}</span>${face(r[5])}<span class="nm"><b>${esc(r[2])}</b><small>${r[3] ? `[${esc(r[3])}] ` : ''}ID ${r[1]}</small></span><span class="val">${r[4] ? fmt(r[4]) : ''}</span></a>`).join('')}${rows.length > max ? `<div class="pager"><button class="btn" data-more>더 보기</button></div>` : ''}</section>` : '';
  let max = 50, note = '';
  const draw = () => {
    $('#ur').innerHTML = (note && none(note)) + (map && byId.length + same.length + near.length ? none('유저를 누르면 지도에서 위치를 보여 줍니다.') : '') + (list('영주 ID가 같은 유저', byId, max) + list('닉네임이 같은 유저', same, max) + list('비슷한 닉네임', near, max) || note !== WAIT && `<section class="card"><p style="margin:0"><b>찾지 못했습니다.</b> 닉네임을 앞 글자부터 정확히 적거나 왕국 번호를 같이 적어 보세요. 아직 수집하지 않은 유저일 수도 있습니다.</p></section>` || '');
    $('#ur').querySelectorAll('[data-more]').forEach(b => b.onclick = () => { max += 100; draw(); });
  };
  // 아직 모으지 못한 유저: whiteoutstats 전체 검색에서 더 찾는다 (한 번에 100명까지 준다)
  if (kid || !REFRESH || want.length < 2) return draw();
  note = WAIT; draw();
  const more = await wide(q);
  if (my !== seq) return;
  note = !more ? '전체 검색이 잠시 되지 않아 모아 둔 유저만 나옵니다. 잠시 뒤에 다시 찾아 주세요.' : more.length >= 100 ? '같은 이름이 많아 일부만 나옵니다. 왕국 번호를 같이 적으면 그 왕국의 모든 유저 중에서 찾습니다.' : '';
  h.add(more || []);
  if (!note && jump()) return;
  same.sort(order); near.sort(order); draw();
}
const found = {}; // 전체 검색에서 찾은 유저 (프로필을 처음 열 때 씀)

// ── 연맹 현황 ──────────────────────────
// 줄과 날짜별 기록의 모양은 scripts/ally.py 에 적혀 있다
const badge = n => flag(n && `/assets/icons/alliance_badge_${n}.png`);
const Y = { q: '', kid: '', sort: 'power', size: 24, page: 1 };
const YSORT = { power: '전투력 높은 순', power_lo: '전투력 낮은 순', count: '인원 많은 순', count_lo: '인원 적은 순', avg: '평균 전투력 높은 순', avg_lo: '평균 전투력 낮은 순', gain: '전투력 많이 오른 순', loss: '전투력 많이 내린 순' };
const dayOf = d => Date.parse(d) / 864e5;
function allyRow([kid, aid, tag, name, fl, count, line]) {
  const at = line.flatMap((v, i) => v == null ? [] : i), a = at[0], b = at.at(-1), power = line[b] * 1e6, gain = b > a ? power - line[a] * 1e6 : null;
  return { kid, aid, tag, name, fl, count, line, power, avg: count && Math.round(power / count), days: b - a, gain, loss: gain && -gain };
}
// 왕국 파일의 기록에서 최근 8일을 목록과 같은 모양으로 꺼낸다
const allyRows = (kid, t) => { const end = dayOf(t.days.at(-1)); return Object.entries(t.a).filter(([, a]) => a[3].at(-1) != null).map(([aid, a]) => { const line = Array(8).fill(null); t.days.forEach((d, i) => { const k = 7 - end + dayOf(d); if (k >= 0) line[k] = a[3][i]; }); return allyRow([kid, aid, a[0], a[1], a[2], a[4].at(-1), line]); }); };
function spark(line) {
  const p = line.flatMap((v, i) => v == null ? [] : [[i, v]]); if (p.length < 2) return '';
  const lo = Math.min(...p.map(r => r[1])), hi = Math.max(...p.map(r => r[1])), mid = (lo + hi) / 2, half = Math.max(hi - lo, hi * .03) / 2, x0 = p[0][0], w = p.at(-1)[0] - x0;
  return `<svg class="spk" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p.map(([x, v]) => `${((x - x0) / w * 100).toFixed(1)},${(15 - (v - mid) / half * 12).toFixed(1)}`).join(' ')}"/></svg>`;
}
const signed = v => (v > 0 ? '+' : '') + fmt(v);
const allyCard = (a, rank) => `<a class="kc yc" href="#/k/${a.kid}/a/${a.aid}"><span class="yh">${badge(a.fl)}<span><b>[${esc(a.tag)}] ${esc(a.name)}</b><small>왕국 #${esc(a.kid)}${rank ? ` · ${U.r(rank.toLocaleString())}` : ''}</small></span></span><dl><div><dt>전투력</dt><dd>${fmt(a.power)}</dd></div><div><dt>${a.days ? U.chg(a.days) : '변화'}</dt><dd>${signed(a.gain)}</dd></div><div><dt>인원</dt><dd>${a.count ? U.p(a.count) : '–'}</dd></div><div><dt>평균 전투력</dt><dd>${fmt(a.avg)}</dd></div></dl>${spark(a.line)}</a>`;
// 처음에는 상위 목록(ally.json)만 받고, 그 밖의 쪽이나 다른 정렬이 필요할 때 전체 목록(ally/list/)을 한 번 받는다
const allyIndex = (T, list) => { T.list = list; T.rank = new Map(list.map((a, i) => [+a.aid, i + 1])); };
const allyFull = T => T.full ??= Promise.all(Array.from({ length: T.parts || 0 }, (_, i) => get(`ally/list/${i}.json`))).then(p => {
  if (!T.parts || p.some(x => !x)) { T.full = null; return; } // 나눈 파일이 아직 없으면 상위 목록만 쓴다
  allyIndex(T, p.flat().map(allyRow)); T.whole = true;
});
async function pageAlly() {
  const my = seq, [K, T] = await Promise.all([kingdoms(), get('ally.json')]);
  if (my !== seq) return;
  if (!T) { main.innerHTML = `<section class="hero"><h1>연맹 현황</h1></section>${none('아직 데이터가 없습니다.')}`; return; }
  if (!T.list) allyIndex(T, T.rows.map(allyRow));
  main.innerHTML = `<section class="hero"><h1>연맹 현황</h1><p>${U.allyAll(T.count.toLocaleString(), T.kingdoms.toLocaleString())}</p></section>
  <section class="uf kf yf"><h2>연맹 찾기</h2><div class="bar-f"><input id="q" type="search" placeholder="연맹 태그 또는 이름" value="${esc(Y.q)}" aria-label="연맹 태그 또는 이름" autocomplete="off"><input id="kid" inputmode="numeric" placeholder="왕국 번호 (선택)" value="${esc(Y.kid)}" aria-label="왕국 번호, 안 적어도 됩니다"><select id="sort" aria-label="정렬 기준">${opts(YSORT, Y.sort)}</select><select id="size" aria-label="한 번에 볼 개수">${opts({ 12: '12개', 24: '24개', 48: '48개', 96: '96개' }, Y.size)}</select></div></section><div id="res"></div>
  ${none('전투력은 지도에 있는 연맹원의 전투력을 더한 값이라 게임 속 연맹 전투력과 조금 다를 수 있습니다.')}`;
  let turn = 0, rows = [], total = 0; // total: 상위 목록만 받았을 때 쪽 수를 셀 전체 연맹 수
  const draw = () => {
    const pages = Math.max(1, Math.ceil(Math.max(rows.length, total) / Y.size)); Y.page = Math.max(1, Math.min(Y.page, pages));
    $('#res').innerHTML = rows.length ? `<div class="kgrid">${rows.slice((Y.page - 1) * Y.size, Y.page * Y.size).map(a => allyCard(a, T.rank.get(+a.aid))).join('')}</div><div class="pager"><button class="btn" data-g="-1"${Y.page < 2 ? ' disabled' : ''}>이전</button><span><input id="pg" type="number" min="1" max="${pages}" value="${Y.page}" aria-label="쪽 번호"> / ${pages.toLocaleString()}</span><button class="btn" data-g="1"${Y.page >= pages ? ' disabled' : ''}>다음</button></div>` : none('맞는 연맹이 없습니다.');
    if (K.by[Y.kid]) $('#res').insertAdjacentHTML('beforeend', `<p><a class="btn" href="#/k/${Y.kid}/alliances">${U.allyOf(Y.kid)}</a></p>`);
    const turnTo = n => { Y.page = n; (Y.page * Y.size > rows.length ? go : draw)(); scrollTo(0, 0); };
    $('#res').querySelectorAll('[data-g]').forEach(b => b.onclick = () => turnTo(Y.page + +b.dataset.g));
    const pg = $('#pg'); if (pg) pg.onchange = () => turnTo(Math.max(1, Math.min(pages, parseInt(pg.value) || 1)));
  };
  const find = async () => {
    const t = ++turn, want = nameWords(Y.q).join(''), c = [...want], kid = Y.kid, [key, lo] = Y.sort.split('_');
    let list = T.list;
    if (kid) { const f = K.by[kid] && await get(`ally/${kid}.json`); list = f ? allyRows(kid, f) : (K.by[kid] && (await get(`k/${kid}.json`))?.al || []).map(([aid, tag, name, p]) => T.list[T.rank.get(aid) - 1] || allyRow([kid, aid, tag, name, '', null, [p / 1e6]])); }
    else if (c.length > 1) list = (await get(`search/a/${(c[0].codePointAt(0) * 31 + c[1].codePointAt(0)) % 256}.json`) || []).map(allyRow);
    else if (!T.whole && T.parts && (Y.sort !== 'power' || c.length || Y.page * Y.size > T.list.length)) { $('#res').innerHTML = none('전체 연맹을 불러오는 중…'); await allyFull(T); list = T.list; }
    if (t !== turn || my !== seq) return;
    total = !kid && !want && !T.whole && Y.sort === 'power' ? T.count : 0;
    const same = a => a.tag?.toLowerCase() === Y.q.toLowerCase().replace(/[[\]\s]/g, '');
    if (want) list = list.filter(a => { const w = nameWords(`${a.tag} ${a.name}`); return w.some((_, i) => w.slice(i).join('').startsWith(want)); });
    // 값이 없는 연맹은 높은 순이든 낮은 순이든 맨 뒤에 둔다
    rows = [...list].sort((a, b) => (want ? same(b) - same(a) : 0) || (a[key] == null) - (b[key] == null) || (lo ? a[key] - b[key] : b[key] - a[key]) || (lo ? -1 : 1) * ((T.rank.get(+a.aid) ?? 1e9) - (T.rank.get(+b.aid) ?? 1e9)));
    draw();
  };
  const go = () => find().catch(() => { if (my === seq) $('#res').innerHTML = none('데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.'); });
  let timer;
  for (const k of ['q', 'kid', 'sort', 'size']) $('#' + k).oninput = e => { const v = e.target.value; Y[k] = k === 'size' ? +v : k === 'kid' ? v.replace(/\D/g, '') : v.trim(); Y.page = 1; clearTimeout(timer); timer = setTimeout(go, k === 'q' || k === 'kid' ? 250 : 0); };
  await go();
}
// 연맹 화면에 이어 붙이는 날짜별 변화, 모집 정보, 곰 사냥 시각. 늦게 오는 것이 있어 따로따로 채운다
const langName = s => { // 원본은 영어 이름으로 준다
  if (s === 'All languages') return '모든 언어';
  const en = new Intl.DisplayNames('en', { type: 'language' }), c = ['en', 'ko', 'ja', 'zh-Hans', 'zh-Hant', 'de', 'fr', 'es', 'pt', 'ru', 'tr', 'it', 'pl', 'th', 'id', 'ar', 'vi', 'nl', 'uk', 'ms', 'sv', 'cs', 'ro', 'hu', 'el', 'fa', 'hi'].find(c => en.of(c) === s);
  return c ? new Intl.DisplayNames(LOC, { type: 'language' }).of(c) : s;
};
async function bears(W, aid) {
  const T = await get(`terr/${W.kid}.json`), DAY = 86400, now = Date.now() / 1000;
  const B = T?.ts > now - DAY * 2 ? { ts: T.ts, t: T.t.filter(r => T.a[r[2]]).map(r => [T.a[r[2]][0], r[3], r[5]]) } : REFRESH && await fetch(`${REFRESH}/x/b/${W.kid}`).then(r => r.ok ? r.json() : null);
  // 자료를 받은 때에 이미 지난 시각이면 사냥을 쉬는 연맹이다. 사냥은 이틀마다 같은 시각에 열린다
  return (B?.t || []).filter(r => String(r[0]) === aid && r[2] > B.ts).map(([, type, at]) => [type === 19 ? 2 : 1, at + Math.max(0, Math.ceil((now - at) / DAY / 2)) * DAY * 2]).sort((a, b) => a[1] - b[1]);
}
function allyExtra(W, aid) {
  const put = (id, job, html) => Promise.resolve(job).then(v => { const el = $(id); if (el && v && location.hash.includes(`/a/${aid}`)) html(el, v); }).catch(() => { });
  put('#yd', get(`ally/${W.kid}.json`), (el, t) => {
    const a = t.a[aid], pts = k => t.days.flatMap((d, i) => a?.[k][i] == null ? [] : { x: Date.parse(d), v: a[k][i] * (k === 3 ? 1e6 : 1) }), p = pts(3), last = p.at(-1);
    el.innerHTML = '<section class="card"><h2>전투력 추이</h2><div></div></section><section class="card"><h2>인원 추이</h2><div></div></section>';
    chart(el.children[0].lastChild, [{ pts: p }]); chart(el.children[1].lastChild, [{ pts: pts(4) }], 1);
    $('#yt').insertAdjacentHTML('beforeend', [1, 7, 30].map(n => { const b = p.findLast(q => q.x <= last.x - n * 864e5); return b && last.x - b.x < (n + 2) * 864e5 ? tile(U.chg((last.x - b.x) / 864e5), signed(last.v - b.v)) : ''; }).join(''));
  });
  put('#yj', REFRESH && fetch(`${REFRESH}/x/a/${aid}`).then(r => r.ok ? r.json() : null), (el, r) => {
    const JOIN = { Open: '바로 가입', 'Apply Only': '승인 필요' };
    if (r.join) el.innerHTML = `<section class="card"><h2>모집 정보</h2><dl class="tiles">${[['가입 방식', JOIN[r.join] || esc(r.join)], ['언어', r.lang && esc(langName(r.lang))], ['최소 용광로', r.lv && furnace(r.lv)], ['최소 전투력', r.pw && fmt(r.pw)], ['빈자리', r.max && r.n != null && U.p(Math.max(0, r.max - r.n))]].filter(x => x[1]).map(x => tile(...x)).join('')}</dl>${r.about ? `<p class="about" dir="auto">${esc(r.about)}</p>` : ''}</section>`;
  });
  put('#yb', bears(W, aid), (el, b) => { if (b.length) el.innerHTML = `<section class="card"><h2>🐻 다음 곰 사냥</h2><dl class="tiles">${b.map(([n, at]) => tile(U.trap(n), when(at * 1000))).join('')}</dl></section>`; });
}

// ── 2. 전체 순위 ──────────────────────────
async function pageTop() {
  const t = await get('top.json');
  main.innerHTML = `<section class="hero"><h1>전체 순위</h1><p>${U.topBasis(fmt((t?.count || 0) + 1))}</p></section>` + (t ? `<div class="two"><section class="card"><h2>플레이어 100</h2>${t.players.map((r, i) => `<a class="li" href="#/p/${r[0]}/${r[1]}"><span class="no">${i + 1}</span>${face(r[5])}<span class="nm"><b>${esc(r[2])}</b><small>${r[3] ? `[${esc(r[3])}] ` : ''}왕국 #${esc(r[0])}</small></span><span class="val">${fmt(r[4])}</span></a>`).join('')}</section><section class="card"><h2>연맹 100</h2>${t.alliances.map((r, i) => `<a class="li" href="#/k/${r[0]}/a/${r[1]}"><span class="no">${i + 1}</span>${flag(r[5])}<span class="nm"><b>[${esc(r[2])}] ${esc(r[3])}</b><small>왕국 #${esc(r[0])}</small></span><span class="val">${fmt(r[4])}</span></a>`).join('')}</section></div>` : none('아직 데이터가 없습니다.'));
}

// ── 3. 왕국 ─────────────────────────────
const KT = { '': '개요', players: '플레이어', alliances: '연맹', map: '지도', svs: 'SvS', moves: '이전 기록', changes: '변화' };
function kHead(W, tab) {
  const s = W.s;
  return `<section class="hero"><a class="back" href="#/">← 전체 왕국</a><h1>왕국 #${W.kid}</h1><p>${U.kHead(fmt(s.age_days), s.rank ? U.r(s.rank.toLocaleString()) : '–', fmt(s.health), when(W.at))}</p>${tabs(Object.entries(KT).filter(([k]) => W.tracked || (k === 'map' ? W.map : k === 'svs' || k === 'moves' ? !!REFRESH : true)).map(([k, n]) => [`#/k/${W.kid}${k ? '/' + k : ''}`, n]), `#/k/${W.kid}${tab ? '/' + tab : ''}`)}</section>`;
}
const wait = W => W.tracked || W.full ? '' : `<section class="card"><p style="margin:0"><b>이 왕국의 순위는 아직 수집 전입니다.</b> 전투력이 높은 왕국부터 차례로 받고 있습니다.</p></section>`;
let kBoard = 'personal_power';
// 왕국 개요에 붙이는 공개 정보: 관직, 용광로 분포, SvS 기록, 이번 주 신규
async function kingdomExtra(W) {
  if (!REFRESH) return;
  const box = document.createElement('div'); box.id = 'kx'; $('.acts')?.before(box);
  const x = W.x2 ??= await fetch(`${REFRESH}/x/k/${W.kid}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!x || !box.isConnected) return;
  const pyr = x.pyr?.tg || [], top = Math.max(1, ...pyr.map(p => p.count)), tot = pyr.reduce((s, p) => s + p.count, 0) || 1;
  const res = { won: '승리', lost: '패배', held: '방어' }, side = h => h.res === 'held' ? '방어' : h.castle === 'won' ? '승리' : '패배';
  box.innerHTML = `${x.court?.length ? `<section class="card"><h2>관직</h2><div class="court">${x.court.map(c => `<a href="#/p/${esc(c.k || W.kid)}/${esc(c.f)}"><span class="ct">${esc(tr(c.r))}</span><span class="cav"><img class="av" src="${esc(String(c.v || '').startsWith('/') ? sicon(c.v) : c.v || PERSON)}" data-d="${PERSON}" alt="" referrerpolicy="no-referrer">${c.i ? `<img class="ci" src="${esc(sicon(c.i))}" alt="" referrerpolicy="no-referrer">` : ''}</span><b>#${esc(c.k || W.kid)} ${c.a ? `[${esc(c.a)}]` : ''}${esc(c.n)}</b><small>${esc(c.tg || '')}</small></a>`).join('')}</div>${x.absorbed?.length ? `<p class="sub" style="margin:10px 0 0">병합된 왕국 포함: ${x.absorbed.map(k => `<a href="#/k/${k}">#${k}</a>`).join(', ')}</p>` : ''}</section>` : ''}`;
}

const RES = { conquered: ['점령', 'win'], held: ['방어', ''], lost: ['패배', 'lose'] };
const DAY = ['I', 'II', 'III', 'IV', 'V', 'VI'];
// SvS·이전 화면: 게임 느낌 (파란 얼음 판, 금색 숫자, 승패 배지)
const XK = W => W.x2 ??= fetch(`${REFRESH}/x/k/${W.kid}`).then(r => r.ok ? r.json() : null).catch(() => null);
const pct = (a, b) => (a || 0) + (b || 0) ? Math.round((a || 0) / ((a || 0) + (b || 0)) * 1000) / 10 : 50;
const vbar = (label, a, b, f = fmt) => `<div class="vr"><b class="${a >= b ? 'up' : ''}">${f(a)}</b><div><span>${esc(label)}</span><i><em style="width:${pct(a, b)}%"></em></i></div><b class="${b > a ? 'up' : ''}">${f(b)}</b></div>`;
const pill = (t, c) => `<span class="rz ${c}">${t}</span>`;
const FCL = l => /^FC(\d+)$/.test(l) ? fc(+l.slice(2)) : '<span class="fc0">FC 전</span>';
async function svsExtra(W, box) {
  if (!REFRESH) { box.innerHTML = ''; return; }
  box.className = 'svsx'; box.innerHTML = none('SvS 정보를 불러오는 중…');
  const x = await XK(W);
  if (!box.isConnected) return;
  if (!x) { box.innerHTML = none('SvS 정보를 불러오지 못했습니다. 잠시 뒤에 다시 열어 주세요.'); return; }
  const v = x.svs, last = (x.hist || []).find(h => h.days?.length), P = x.pyr, pyr = P?.tg || [], top = Math.max(1, ...pyr.map(p => p.count)), tot = pyr.reduce((s, p) => s + p.count, 0) || 1;
  const mine = last ? last.days.reduce((s, d) => s + (d[0] || 0), 0) : 0, theirs = last ? last.days.reduce((s, d) => s + (d[1] || 0), 0) : 0, H = x.hist || [];
  const kd = (k, me) => `<a class="kb ${me ? 'me' : 'op'}" href="#/k/${esc(k)}">${CASTLE}<b>#${esc(k)}</b><small>왕국 ${esc(k)}</small></a>`;
  const opp2 = v?.opp ?? last?.opp, withDays = last && (!v || String(last.opp) === String(v.opp)), D = n => (n || 0).toLocaleString();
  const rows = [...(v ? ['왕국 현황', ...v.cmp.map(([l, a, b]) => [esc(tr(l)), a, b, 'bar'])] : []), ...(withDays ? [U.prepAt(new Date(last.at * 1000).toLocaleDateString(LOC)), ['합계', mine, theirs, 'bar', D], ...last.days.map((d, i) => [U.day(i + 1, d[2] && d[2] !== 'done'), d[0] || 0, d[1] || 0, 'bar', D])] : [])];
  box.innerHTML = `${opp2 && rows.length ? `<section class="svsa"><p class="vst2"><b>${U.season(esc(v?.season ?? last?.season ?? ''))}</b>${v?.start ? ` · ${U.started(esc(v.start))}` : ''}</p>${duel(rows, '#' + W.kid, '#' + opp2, side(CASTLE, '왕국', '#' + W.kid, '', '#/k/' + W.kid), side(CASTLE, '왕국', '#' + esc(opp2), '', '#/k/' + esc(opp2)))}<p class="vst2"><a href="#/vs/${W.kid}/${esc(opp2)}">두 왕국 자세히 비교 →</a></p></section>` : ''}
  ${H.length ? `<section class="card"><h2>왕성 전투 기록</h2><div class="stt"><div class="g"><small>점령한 성</small><b>${x.won ?? 0}</b></div><div class="r"><small>잃은 성</small><b>${x.lost ?? 0}</b></div><div class="b"><small>준비전 승</small><b>${H.filter(h => h.prep === 'won').length}</b></div><div class="n"><small>준비전 패</small><b>${H.filter(h => h.prep === 'lost').length}</b></div></div>
    <div class="hl">${H.map(h => { const [rt, rc] = RES[h.res] || ['패배', 'lose']; return `<div class="hr ${rc}"><div class="hd"><b>${new Date(h.at * 1000).toLocaleDateString(LOC, { year: '2-digit', month: 'numeric', day: 'numeric' })}</b>${h.opp ? `<a href="#/k/${h.opp}">vs #${h.opp}</a>` : '<span>–</span>'}</div><div class="hx"><small>준비</small>${h.prep === 'won' ? pill('승리', 'win') : h.prep === 'lost' ? pill('패배', 'lose') : pill('–', '')}${h.s ? `<small class="sc">${fmt(h.s)} : ${fmt(h.os)}</small>` : ''}</div><div class="hx"><small>성</small>${pill(rt, rc || 'held')}</div><div class="hk">${h.n ? `<b>${h.a ? `<em>[${esc(h.a)}]</em>` : ''}${esc(h.n)}</b><small>${esc(tr(h.r || ''))}</small>` : '<small>기록 없음</small>'}</div></div>`; }).join('')}</div></section>` : ''}
  ${P ? `<section class="card"><h2>${U.active(fmt(P.tg_active ?? P.located))} <small class="sub">현재 지도에 있는 영주</small></h2><div class="stt"><div class="b"><small>상위 1명 전투력 비중</small><b>${P.top1_share ?? '–'}%</b></div><div class="b"><small>상위 10명</small><b>${P.top10_share ?? '–'}%</b></div><div class="b"><small>상위 20명</small><b>${P.top20_share ?? '–'}%</b></div><div class="n"><small>보호막 켠 영주</small><b>${P.shielded_pct ?? '–'}%</b></div></div>
    <h3 class="gl">용광로 분포</h3><div class="fcd">${pyr.map(p => `<div class="fr">${FCL(p.label)}<i><em style="width:${(p.count / top * 100).toFixed(1)}%"></em></i><b>${U.p(p.count.toLocaleString())}</b><small>${(p.count / tot * 100).toFixed(1)}%</small></div>`).join('')}</div></section>` : ''}`;
}

// 왕국을 옮긴 사람 한 줄. 상대 왕국을 모르면 새로 나타났거나 사라진 사람이다
const mvRow = (W, { c, n, tag, p, f, v, kid, at }, inn) => {
  const me = `<b>#${W.kid}</b>`, other = `<a href="#/k/${kid}">#${kid}</a>`, name = `${tag ? `<em>[${esc(tag)}]</em>` : ''}${esc(n || 'ID ' + c)}`;
  return `<div class="mv"><span class="mva">${face(v)}</span><span class="mvn"><b>${c ? `<a href="#/p/${inn ? W.kid : kid || W.kid}/${c}">${name}</a>` : name}</b><small>${at}</small></span><span class="mvf">${f ? furnace(f) : ''}</span><span class="mvk">${!kid ? inn ? '새로 나타남' : '지도에서 사라짐' : inn ? `${other}<i>→</i>${me}` : `${me}<i>→</i>${other}`}</span><span class="mvp">${fmt(p)}</span></div>`;
};
async function movesExtra(W, box) {
  box.innerHTML = none('이전 기록을 불러오는 중…');
  const [x, T] = await Promise.all([XK(W), W.x3 ??= fetch(`${REFRESH}/x/t/${W.kid}`).then(r => r.ok ? r.json() : null).catch(() => null)]);
  if (!box.isConnected) return;
  const row = (r, inn) => mvRow(W, { n: r[1], tag: r[2], p: r[3], f: r[4], v: r[5], kid: r[6], at: r[7] ? when(r[7] * 1000) : '' }, inn);
  const S = T?.totals;
  box.innerHTML = (`${T && (T.in?.length || T.out?.length) ? `<section class="vsh mvh"><div class="vst"><span>왕국 이전</span><b>${esc(T.season || '')}</b><small>${T.live ? '지금 이전 기간입니다' : '지난 이전 기간'}</small></div>
    ${S ? `<div class="mvs"><div class="in"><small>들어온 영주</small><b>${U.p(S.in)}</b><span>전투력 +${fmt(S.power_in)}</span></div><div class="net"><small>순증가</small><b>${U.p((S.net > 0 ? '+' : '') + S.net)}</b><span>${S.power_in >= S.power_out ? '+' : '−'}${fmt(Math.abs(S.power_in - S.power_out))}</span></div><div class="out"><small>나간 영주</small><b>${U.p(S.out)}</b><span>전투력 −${fmt(S.power_out)}</span></div></div>` : ''}</section>
    <div class="two">${T.in?.length ? `<section class="card"><h2><span class="tag in">IN</span>들어온 영주 ${U.p(T.in.length)}</h2>${T.in.map(r => row(r, 1)).join('')}</section>` : ''}${T.out?.length ? `<section class="card"><h2><span class="tag out">OUT</span>나간 영주 ${U.p(T.out.length)}</h2>${T.out.map(r => row(r, 0)).join('')}</section>` : ''}</div>` : ''}
  ${x?.week?.length ? `<section class="card"><h2><span class="tag new">NEW</span>이번 주 새로 온 영주 ${U.p(x.week.length)}</h2><div class="wkc">${x.week.map(w => `<span><b>${w.a ? `<em>[${esc(w.a)}]</em>` : ''}${esc(w.n)}</b><small>${esc(agoKo(w.ago))}</small></span>`).join('')}</div></section>` : ''}`).trim() || none('이전 기록이 아직 없습니다.');
}

async function pageKingdom(kid, tab = '', sub) {
  const W = await world(kid);
  if (!W.s.power) { main.innerHTML = `<section class="hero"><h1>왕국 #${esc(kid)}</h1><p>이 왕국을 찾지 못했습니다.</p></section>`; return; }
  if (['a', 'players', 'alliances', 'map'].includes(tab) && !W.tracked && !W.all && REFRESH) {
    const my = seq;
    main.innerHTML = kHead(W, tab === 'a' ? 'alliances' : tab) + none('왕국의 모든 유저를 불러오는 중…');
    await loadAll(W);
    if (my !== seq) return;
  }
  if (tab === 'a') return pageAlliance(W, sub);
  const head = kHead(W, tab);
  if (tab === 'players') return kPlayers(W, head);
  if (tab === 'map') return kMap(W, head, sub);
  if (tab === 'moves') { main.innerHTML = head + '<div id="mx"></div>'; return movesExtra(W, $('#mx')); }
  if (tab === 'svs') { if (!W.tracked) { main.innerHTML = head + '<div id="sx"></div>'; return svsExtra(W, $('#sx')); } return kSvs(W, head); }
  if (tab === 'changes') return kChanges(W, head);
  if (tab === 'alliances') {
    main.innerHTML = head + wait(W) + `<section class="card"><h2>연맹 순위</h2>${W.alliances.map((a, i) => allyLi(W, a, i + 1)).join('') || none('데이터가 없습니다.')}</section>`;
    return;
  }
  const avail = Object.fromEntries(Object.entries(BOARD).filter(([b]) => W.boards[b]?.length));
  if (!avail[kBoard]) kBoard = 'personal_power';
  main.innerHTML = head + `<div class="acts"><a class="btn" href="#/vs/${kid}">다른 왕국과 비교</a>${REFRESH || W.tracked ? `<a class="btn" href="#/k/${kid}/svs">SvS·성 전투 기록</a>` : ''}${REFRESH ? `<a class="btn" href="#/k/${kid}/moves">이전 기록</a>` : ''}</div><section class="card"><h2>왕국 정보</h2><dl class="tiles">${KSTAT.filter(([k]) => W.s[k] != null).map(([k, n]) => tile(n, fmt(W.s[k]))).join('')}</dl></section>${wait(W)}
  ${W.alliances.length ? `<div class="two"><section class="card"><div class="row"><h2>플레이어 순위</h2><select id="bd" aria-label="순위 종류">${opts(avail, kBoard)}</select></div><div id="bl"></div></section><section class="card"><div class="row"><h2>연맹 순위</h2></div>${W.alliances.slice(0, 20).map((a, i) => allyLi(W, a, i + 1)).join('')}</section></div>` : ''}${W.tracked ? '<section class="card"><h2>총전투력 추이</h2><div id="ch"></div></section>' : ''}`;
  if ($('#bd')) {
    const draw = () => $('#bl').innerHTML = (W.boards[kBoard] || []).slice(0, 100).map(([c, v], i) => W.by[c] ? li(W, W.by[c], i + 1, score(kBoard, v)) : '').join('') || none('데이터가 없습니다.');
    $('#bd').onchange = e => { kBoard = e.target.value; draw(); }; draw();
  }
  kingdomExtra(W);
  if (W.tracked) { const h = await get(`history/${kid}.json`); if ($('#ch')) chart($('#ch'), [{ pts: (h || []).filter(r => isNum(r.power)).map(r => ({ x: Date.parse(r.d), v: r.power })) }]); }
}
const allyLi = (W, a, i) => `<a class="li" href="#/k/${W.kid}/a/${a.aid}"><span class="no">${i}</span>${flag(a.flag)}<span class="nm"><b>[${esc(a.abbr)}] ${esc(a.name)}</b><small>${a.count ? U.members(a.count) : '&nbsp;'}${a.leader ? `, 맹주 ${esc(a.leader)}` : ''}</small></span><span class="val">${fmt(a.power)}</span></a>`;

function kPlayers(W, head) {
  let q = '', n = 60;
  main.innerHTML = head + wait(W) + `<div class="bar-f"><input id="q" type="search" placeholder="닉네임, 연맹 태그, 영주 ID" aria-label="플레이어 검색"></div><div id="res"></div>`;
  const draw = () => {
    const s = q.toLowerCase(), rows = s ? W.members.filter(m => `${m.n} ${W.al[m.a]?.abbr || ''} ${m.c}`.toLowerCase().includes(s)) : W.members;
    $('#res').innerHTML = `<p class="sub">${U.p(rows.length.toLocaleString())}${W.tracked ? ' (상위 연맹 40개 명단)' : W.all ? ' (지도에 있는 전원)' : ' (지금까지 모은 명단)'}</p><div class="pgrid">${rows.slice(0, n).map(m => `<a class="pc" href="#/p/${W.kid}/${m.c}">${face(m.v, 'm')}<span class="nm"><b>${esc(m.n)}</b><small>${tagOf(W, m)} 용광로 ${furnace(m.f)}</small><span>${fmt(m.p)}</span></span></a>`).join('')}</div>${rows.length > n ? '<div class="pager"><button class="btn" id="more">더 보기</button></div>' : ''}`;
    if ($('#more')) $('#more').onclick = () => { n += 120; draw(); };
  };
  $('#q').oninput = e => { q = e.target.value.trim(); n = 60; draw(); }; draw();
}

const EV = { out: '서버 이전', left: '연맹 탈퇴', new: '새로 등장', move: '연맹 이동', name: '닉네임 변경', fc: '용광로 상승' };
const evText = e => ({ out: U.evOut(esc(e.from), esc(e.to)), left: U.evLeft(esc(e.from)), new: U.evNew(esc(e.to)), move: U.evMove(esc(e.from), esc(e.to)), name: U.evName(esc(e.from)), fc: `${fc(e.from)} → ${fc(e.to)}` })[e.t] || '';
const md = d => d.slice(5).replace('-', '/');
async function kChanges(W, head) {
  const my = seq, T = await get(`track/${W.kid}.json`);
  if (my !== seq) return;
  main.innerHTML = head + '<div id="ev"></div><div id="tk"></div>';
  trackCards(W, T, $('#tk'));
  if (W.tracked) await rosterCards(W, $('#ev'));
}

// 모든 왕국: 지도를 하루에 한 번 비교한 기록 (scripts/track.py)
function trackCards(W, T, box) {
  if (!T?.days.length && !T?.out.length) { box.innerHTML = `<section class="card">${none('아직 기록이 없습니다. 하루에 한 번 지도를 비교해 기록합니다.')}</section>`; return; }
  const last = T.days.length - 1, cnt = k => T[k].filter(e => e[4]).reduce((o, e) => { o[e[0]] = (o[e[0]] || 0) + 1; return o; }, {}), ins = cnt('in'), outs = cnt('out');
  // 달마다 이동한 인원: 이름이 남은 기록 + 이름은 지우고 인원수만 남긴 지난 기록(past)
  const months = {}; for (const [m, v] of Object.entries(T.past || {})) months[m] = [...v];
  for (const [i, o] of [ins, outs].entries()) for (const [d, n] of Object.entries(o)) (months[d.slice(0, 7)] ??= [0, 0])[i] += n;
  const top = Object.entries(T.p).filter(([, r]) => r[last]).sort((a, b) => b[1][last] - a[1][last]).slice(0, 30);
  const rows = (k, inn) => T[k].slice().sort((a, b) => b[0].localeCompare(a[0]) || (b[3] || 0) - (a[3] || 0)).map(([d, c, n, p, kid]) => mvRow(W, { c, n, p, kid, v: W.by[c]?.v, at: md(d) }, inn));
  const more = (id, list) => `${list.slice(0, 10).join('') || none('아직 없습니다.')}${list.length > 10 ? `<button class="btn" data-more="${id}">더 보기</button>` : ''}`;
  const L = { in: rows('in', 1), out: rows('out', 0) }, num = v => v == null ? '–' : v.toLocaleString();
  box.innerHTML = `<div class="two"><section class="card"><div class="row"><h2>상위 30명 전투력 변화</h2><select id="tp" aria-label="기간">${opts({ 1: '최근 1일', 7: '최근 7일', 30: '최근 30일' }, 1)}</select></div><div id="tl"></div></section>
    <div><section class="card"><h2>날짜별 인원</h2><table><thead><tr><th class="t">날짜</th><th>들어옴</th><th>나감</th><th>새로 나타남</th><th>사라짐</th></tr></thead><tbody>${T.days.map((d, i) => T.new[i] == null ? '' : `<tr><td class="t">${md(d)}</td><td>${num(ins[d] || 0)}</td><td>${num(outs[d] || 0)}</td><td>${num(T.new[i])}</td><td>${num(T.gone[i])}</td></tr>`).reverse().slice(0, 14).join('') || `<tr><td colspan="5" class="t">${none('기록이 이틀치 이상 쌓이면 나옵니다.')}</td></tr>`}</tbody></table><p class="sub">들어옴과 나감은 다른 왕국에서 찾은 영주입니다. 찾지 못한 영주는 새로 나타남과 사라짐으로 세고, 전투력이 높은 영주만 아래 목록에 이름을 적습니다.</p>${Object.keys(months).length ? `<h3 class="gl">월별 이동</h3><table id="mm"><thead><tr><th class="t">월</th><th>들어옴</th><th>나감</th></tr></thead><tbody>${Object.entries(months).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12).map(([m, v]) => `<tr><td class="t">${new Date(m + '-15').toLocaleDateString(LOC, { year: 'numeric', month: 'long' })}</td><td>${num(v[0])}</td><td>${num(v[1])}</td></tr>`).join('')}</tbody></table><p class="sub">이름은 35일 동안 보여 주고, 그 뒤에는 인원수만 남깁니다.</p>` : ''}</section>
    ${[['in', '들어온 영주'], ['out', '나간 영주']].map(([k, n]) => `<section class="card"><h2><span class="tag ${k}">${k.toUpperCase()}</span>${n} ${U.p(L[k].length.toLocaleString())}</h2><div id="m${k}">${more(k, L[k])}</div></section>`).join('')}</div></div>`;
  const draw = () => { const days = +$('#tp').value, from = Date.parse(T.days[last]) - days * 864e5;
    $('#tl').innerHTML = top.map(([c, r], i) => {
      let j = T.days.findIndex((d, x) => Date.parse(d) >= from && r[x]); if (days === 1 && j === last) j = r.findLastIndex((v, x) => x < last && v); // 하루 빠졌으면 바로 앞 기록과 비교
      const g = j >= 0 && j < last ? (r[last] - r[j]) * 1e3 : null;
      return li(W, { ...W.by[c], c, n: T.n[c][0] }, i + 1, `${fmt(r[last] * 1e3)}<small class="${g > 0 ? 'gu' : g < 0 ? 'gd' : ''}">${g == null ? '–' : (g > 0 ? '+' : g < 0 ? '−' : '') + fmt(Math.abs(g))}</small>`);
    }).join('') || none('아직 기록이 없습니다. 하루에 한 번 지도를 비교해 기록합니다.'); };
  $('#tp').onchange = draw; draw();
  box.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { $('#m' + b.dataset.more).innerHTML = L[b.dataset.more].join(''); });
}

// 자세히 추적하는 왕국: 연맹 명단을 매일 비교한 기록
async function rosterCards(W, box) {
  const [ev, h] = await Promise.all([get(`events/${W.kid}.json`), get(`phist/${W.kid}.json`)]);
  if (!box.isConnected) return;
  let f = '';
  const gain = h?.days.length > 1 ? Object.entries(h.p).map(([u, r]) => { const v = r.slice(-8).filter(isNum); return [u, v.length > 1 ? v.at(-1) - v[0] : 0]; }).sort((a, b) => b[1] - a[1]).filter(x => x[1] > 0).slice(0, 20) : [];
  const byU = Object.fromEntries(W.members.map(m => [m.u, m]));
  box.innerHTML = `<div class="two"><section class="card"><div class="row"><h2>이전과 변화</h2><select id="ef" aria-label="종류">${opts({ '': '전체', ...EV }, '')}</select></div><div id="el"></div></section><section class="card"><div class="row"><h2>최근 7일 전투력 상승</h2></div>${gain.map(([u, g], i) => byU[u] ? li(W, byU[u], i + 1, '+' + fmt(g)) : '').join('') || none('기록이 이틀치 이상 쌓이면 나옵니다.')}</section></div>`;
  const draw = () => $('#el').innerHTML = (ev || []).filter(e => !f || e.t === f).slice(0, 200).map(e => `<a class="li" href="#/p/${W.kid}/${e.c}"><span class="no">${esc(md(e.d))}</span>${face(W.by[e.c]?.v)}<span class="nm"><b>${esc(e.n)}</b><small>${evText(e)}</small></span><span class="val">${fmt(e.p)}</span></a>`).join('') || none('오늘부터 매일 명단을 비교해 기록합니다. 첫 기록은 내일 나옵니다.');
  $('#ef').onchange = e => { f = e.target.value; draw(); }; draw();
}

async function kSvs(W, head) {
  const [h, book, hist] = await Promise.all([get(`phist/${W.kid}.json`), get(`svs/${W.kid}.json`), get(`history/${W.kid}.json`)]);
  const byU = Object.fromEntries(W.members.map(m => [m.u, m])); let span = 2;
  const seasons = Object.entries(book || {}).sort((x, y) => y[0] - x[0]);
  const season = ([n, s]) => {
    const sc = s.scores, opp = sc?.opponent ?? s.match?.opponent?.kid, rows = (s.players?.rows || []);
    return `<section class="card"><h2>${U.svsTitle(esc(n), W.kid, esc(opp ?? '부전승'))}</h2>${sc ? duel([['합계', sc.score, sc.opponent_score, 'bar'], ...(sc.days || []).map(d => [U.prepDay(esc(d.day)), d.state_score, d.opponent_score, 'bar'])], '#' + W.kid, '#' + opp, side(CASTLE, '왕국', '#' + W.kid, '', '#/k/' + W.kid), side(CASTLE, '왕국', '#' + esc(opp), '', '#/k/' + esc(opp))) : ''}${opp ? `<div class="acts" style="margin-top:12px"><a class="btn" href="#/vs/${W.kid}/${esc(opp)}">두 왕국 전력 비교</a></div>` : ''}${rows.length ? `<h3>개인 점수</h3>${rows.slice(0, 50).map(r => `<div class="li"><span class="no">${esc(r.rank)}</span>${face(W.by[r.chief_id]?.v || r.avatar_url)}<span class="nm"><b>${esc(r.nick_name)}</b><small>[${esc(r.alliance_abbr)}] 왕국 #${esc(r.kid)}</small></span><span class="val">${fmt(r.score)}</span></div>`).join('')}` : ''}</section>`;
  };
  main.innerHTML = head + `<div id="sx"></div>${seasons.map(season).join('')}<section class="card"><form class="bar-f" id="opf" style="margin:0"><input id="op" inputmode="numeric" placeholder="상대 왕국 번호" aria-label="상대 왕국 번호"><button class="btn">상대 왕국과 비교</button></form></section><div class="two"><section class="card"><div class="row"><h2>전투 기록 (처치 증가)</h2><select id="sp2" aria-label="기간">${opts({ 2: '최근 1일', 4: '최근 3일', 8: '최근 7일', 31: '최근 30일' }, 2)}</select></div><div id="kl"></div></section><section class="card"><div class="row"><h2>왕국 처치 추이</h2></div><div id="ch"></div></section></div>`;
  svsExtra(W, $('#sx'));
  $('#opf').onsubmit = e => { e.preventDefault(); const k = $('#op').value.replace(/\D/g, ''); if (k) location.hash = `#/vs/${W.kid}/${k}`; };
  const draw = () => { const g = Object.entries(h?.k || {}).map(([u, r]) => { const v = r.slice(-span).filter(isNum); return [u, v.length > 1 ? v.at(-1) - v[0] : 0]; }).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 50); $('#kl').innerHTML = g.map(([u, n], i) => byU[u] ? li(W, byU[u], i + 1, '+' + fmt(n)) : '').join('') || none('처치 기록을 매일 쌓고 있습니다. 이틀치가 모이면 누가 얼마나 싸웠는지 나옵니다.'); };
  $('#sp2').onchange = e => { span = +e.target.value; draw(); }; draw();
  chart($('#ch'), [{ pts: (hist || []).filter(r => isNum(r.kills)).map(r => ({ x: Date.parse(r.d), v: r.kills })) }]);
}

// ── 4. 연맹 ─────────────────────────────
function pageAlliance(W, aid) {
  const a = W.al[aid];
  if (!a) { main.innerHTML = kHead(W, 'alliances') + none('연맹을 찾지 못했습니다.'); return; }
  const ms = a.members, fac = W.fs.filter(f => f.owner?.aid === a.aid).length, sel = W.alliances.filter(x => x !== a && x.members.length);
  main.innerHTML = `<section class="hero"><a class="back" href="#/k/${W.kid}/alliances">← 왕국 #${W.kid}</a><div class="who">${flag(a.flag, 'xl')}<div><h1>[${esc(a.abbr)}] ${esc(a.name)}</h1><p>${a.leader ? `맹주 ${esc(a.leader)}, ` : ''}왕국 #${W.kid}</p></div></div></section>
  <div class="acts">${ms.length ? '<button class="btn" id="csv">엑셀(CSV)로 저장</button>' : ''}${W.map ? `<a class="btn" href="#/k/${W.kid}/map/a${a.aid}">지도에서 보기</a>` : ''}${sel.length && ms.length ? `<select id="vs" aria-label="비교할 연맹"><option value="">다른 연맹과 비교</option>${sel.map(x => `<option value="${x.aid}">[${esc(x.abbr)}] ${esc(x.name)}</option>`).join('')}</select>` : ''}</div><div id="vr"></div>
  <section class="card"><dl class="tiles" id="yt">${tile('연맹 전투력', fmt(a.power))}${tile('멤버', a.count ? U.p(a.count) : '–')}${ms.length ? tile('평균 전투력', fmt(avg(ms, 'p'))) + tile('상위 10명 전투력', fmt(sum(ms.slice(0, 10), 'p'))) + tile('처치 합계', ms.some(m => m.k) ? fmt(sum(ms, 'k')) : '–') + tile('FC8 이상', U.p(ms.filter(m => m.f >= 70).length)) : ''}${W.fs.length ? tile('보유 시설', U.c(fac)) : ''}</dl></section><div class="two" id="yd"></div><div id="yj"></div><div id="yb"></div>
  <section class="card"><h2>연맹원</h2>${ms.map((m, i) => `<a class="li" href="#/p/${W.kid}/${m.c}"><span class="no">${i + 1}</span>${face(m.v)}<span class="nm"><b>${esc(m.n)}</b><small>${esc(m.r || '')} 용광로 ${furnace(m.f)}, 처치 ${fmt(m.k)}</small></span><span class="val">${fmt(m.p)}</span></a>`).join('') || none('이 연맹의 명단은 수집하지 않았습니다.')}</section>`;
  allyExtra(W, aid);
  if ($('#csv')) $('#csv').onclick = () => {
    const c = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const t = [['순위', '닉네임', '영주 ID', '계급', '전투력', '용광로', '처치'], ...ms.map((m, i) => [i + 1, m.n, m.c, m.r, m.p, m.f, m.k])].map(r => r.map(c).join(',')).join('\r\n');
    const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/csv' })); el.download = `${W.kid}_${String(a.abbr).replace(/[^\p{L}\p{N}_]/gu, '_')}.csv`; el.click(); setTimeout(() => URL.revokeObjectURL(el.href), 1000);
  };
  if ($('#vs')) $('#vs').onchange = e => {
    const b = W.al[e.target.value]; if (!b) { $('#vr').innerHTML = ''; return; }
    const f = (n, g) => [n, g(a), g(b), 'bar'], al = x => side(flag(x.flag, 'xl'), '연맹', `[${esc(x.abbr)}]`, esc(x.name), `#/k/${W.kid}/a/${x.aid}`);
    $('#vr').innerHTML = `<div style="margin-bottom:16px">${duel([f('연맹 전투력', x => x.power), f('멤버', x => x.members.length), f('평균 전투력', x => avg(x.members, 'p')), f('상위 10명 전투력', x => sum(x.members.slice(0, 10), 'p')), f('처치 합계', x => sum(x.members, 'k')), f('FC8 이상 인원', x => x.members.filter(m => m.f >= 70).length), f('보유 시설', x => W.fs.filter(q => q.owner?.aid === x.aid).length)], `[${a.abbr}]`, `[${b.abbr}]`, al(a), al(b))}</div>`;
  };
}
const sum = (a, k) => a.reduce((s, m) => s + (m[k] || 0), 0), avg = (a, k) => a.length ? Math.round(sum(a, k) / a.length) : 0;

// ── 5. 플레이어 ───────────────────────────
// 새로고침 버튼: worker/refresh.js 를 올린 주소. 비어 있으면 버튼을 숨긴다
const REFRESH = '';
const fresh = {};
const FERR = { quota: '오늘 쓸 수 있는 새로고침을 다 썼습니다. 오전 9시 이후에 다시 눌러주세요.', busy: '요청이 많습니다. 1분 뒤에 다시 눌러주세요.', notfound: '이 플레이어를 찾지 못했습니다.', pending: '게임에서 아직 찾는 중입니다. 잠시 뒤에 다시 눌러주세요.' };
async function refresh(kid, c, auto) { // auto: 프로필을 열 때 저절로 부른 것
  if (fresh[c]) return;
  const W = await world(kid), m = W.by[c], t0 = Date.now(), here = () => location.hash.startsWith(`#/p/${kid}/${c}`);
  const say = s => { fresh[c] = s; const b = here() && $('#fb'); if (b) { b.hidden = false; b.innerHTML = s; } };
  const tick = () => say(`<i></i><b>프로필 갱신 중</b> ${U.loading(Math.round((Date.now() - t0) / 1000))}`);
  tick(); const timer = setInterval(tick, 1000);
  const btn = here() && $('[data-fresh]'); if (btn) { btn.disabled = true; btn.lastChild.textContent = '불러오는 중'; }
  let msg;
  try {
    const r = await fetch(`${REFRESH}/${c}`, { signal: AbortSignal.timeout(7e4) }), w = await r.json();
    if (!r.ok || !w.player) throw Error(w.error);
    const p = w.player, a = p.alliance;
    if (String(p.kid) !== String(kid)) msg = U.elsewhere(esc(p.kid));
    else {
      if (a?.aid) { if (!W.al[a.aid]) W.alliances.push(W.al[a.aid] = { aid: a.aid, members: [m] }); Object.assign(W.al[a.aid], { abbr: a.abbr, name: a.name, flag: a.flag_url, count: a.count }); }
      const old = m.w; w.fetched_at = new Date((w.cached_at || Date.now() / 1000) * 1000).toISOString();
      if (!w.heroes?.length && old?.heroes) w.heroes = old.heroes; // 게임이 빈 값을 주면 예전 것을 둔다
      if (!w.troops?.length && old?.troops) w.troops = old.troops;
      Object.assign(m, { w, n: p.nick_name ?? m.n, p: p.power ?? m.p, f: p.furnace_level ?? m.f, k: p.kills ?? m.k, v: p.avatar_url || m.v, a: a?.aid ?? null, r: a?.rank_label ?? null, sh: p.shield_endtime ?? null }, p.x ? { x: p.x, y: p.y, t: w.fetched_at } : {});
      for (const q of w.ranks?.leaderboards || []) { const b = LB[q.name]; if (b && q.state_rank) m.ranks[b] = [q.state_rank, q.value]; }
      msg = w.refresh === 'cooldown' ? '조금 전에 갱신된 정보입니다. 영웅과 장비는 2시간에 한 번만 갱신됩니다.' : w.fresh === false ? '게임에서 늦게 답해 저장된 정보를 보여드립니다. 잠시 뒤에 다시 눌러주세요.' : '☑ 최신 정보로 업데이트되었습니다.';
    }
  } catch (e) { msg = auto ? '' : FERR[e.message] || '불러오지 못했습니다. 잠시 뒤에 다시 눌러주세요.'; } // 저절로 부른 것이 실패하면 조용히 둔다(새로고침 버튼은 그대로)
  clearInterval(timer); delete fresh[c];
  if (here()) { await route(); const b = here() && $('#fb'); if (b && msg) { b.hidden = false; b.textContent = msg; } }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fresh]'); if (b) refresh(location.hash.split('/')[2], b.dataset.fresh); });

// 영주 보석: 번호가 종류*100+레벨 또는 종류*1000+레벨*10+단계. 1 초록(상의·하의) 2 파랑(모자·시계) 3 주황(반지·지팡이)
const CHT = { Helmet: 2, Charm: 2, Chest: 1, Legs: 1, Accessory: 3, Weapon: 3 };
function charms(g, i) {
  const gs = g.gems || []; if (!gs.length) return '';
  const part = CHT[g.slot] || [2, 2, 1, 1, 3, 3][i];
  return `<div class="chm">${[1, 2, 3].map(k => {
    const x = gs.find(e => +e.slot === k) || gs[k - 1], n = +(x?.id || 0), s = String(n);
    const type = s.length >= 3 ? +s[0] : part, lv = s.length === 3 ? n % 100 : s.length === 4 ? Math.floor(n / 10) % 100 : 0;
    return lv > 0 && lv <= 18 && type >= 1 && type <= 3 ? `<span class="${lv >= 18 ? 'max' : lv >= 12 ? 'crown' : ''}" title="${U.charm(lv)}"><img src="charms/${type}${String(lv).padStart(2, '0')}.webp" alt="${U.charm(lv)}"><b>${lv}</b></span>` : `<span class="no" title="빈 칸"><img src="charms/${part}01.webp" alt=""></span>`;
  }).join('')}</div>`;
}

// whiteoutstats 공개 페이지에만 있는 정보: 장착한 스킨, 관직
const SKT = { 1: '도시', 2: '행군', 3: '명패', 4: '아바타 프레임', 5: '칭호', 6: '행군', 7: '말풍선' };
const sicon = u => u ? `${REFRESH}/i/${u.split('/').pop()}` : '';
// 도시 아래 이름에 장착한 명패를 씌운다. 명패 그림은 모두 288x214 이고 판은 (28,84)~(260,126), 장식은 그 위 가운데에 있다.
// 이름이 길면 장식 양옆의 판만 늘려 한 장으로 그린다
function namePlate(box, url) {
  if (!box) return;
  const im = new Image(); im.referrerPolicy = 'no-referrer';
  im.onload = () => {
    if (!box.isConnected || im.naturalWidth !== 288 || im.naturalHeight !== 214) return;
    const t = box.querySelector('span'), cv = document.createElement('canvas'), g = cv.getContext('2d');
    box.classList.add('np'); t.title = t.textContent; t.innerHTML = `<em>${esc(t.title)}</em>`;
    const w = cv.width = Math.max(232, Math.ceil((t.firstChild.scrollWidth + 48) / 2) * 2), side = (w - 212) / 2;
    cv.height = 78; t.style.width = w + 'px'; t.prepend(cv);
    for (const [sx, sw, x, dw] of [[28, 14, 0, 14], [42, 10, 14, side], [52, 184, 14 + side, 184], [236, 10, 198 + side, side], [246, 14, w - 14, 14]]) g.drawImage(im, sx, 50, sw, 78, x, 0, dw, 78);
  };
  im.src = url;
}

async function playerExtra(m) {
  if (!REFRESH || !m.u) return;
  const x = m.x2 ??= await fetch(`${REFRESH}/x/p/${m.u}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!x) return;
  const sk = (x.skins || []).filter(s => SKT[s.t] && s.i && s.n && s.n !== 'N/A'), el = $('#xs');
  if (el && sk.length) el.innerHTML = `<h3 class="gl">장착한 스킨</h3><div class="skins">${sk.map(s => `<div class="sk"><img src="${esc(sicon(s.i))}" alt="" loading="lazy" referrerpolicy="no-referrer"><small>${SKT[s.t]}</small><b>${esc(tr(s.n))}</b>${s.e > 0 ? `<small>${U.until(when(s.e * 1000))}</small>` : ''}</div>`).join('')}</div>`;
  const city = sk.find(s => s.t === 1), pic = $('.cpic img');
  if (city && pic && !m.sk) pic.src = sicon(city.i); // 지도에 없던 사람도 실제 도시 스킨으로
  const plate = sk.find(s => s.t === 3); if (plate) namePlate($('.cname'), sicon(plate.i));
  const os = x.offices || [], box = $('#xo');
  if (box && os.length) { box.hidden = false; box.innerHTML = `<h2>관직과 칭호</h2>${os.map(o => `<div class="office"><img src="${esc(sicon(o.i))}" alt="" referrerpolicy="no-referrer"><div><small>${esc(tr(o.k || ''))}</small><b>${esc(tr(o.n))}</b><small>${esc(tr(o.r || ''))}${o.at ? ` · ${U.appointed(ago(new Date(o.at * 1000).toISOString()))}` : ''}</small><ul>${o.b.map(([l, v]) => `<li>${esc(tr(l))} <b>${esc(v)}</b></li>`).join('')}</ul></div></div>`).join('')}`; }
}

async function pagePlayer(kid, c, tab = '') {
  const W = await world(kid), my = seq;
  if (tab === 'alliance') { await loadAll(W); if (my !== seq) return; }
  const s = found[c]; // 모아 둔 데이터에 없는 사람은 검색 결과로 먼저 보여 주고 바로 새로고침
  if (!W.by[c] && REFRESH && (s || /^\d{4,12}$/.test(c))) { W.by[c] = { c: +c, ranks: {}, tried: 1, n: s?.[2], p: s?.[4], v: s?.[5], u: s?.[6], f: s?.[7] }; setTimeout(() => refresh(kid, c)); }
  const m = W.by[c];
  if (!m) { main.innerHTML = `<section class="hero"><a class="back" href="#/k/${esc(kid)}">← 왕국 #${esc(kid)}</a><h1>플레이어를 찾지 못했습니다</h1></section>`; return; }
  if (!m.w) {
    const d = await get(`d/${kid}/${c}.json`);
    if (my !== seq) return;
    if (d) { const q = d.player || {}; m.w = d; if (!m.x) { m.x = q.x; m.y = q.y; } m.v ||= q.avatar_url; m.f ??= q.furnace_level; m.k ??= q.kills; m.r ||= q.alliance?.rank_label; }
  }
  // 영웅·장비를 아직 못 받은 플레이어는 열 때 한 번 바로 불러온다. 하루 호출이 적게 남으면 중간 서버가 막아 매일 수집 몫을 지킨다
  if (!m.w && REFRESH && !fresh[c] && !m.tried) { m.tried = 1; setTimeout(() => refresh(kid, c, true)); }
  for (const r of m.w?.ranks?.leaderboards || []) { const b = LB[r.name]; if (b && r.state_rank && !m.ranks[b]) m.ranks[b] = [r.state_rank, r.value]; }
  const a = W.al[m.a], base = `#/p/${kid}/${c}`, w = m.w, p = w?.player || {};
  const act = (tag, icon, text) => `<${tag} class="act"><span>${icon}</span>${text}</a>`;
  const head = `<section class="hero center"><a class="back" href="#/k/${kid}" aria-label="${U.backTo(kid)}">←</a>${face(m.v, 'xl')}<h1>${esc(m.n)}</h1><p>ID ${m.c}</p><p><a class="klink" href="#/k/${kid}">왕국 #${kid}</a></p></section><section class="card prof"><div class="prow">${a ? `<a class="apill" href="#/k/${kid}/a/${a.aid}">${flag(a.flag)}<span class="nm"><b><em>[${esc(a.abbr)}]</em> ${esc(a.name)}</b><small>${m.r ? `<i>${esc(m.r)}</i> ` : ''}${a.count ? U.members(a.count) + ' ' : ''}왕국 ${kid}</small></span></a>` : '<span class="apill">연맹 없음</span>'}${act(`a href="#/vsp/${kid}-${c}"`, '⇄', '비교')}${REFRESH ? `<button class="act" data-fresh="${c}"${fresh[c] ? ' disabled' : ''}><span>⟳</span>${fresh[c] ? '불러오는 중' : '새로고침'}</button>` : ''}</div><div class="fmsg" id="fb" ${fresh[c] ? '' : 'hidden'} aria-live="polite">${fresh[c] || ''}</div>${tabs([[base, '프로필'], [base + '/history', '기록'], [base + '/alliance', '연맹']], base + (tab ? '/' + tab : ''))}</section>`;
  if (tab === 'history') {
    const [T, h, ev] = await Promise.all([get(`track/${kid}.json`), ...(W.tracked ? [get(`phist/${kid}.json`), get(`events/${kid}.json`)] : [])]);
    const own = h?.p[m.u], pts = (own || T?.p[c] || []).map((v, i) => ({ x: Date.parse((own ? h : T).days[i]), v: own ? v : v && v * 1e3 })).filter(q => isNum(q.v));
    const mine = [...(ev || []).filter(e => e.u === m.u).map(e => [e.d, `${EV[e.t]}: ${evText(e)}`]), ...['in', 'out'].flatMap(k => (T?.[k] || []).filter(e => e[1] === m.c && e[4]).map(e => [e[0], '왕국 이전: ' + (k === 'in' ? `#${e[4]} → #${kid}` : `#${kid} → #${e[4]}`)]))].sort((x, y) => y[0].localeCompare(x[0]));
    main.innerHTML = head + `<section class="card"><h2>전투력 기록</h2><div id="ch"></div></section><section class="card"><h2>변화</h2>${mine.map(([d, t]) => `<p><b>${esc(d)}</b> ${t}</p>`).join('') || none('아직 기록된 변화가 없습니다.')}</section>`;
    if (pts.length || W.tracked) chart($('#ch'), [{ pts }]); else $('#ch').innerHTML = none('전투력이 왕국 30위 안에 든 영주만 기록합니다.');
    return;
  }
  if (tab === 'alliance') { main.innerHTML = head + `<section class="card"><h2>연맹원</h2>${(a?.members || []).map((x, i) => li(W, x, i + 1, fmt(x.p))).join('') || none('연맹 정보가 없습니다.')}</section>`; return; }
  const heroes = w?.heroes || [], cg = w?.chief_gear || {}, troops = w?.troops || [];
  const attr = Object.keys(BOARD).filter(b => !STAGE.includes(b) && b !== 'furnace' && m.ranks[b]);
  const shield = shieldOf(m) ? m.sh : p.shield_endtime * 1000 > Date.now() ? p.shield_endtime : 0;
  const city = m.sk || isNum(m.f) ? `<section class="card sec"><h2>도시</h2><div class="cityv"><div class="cpic"><img src="${cityPic(m)}" alt="${m.sk ? '도시 스킨' : '기본 도시'}">${shield ? `<svg viewBox="-1.5 -1.45 3 2.5" aria-hidden="true"><radialGradient id="dome" cx=".5" cy=".6" r=".6"><stop stop-color="#5fd0ff" stop-opacity=".12"/><stop offset=".65" stop-color="#4fc3ff" stop-opacity=".38"/><stop offset="1" stop-color="#2aa5ff" stop-opacity=".75"/></radialGradient>${DOME}</svg>` : ''}</div><div class="cname">${fcOf(m.f) ? fc(fcOf(m.f)) : isNum(m.f) ? `<i>${m.f}</i>` : ''}<span>${a ? `[${esc(a.abbr)}]` : ''}${esc(m.n)}</span></div></div><div id="xs"></div></section>` : '';
  main.innerHTML = head + city + `<section class="card sec" id="xo" hidden></section><section class="card sec"><h2>군사정보</h2><dl class="tiles kv">${p.last_active_at ? tile('마지막 접속', ago(new Date(p.last_active_at * 1000).toISOString()), `${when(p.last_active_at * 1000)}<br>${U.checked(when(w.fetched_at || W.pAt))}`) : ''}${tile('용광로', furnace(m.f))}${w ? tile('보호막', shield ? U.until(when(shield * 1000)) : '보호막 없음') + tile('화염', p.burn_endtime && p.burn_endtime * 1000 > Date.now() ? '불타는 중' : '불타지 않음') : ''}${m.x ? tile('위치', `X ${m.x} · Y ${m.y}${W.map ? ` <a class="lnk" href="#/k/${kid}/map/p${c}">지도 열기</a>` : ''}`) : ''}${tile('영주 ID', m.c)}${tile('왕국', '#' + kid)}${tile('연맹 계급', esc(m.r || '–'))}${tile('수집 시각', when(w ? w.fetched_at || W.pAt : W.rAt || W.at))}</dl></section>
  <section class="card sec"><h2>속성</h2><dl class="tiles kv">${!m.ranks.personal_power ? tile('전투력', fmt(m.p)) : ''}${!m.ranks.kills ? tile('처치', fmt(m.k)) : ''}${attr.map(b => tile(BOARD[b], score(b, m.ranks[b][1]), U.rankIn(kid, m.ranks[b][0]))).join('')}</dl>${attr.length < 4 ? none(U.needTop(W.tracked ? 100 : 50)) : ''}</section>
  <section class="card sec"><h2>경기장 영웅</h2>${heroes.length ? `<div class="heroes">${heroes.map(heroCard).join('')}</div>` : none('아직 수집 전입니다. 전투력이 높은 플레이어부터 매일 자동으로 받고 있습니다.')}</section>
  ${w ? `<div class="two"><section class="card sec"><h2>병력 등급</h2><div class="sold">${troops.map(t => `<div class="so ${t.tier >= 11 ? 'red' : t.tier >= 10 ? 'ace' : ''}"><div class="sh"><i></i>${img(t.icon, '', PERSON)}${t.fire_crystal_level ? fc(t.fire_crystal_level) : ''}<em>${ROMAN[t.tier] || esc(t.tier)}</em></div><b>${t.tier === 11 ? '헬리오스 ' : t.tier === 10 ? '에이스 ' : ''}${TROOP[t.type] || esc(t.type)}</b><span>T${esc(t.tier)}</span></div>`).join('') || none('정보 없음')}</div></section><section class="card sec"><h2>영주 장비${!cg.hidden && cg.items?.length ? ` <a class="lnk" href="#/calc/gear/${kid}-${c}">계산기</a>` : ''}</h2>${cg.hidden ? none('🔒 이 영주가 장비를 비공개로 설정했습니다.') + (m.ranks.chief_gear ? `<p style="margin:0">${U.gearSum(fmt(m.ranks.chief_gear[1]), m.ranks.chief_gear[0])}</p>` : '') + (m.ranks.chief_charm ? `<p style="margin:0">${U.charmSum(fmt(m.ranks.chief_charm[1]), m.ranks.chief_charm[0])}</p>` : '') : `<div class="troops">${(cg.items || []).map((x, i) => `<div title="${esc(tr(x.name))}">${img(x.icon, 'm', FLAG)}<b>${esc(x.tier || '')}</b><span>★${esc(x.star ?? 0)}</span>${charms(x, i)}</div>`).join('') || none('정보 없음')}</div>`}</section></div>` : ''}
  ${['furnace', ...STAGE].some(b => m.ranks[b]) ? `<section class="card sec"><h2>왕국 랭킹</h2><dl class="tiles kv">${['furnace', ...STAGE].filter(b => m.ranks[b]).map(b => tile(BOARD[b], score(b, m.ranks[b][1]), `<b>#${m.ranks[b][0]}</b>`)).join('')}</dl></section>` : ''}`;
  playerExtra(m);
}

// ── 6. 비교 ─────────────────────────────
async function pageVs(x, y) {
  const K = await kingdoms();
  x ||= 3741; y ||= +x === 3730 ? 3741 : 3730;
  const a = K.by[x], b = K.by[y], G = { power: '전투력', hero_total: '영웅과 장비', troop_power: '병력과 육성', player_count: '왕국 상태' };
  const form = `<form class="vs-f"><input id="x" inputmode="numeric" value="${esc(x)}" aria-label="왼쪽 왕국 번호"><button class="btn">대결!</button><input id="y" inputmode="numeric" value="${esc(y)}" aria-label="오른쪽 왕국 번호"></form>`;
  const s = (k, n) => side(CASTLE, '왕국', '#' + esc(n), k ? U.rankCastle(k.rank.toLocaleString()) : '없는 왕국', '#/k/' + esc(n));
  main.innerHTML = `<section class="hero"><h1>왕국 대결</h1><p>왕국 번호를 바꿔 어느 쪽이 강한지 확인해 보세요.</p></section>` + duel(a && b ? KSTAT.flatMap(([k, n, t]) => [...(G[k] ? [G[k]] : []), [n, a[k], b[k], t]]) : [], '#' + x, '#' + y, s(a, x), s(b, y), form);
  $('.vs-f').onsubmit = e => { e.preventDefault(); location.hash = `#/vs/${$('#x').value.replace(/\D/g, '')}/${$('#y').value.replace(/\D/g, '')}`; };
}
async function pageVsp(A, B) {
  const load = async s => { const [k, c] = (s || '').split('-'); if (!c) return null; const W = await world(k); return W.by[c] ? { W, m: W.by[c] } : null; };
  const a = await load(A); if (!a) { main.innerHTML = none('플레이어를 찾지 못했습니다.'); return; }
  const b = await load(B), who = o => side(face(o.m.v, 'xl'), `${tagOf(o.W, o.m)} 왕국 #${o.W.kid}`, esc(o.m.n), '', `#/p/${o.W.kid}/${o.m.c}`);
  const gear = m => m.w ? (m.w.heroes || []).flatMap(h => h.gear || []).reduce((s, g) => s + (g.enhancement_level || 0), 0) : null, ex = m => m.w ? (m.w.heroes || []).reduce((s, h) => s + (h.exclusive_gear_level || 0), 0) : null;
  const f = (n, g, show) => [n, g(a.m), g(b.m), 'bar', show];
  main.innerHTML = `<section class="hero"><h1>플레이어 비교</h1></section>${b ? duel([f('전투력', m => m.p), f('처치', m => m.k), f('용광로', m => m.f, furnace), ...Object.keys(BOARD).filter(k => !['personal_power', 'kills', 'furnace'].includes(k) && (a.m.ranks[k] || b.m.ranks[k])).map(k => f(BOARD[k], m => m.ranks[k]?.[1], v => v == null ? '순위 밖' : score(k, v))), f('영웅 장비 강화 합계', gear), f('전용 장비 레벨 합계', ex)], a.m.n, b.m.n, who(a), who(b)) : `<section class="card">${face(a.m.v, 'm')} <b>${esc(a.m.n)}</b></section>`}<section class="card" style="margin-top:16px"><h2>${b ? '상대 바꾸기' : '비교할 상대 고르기'}</h2><div class="bar-f"><input id="q" type="search" placeholder="${U.searchIn(a.W.kid)}" aria-label="상대 검색"></div><div id="res"></div></section>`;
  const draw = q => $('#res').innerHTML = a.W.members.filter(m => m !== a.m && `${m.n} ${m.c}`.toLowerCase().includes(q)).slice(0, 12).map((m, i) => li(a.W, m, i + 1, fmt(m.p)).replace(`#/p/${a.W.kid}/${m.c}`, `#/vsp/${A}/${a.W.kid}-${m.c}`)).join('');
  $('#q').oninput = e => draw(e.target.value.trim().toLowerCase()); draw('');
}

// ── 7. 지도 ─────────────────────────────

// 마름모 지도: 아래쪽이 (0,0), X는 오른쪽 위로, Y는 왼쪽 위로 커진다
const SQ = .7, MW = 1200, MH = 1200 * SQ, proj = (x, y) => [600 + (x - y) / 2, (1200 - (x + y) / 2) * SQ];
const ago = t => { if (!t) return ''; const m = Math.max(0, Math.round((Date.now() - Date.parse(t)) / 6e4)); return m < 60 ? U.ago(m, 'm') : m < 1440 ? U.ago(Math.floor(m / 60), 'h') : U.ago(Math.floor(m / 1440), 'd'); };
const poly = p => p.map((q, i) => (i ? 'L' : 'M') + proj(...q).map(v => v.toFixed(1)).join(' ')).join('') + 'Z';
const LAND = [ // 눈밭 무늬 (장식)
  [[0, 300], [140, 250], [260, 330], [330, 280], [430, 360], [400, 470], [520, 520], [470, 610], [330, 600], [250, 680], [120, 620], [0, 660]],
  [[560, 0], [640, 110], [600, 200], [700, 260], [820, 210], [900, 290], [1010, 240], [1200, 320], [1200, 0]],
  [[660, 520], [760, 470], [880, 540], [980, 500], [1060, 600], [1010, 720], [880, 700], [840, 800], [720, 760], [740, 650]],
  [[200, 860], [330, 800], [430, 880], [560, 840], [620, 940], [560, 1060], [640, 1200], [260, 1200], [290, 1040]],
  [[900, 880], [1010, 850], [1200, 900], [1200, 1100], [1080, 1060], [960, 1120], [880, 1000]],
];
const RIVER = [[[0, 180], [160, 150], [250, 220], [390, 170], [470, 250], [620, 330], [700, 300], [860, 390], [1010, 350], [1200, 440]], [[120, 1200], [180, 1040], [130, 930], [210, 800], [150, 720]], [[1200, 760], [1090, 800], [1040, 900], [920, 960], [860, 1200]]];

// 도시 그림. 스킨을 모르면 용광로 레벨에 맞는 기본 도시
const fcOf = f => f >= 35 ? Math.floor((f - 30) / 5) : 0;
const shieldOf = m => m.sh * 1000 > Date.now();
const left = s => { const m = Math.max(1, Math.round((s * 1000 - Date.now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m / 60) % 24; return U.dur(d, h, m % 60); };
const houses = {};
// 멀리서 보이는 집. 조각 4개를 그림 한 장으로 묶어 빨리 그린다
const house = c => houses[c] ??= URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 -10 20 18" width="80" height="72"><ellipse cx="2" cy="4" rx="8" ry="3" fill="#5d6390" opacity=".4"/><path d="M-6 3v-6l6-5 6 5v6z" fill="${c}"/><path d="M-8-2 0-9l8 7-2 1-6-5-6 5z" fill="#fff"/><path d="M-1.5 3v-4h3v4z" fill="#ffd257"/></svg>`], { type: 'image/svg+xml' }));
// 시설을 많이 가진 연맹 셋만 색을 준다
function hues(W) {
  const cnt = {}, col = {};
  for (const f of W.fs) if (f.owner?.aid) cnt[f.owner.aid] = (cnt[f.owner.aid] || 0) + (+f.level || 1);
  Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([aid], i) => col[aid] = ['#1f74d8', '#e0601f', '#008f73'][i]);
  return col;
}
const DOME = '<g class="dome"><path d="M-1.4 .1A1.4 1.45 0 0 1 1.4 .1A1.4 .85 0 0 1-1.4 .1Z" fill="url(#dome)" stroke="#8fe6ff" stroke-width=".05"/><path d="M-1.1-.3A1.15 1.15 0 0 1-.35-1.05" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".08" stroke-linecap="round"/></g>';
const pen = document.createElement('canvas').getContext('2d');
const cityPic = m => `data/img/skin_icon_${m.sk || 6000010 + Math.min(8, fcOf(m.f))}.png`;
// 게임 속 건물: [그림 너비, 높이, 바닥 중심 x, y, 화면 너비]
const ART = { castle: [340, 239, 127, 133, 150], stronghold: [240, 196, 115.5, 88, 92], fortress: [240, 196, 98.5, 125, 84], facility_1: [160, 142, 82.5, 77, 50], facility_2: [160, 148, 78.5, 79, 56], facility_3: [160, 135, 84, 73, 62], facility_4: [170, 152, 79.5, 99, 70] };
const UNITS = { castle: 11, stronghold: 8, fortress: 8 }; // 지도 칸으로 잰 너비, 나머지 시설은 4.2
const bld = n => `<g class="bld" data-u="${UNITS[n] || 4.2}" data-px="${ART[n][4]}">${artImg(n)}</g>`;
const artImg = n => { const [w, h, x, y, px] = ART[n], s = px / w; return `<image href="mapart/${n}.webp" width="${px}" height="${(h * s).toFixed(1)}" x="${(-x * s).toFixed(1)}" y="${(-y * s).toFixed(1)}"/>`; };
const artFoot = n => { const [w, h, , y, px] = ART[n]; return Math.round((h - y) * px / w); };
// 왕국마다 같은 자리에 있는 성채와 요새 (6칸 건물의 가운데)
const LANDMARK = [...[[597, 800], [400, 597], [597, 400], [800, 597]].map((p, i) => [...p, U.stronghold(i + 1), 'stronghold']), ...[[237, 828], [237, 606], [237, 348], [366, 237], [588, 237], [846, 237], [957, 348], [957, 606], [957, 828], [846, 957], [606, 957], [366, 957]].map((p, i) => [...p, U.fortress(i + 1), 'fortress'])].map(([x, y, name, art]) => ({ x: x + 3, y: y + 3, name, art, landmark: true }));
const FKIND = { Weapons: '무기', Construction: '건축', Defense: '방어', Training: '훈련', Gathering: '채집', Tech: '과학기술', Expedition: '원정', Production: '생산' };
const FBUFF = { 10113: '부대 공격력', 10114: '부대 방어력', 10404: '연구 속도', 10406: '건설 속도', 10410: '훈련 속도', 10412: '자원 생산 속도', 10418: '자원 채집 속도', 10423: '부대 행군 속도' };
const fName = f => { const k = FKIND[String(f.name).match(/(\w+) Facility/)?.[1]]; return k ? `Lv.${f.level} ${k} 엔지니어링 센터` : f.name; };

// 연맹 건물: [이름, 칸 수, 영토 반경, 그림 너비(칸), 높이/너비, 바닥 중심 비율 x, y]
const WOBJ = { hq: ['연맹 본부', 3, 6, 3.3, .83, .49, .69], banner: ['연맹 깃발', 1, 3, 1.35, 1.298, .504, .832], trap: ['사냥 함정', 3, 0, 3.1, .86, .47, .674] };
const mid2 = o => o.x + WOBJ[o.k][1] / 2, mid3 = o => o.y + WOBJ[o.k][1] / 2;
function territory(T, color) {
  // 칸마다 주인을 정하고(겹치면 먼저 지은 쪽) 칠할 네모와 테두리로 바꾼다
  const N = 1200, own = new Uint16Array(N * N), ord = new Float32Array(N * N).fill(Infinity);
  const paint = (x, y, ai, n, r, o) => { if (ai < 0) return; for (let b = Math.max(0, y - r); b < Math.min(N, y + n + r); b++) for (let a = Math.max(0, x - r); a < Math.min(N, x + n + r); a++) { const i = b * N + a; if (o < ord[i]) { ord[i] = o; own[i] = ai + 1; } } };
  for (const [x, y, ai] of T.f) paint(x, y, ai, 3, 6, 0);
  for (const [x, y, ai, st, o] of T.h) if (st === 1) paint(x, y, ai, 3, 6, o || 1);
  for (const [x, y, ai, st, o] of T.b) if (st === 1) paint(x, y, ai, 1, 3, o || 1);
  const pt = (x, y) => proj(x, y).map(v => +v.toFixed(2)).join(' '), fill = {}, edge = {}, add = (m, v, s) => (m[v] ??= []).push(s);
  let open = new Map();
  const close = r => add(fill, r.v, `M${pt(r.a, r.y)}L${pt(r.b, r.y)} ${pt(r.b, r.e)} ${pt(r.a, r.e)}Z`);
  for (let y = 0; y <= N; y++) {
    const next = new Map();
    if (y < N) for (let x = 0; x < N;) { const v = own[y * N + x]; let e = x + 1; while (e < N && own[y * N + e] === v) e++; if (v) { const key = x + ',' + e + ',' + v, r = open.get(key) || { a: x, b: e, y, v }; r.e = y + 1; next.set(key, r); } x = e; }
    for (const [k, r] of open) if (!next.has(k)) close(r);
    open = next;
  }
  const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? 0 : own[y * N + x];
  for (const up of [0, 1]) for (let i = 0; i <= N; i++) for (const s of [0, 1]) { // 양쪽 주인이 다르면 테두리
    let run = 0, from = 0;
    for (let j = 0; j <= N; j++) {
      const v1 = j === N ? 0 : up ? at(j, i - s) : at(i - s, j), v2 = j === N ? 0 : up ? at(j, i - 1 + s) : at(i - 1 + s, j), v = v1 !== v2 ? v1 : 0;
      if (v !== run) { if (run) add(edge, run, up ? `M${pt(from, i)}L${pt(j, i)}` : `M${pt(i, from)}L${pt(i, j)}`); run = v; from = j; }
    }
  }
  return Object.keys(fill).map(v => { const aid = T.a[v - 1][0], c = color(aid); return `<g data-a="${aid}"><path d="${fill[v].join('')}" fill="${c}" fill-opacity=".3" shape-rendering="crispEdges"/><path d="${(edge[v] || []).join('')}" fill="none" stroke="${c}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></g>`; }).join('');
}

function kMap(W, head, focus = '') {
  const col = hues(W), color = aid => col[aid] || '#59617f';
  const placed = W.members.filter(m => m.x);
  const pts = [...[...W.fs, ...LANDMARK].filter(f => isNum(f.x)).map(f => ({ f, x: f.x, y: f.y, a: f.owner?.aid })), ...[...placed].reverse().map(m => ({ m, x: m.x, y: m.y, a: m.a }))].sort((a, b) => !a.m - !b.m ? (a.m ? 1 : -1) : (b.x + b.y) - (a.x + a.y));
  for (const o of pts) { const d = o.m ? 1 : o.f.landmark ? 0 : 1.5; o.X = o.x + d; o.Y = o.y + d; }
  const idx = new Map(pts.map((o, i) => [o.m || o.f, i]));
  const at = (x, y) => { const [X, Y] = proj(x, y); return `data-x="${X.toFixed(1)}" data-y="${Y.toFixed(1)}"`; };
  const plate = (text, aid, y, cls) => { const w = [...text].reduce((s, ch) => s + (ch.charCodeAt(0) > 255 ? 12 : 8), 0) + 26; return `<g class="${cls}" transform="translate(${-w / 2} ${y})"><rect width="${w}" height="18" rx="4" fill="#1b2238" fill-opacity=".86"/><path d="M2-2h16v21l-8-4-8 4z" fill="${color(aid)}"/>${W.al[aid]?.flag ? `<image href="${esc(pic(W.al[aid].flag))}" x="-1" y="-5" width="22" height="22"/>` : ''}<text x="22" y="13.5">${esc(text)}</text></g>`; };
  const artOf = f => f.art || `facility_${Math.min(4, Math.max(1, +f.level || 1))}`;
  const facTag = (o, i) => `<g class="mk" data-i="${i}">${bld(artOf(o.f))}<g class="low" data-f="${artFoot(artOf(o.f))}">${plate(o.f.landmark ? o.f.name : o.f.owner?.abbr || '빈 시설', o.a, -8, 'fp')}</g></g>`;
  const dotTag = (o, i) => `<image class="dot" data-i="${i}" href="${house(color(o.a))}" x="-9" y="-10" width="20" height="18"/>`;
  const cityTag = (o, i) => `<g class="mk" data-i="${i}"><g class="cty"><path d="M-1 0 0-.7 1 0 0 .7z" fill="${color(o.a)}" fill-opacity=".4" stroke="${color(o.a)}" stroke-width=".06"/><image href="${cityPic(o.m)}" x="-1.25" y="-1.1" width="2.5" height="1.86"/>${shieldOf(o.m) ? DOME : ''}</g></g>`;
  // 게임처럼 [동그란 용광로 숫자][연맹]이름. 성에 가리지 않게 맨 위에 그린다
  const nameTag = (o, i) => {
    const ab = W.al[o.m.a]?.abbr, s = (ab ? `[${ab}]` : '') + [...String(o.m.n)].slice(0, 14).join(''), n = fcOf(o.m.f), f = isNum(o.m.f);
    pen.font = '700 11px Pretendard, system-ui, sans-serif';
    const tw = pen.measureText(s).width, w = tw + (f ? 22 : 12), x = -w / 2;
    return `<g class="mk"><g class="nmp"><g class="np"><rect x="${x.toFixed(1)}" y="-8" width="${w.toFixed(1)}" height="16" rx="3"/><text x="${(x + (f ? 16 : 6)).toFixed(1)}" y="4">${esc(s)}</text></g>${!f ? '' : n ? `<use class="lv" style="--x:${(x + 1).toFixed(1)}px" href="#fc${n}" x="-11.5" y="-12" width="23" height="24"/>` : `<g class="lv" style="--x:${(x + 1).toFixed(1)}px"><circle r="9.5"/><text class="no2" y="4">${o.m.f}</text></g>`}</g></g>`;
  };
  let grid = ''; for (let v = 100; v < 1200; v += 100) grid += `<path d="M${proj(v, 0)}L${proj(v, 1200)}M${proj(0, v)}L${proj(1200, v)}"/>`;
  let axis = ''; for (let v = 200; v < 1200; v += 200) axis += `<g ${at(v, 0)}><text x="8" y="14">X ${v}</text></g><g ${at(0, v)}><text x="-8" y="14" text-anchor="end">Y ${v}</text></g>`;
  // 멀리서는 연맹 본거지 이름표
  const med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  const hives = W.alliances.map(a => { const ms = placed.filter(m => m.a === a.aid); return ms.length >= 8 ? { a, n: ms.length, x: med(ms.map(m => m.x)), y: med(ms.map(m => m.y)) } : null; }).filter(Boolean).sort((a, b) => b.n - a.n);
  const als = Object.fromEntries(W.alliances.filter(a => pts.some(p => p.a === a.aid)).map(a => ['a' + a.aid, `[${a.abbr}] ${a.name}`]));
  const dia = poly([[0, 0], [1200, 0], [1200, 1200], [0, 1200]]);
  main.innerHTML = head + `<div class="gmap"><aside class="finder"><div class="fq"><input id="mq" type="search" placeholder="닉네임, 영주 ID, 좌표(623:748)" aria-label="유저 찾기" autocomplete="off"><select id="fa" aria-label="연맹">${opts({ '': '모든 연맹', ...als }, focus)}</select></div><div id="fr"></div></aside>
  <div class="mapbox" id="mb"><svg class="world" role="img" aria-label="왕국 지도"><defs><radialGradient id="dome" cx=".5" cy=".6" r=".6"><stop stop-color="#5fd0ff" stop-opacity=".12"/><stop offset=".65" stop-color="#4fc3ff" stop-opacity=".38"/><stop offset="1" stop-color="#2aa5ff" stop-opacity=".75"/></radialGradient>${[...new Set(placed.map(m => fcOf(m.f)))].filter(Boolean).map(n => fc(n).replace('<svg class="fcb"', `<symbol id="fc${n}"`).replace('</svg>', '</symbol>').replace('<text', '<text style="font-size:25px;font-weight:800;fill:#fff;stroke:#2a0b0b;stroke-width:5px;paint-order:stroke"')).join('')}<clipPath id="rd" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath><clipPath id="dia"><path d="${dia}"/></clipPath><radialGradient id="glow"><stop stop-color="#35d4ff" stop-opacity=".9"/><stop offset=".6" stop-color="#35d4ff" stop-opacity=".55"/><stop offset="1" stop-color="#35d4ff" stop-opacity=".15"/></radialGradient></defs>
  <path d="${dia}" fill="#cdd1ec"/><g clip-path="url(#dia)"><g fill="#a9aed0">${LAND.map(p => `<path d="${poly(p)}" stroke="#a9aed0" stroke-width="14" stroke-linejoin="round"/>`).join('')}</g><g fill="none" stroke="#6f90b8" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${RIVER.map(p => `<path d="${poly(p).slice(0, -1)}"/>`).join('')}</g><g class="gl2">${grid}</g><g id="ter"></g></g><path d="${dia}" fill="none" stroke="#8d95c0" stroke-width="2" vector-effect="non-scaling-stroke"/>
  <g class="ax">${axis}</g><g ${at(600, 600)}>${bld('castle')}</g>
  <g id="wob"></g><g id="mks"></g><g id="tgs"></g><g id="wol"></g>${hives.map(h => `<g class="hv" ${at(h.x, h.y)}>${plate(U.hive(h.a.abbr, h.n), h.a.aid, -32, '')}</g>`).join('')}<g id="sel" data-x="0" data-y="0" style="display:none"><g><path d="M-1 0 0-.7 1 0 0 .7z" fill="url(#glow)" stroke="#b9f3ff" stroke-width="2.5" vector-effect="non-scaling-stroke"/><path class="pl" d="M-1 0 0-.7 1 0 0 .7z" fill="none" stroke="#35d4ff" stroke-width="3" vector-effect="non-scaling-stroke"/></g></g><g id="top"></g><g id="arw" data-x="0" data-y="0" style="display:none"><g><path class="ar" d="M0 0-10-12H-4V-24H4V-12H10Z" fill="#12b5f0" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></g></g></svg>
  <div class="hud"><b>#${W.kid}</b><label><input type="checkbox" id="sf" checked>시설</label><label><input type="checkbox" id="sp" checked>플레이어</label><label id="stl" hidden><input type="checkbox" id="st" checked>연맹 영토</label></div>
  <svg class="mini" viewBox="0 0 ${MW} ${MH}" aria-hidden="true"><path d="${dia}" fill="#8f96bd"/>${hives.map(h => { const [X, Y] = proj(h.x, h.y); return `<circle cx="${X}" cy="${Y}" r="26" fill="${color(h.a.aid)}" stroke="#fff" stroke-width="6"/>`; }).join('')}<rect id="vr2" fill="none" stroke="#fff" stroke-width="16" rx="20"/></svg>
  <div class="zoom"><button data-z="0.6" aria-label="확대">+</button><button data-z="1.667" aria-label="축소">−</button><button data-z="0" aria-label="전체 보기">⟲</button></div><div class="pop" id="pop" hidden aria-live="polite"></div></div></div>
  <p class="sub">${U.mapNote(placed.length.toLocaleString(), !W.tracked)} ${W.fAt ? U.facAt(when(W.fAt)) + ' ' : ''}${out('map?kid=' + W.kid, '최신 지도')}</p>`;

  const box = $('#mb'), svg = $('.world'), sel = $('#sel'), arw = $('#arw'); let cx = 600, cy = MH / 2, vw = 0, lastK = 0, near = false, cur = null, picked = null, fixed = true;
  // 큰 왕국은 표시가 수천 개라, 화면에 들어온 것만 만들어 넣고 나가면 뺀다 (숨기기만 하면 브라우저가 계속 계산해 느리다)
  const marks = pts.map((o, i) => { const [X, Y] = proj(o.X, o.Y); return { o, i, X, Y, off: false, at: null, tagAt: null }; });
  const still = [...svg.querySelectorAll('[data-x]')].filter(g => !g.id && !g.classList.contains('hv')), hvs = [...svg.querySelectorAll('.hv')];
  const mks = $('#mks'), tgs = $('#tgs'), nest = document.createElementNS('http://www.w3.org/2000/svg', 'g'), make = h => { nest.innerHTML = h; return nest.firstChild; };
  // 연맹 영토·본부·깃발·함정. 깃발이 수천 개라 화면에 보이는 것만 그린다
  let objs = [], seen = null;
  const tcolor = aid => col[aid] || `hsl(${Math.round(aid * 137.508 % 360)} 60% 46%)`;
  const drawW = (x, y, vw, vh, k) => {
    const g = $('#wob'), on = objs.length && k < .3 && $('#st').checked;
    if (!on) { g.innerHTML = $('#wol').innerHTML = ''; seen = null; return; }
    if (seen && seen.k === k && x >= seen.x && y >= seen.y && x + vw <= seen.r && y + vh <= seen.b) return;
    seen = { k, x: x - vw * .3, y: y - vh * .3, r: x + vw * 1.3, b: y + vh * 1.3 };
    const aid = $('#fa').value.slice(1), labels = [], flags = [];
    g.innerHTML = objs.map((o, i) => {
      if (o.k === 'banner' && k >= .09 || aid && String(o.al[0]) !== aid) return '';
      const [X, Y] = proj(mid2(o), mid3(o)); if (X < seen.x || X > seen.r || Y < seen.y || Y > seen.b) return '';
      const [, , , u, hw, ax, ay] = WOBJ[o.k], w = o.k === 'banner' ? u : Math.max(u, 26 * k), h = w * hw, c = tcolor(o.al[0]);
      if (o.k === 'banner' ? k < .021 : k < .09) { const s = o.k === 'banner' ? `[${o.al[1]}]` : `[${o.al[1]}] ${o.name}`; pen.font = '700 11px Pretendard, system-ui, sans-serif'; const tw = pen.measureText(s).width + 12; (o.k === 'banner' ? flags : labels).push(`<g data-w="${i}" transform="translate(${X} ${Y + h * (1 - ay)}) scale(${k})"><rect x="${-tw / 2}" y="0" width="${tw}" height="16" rx="3" fill="#141a30" fill-opacity=".8"/><path d="M${-tw / 2} 0h3v16h-3z" fill="${c}"/><text y="12" text-anchor="middle">${esc(s)}</text></g>`); }
      return `<image data-w="${i}" href="mapart/${o.k}.webp" x="${(X - w * ax).toFixed(2)}" y="${(Y - h * ay).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"/>`;
    }).join('') + flags.join(''); $('#wol').innerHTML = labels.join('');
  };
  get(`terr/${W.kid}.json`).then(T => {
    if (!T?.a?.length || !svg.isConnected) return;
    const mk = (k, rows, f) => rows.filter(r => r[2] >= 0).map(r => ({ k, x: r[0], y: r[1], al: T.a[r[2]], name: WOBJ[k][0], ...f?.(r) }));
    objs = [...mk('banner', T.b, r => ({ st: r[3] })), ...mk('hq', T.h), ...mk('trap', T.t, r => ({ name: U.trap(r[3] === 19 ? 2 : 1), ms: r[4], next: r[5] }))].sort((a, b) => (b.x + b.y) - (a.x + a.y));
    $('#ter').innerHTML = territory(T, tcolor); $('#stl').hidden = false;
    find(); draw();
  }).catch(() => { });
  let bw = 0, bh = 0; const size = () => { bw = svg.clientWidth; bh = svg.clientHeight; }; size();
  const ratio = () => bh / (bw || 1) || .8, fit = () => Math.max(MW, MH / ratio()) * 1.04;
  const cull = () => {
    const k = vw / bw, vh = vw * ratio(), pad = 100 * k + 12, x0 = cx - vw / 2 - pad, x1 = cx + vw / 2 + pad, y0 = cy - vh / 2 - pad, y1 = cy + vh / 2 + pad;
    const small = k * Math.min(1, Math.max(.35, .95 / k)), grow = g => Math.max(1, near ? g.dataset.u / k / g.dataset.px : 1); // 가까이서는 지도 칸에 맞춰 커진다
    const fitTo = (g, X, Y) => {
      if (g.k === k) return; g.k = k; g.setAttribute('transform', `translate(${X} ${Y}) scale(${small})`);
      const b = g.querySelector('.bld'), low = b && g.querySelector('.low'); if (b) b.setAttribute('transform', `scale(${grow(b)})`);
      if (low) low.setAttribute('transform', `translate(0 ${Math.max(16, low.dataset.f * grow(b))})`);
    };
    for (const g of still) fitTo(g, g.dataset.x, g.dataset.y);
    let next = null, nextTag = null; // 앞뒤 순서가 유지되게 뒤에서부터 끼워 넣는다
    for (let i = marks.length - 1; i >= 0; i--) {
      const r = marks[i], on = !r.off && r.X > x0 && r.X < x1 && r.Y > y0 && r.Y < y1, me = r === picked;
      if (!on && !r.at && !r.tagAt) continue;
      const g = !on ? null : r.o.f ? r.fac ??= make(facTag(r.o, i)) : near ? r.city ??= make(cityTag(r.o, i)) : r.dot ??= make(dotTag(r.o, i));
      if (g !== r.at) { r.at?.remove(); if (g) mks.insertBefore(g, next); r.at = g; if (me) fixed = false; }
      if (g) { if (g === r.city) { if (!g.k) { g.k = 1; g.setAttribute('transform', `translate(${r.X} ${r.Y})`); } g.classList.toggle('picked', me); } else fitTo(g, r.X, r.Y); next = me && sel.nextSibling === g ? sel : g; }
      const t = on && r.o.m && (k < .042 || near && me) ? r.tag ??= make(nameTag(r.o, i)) : null, box = me ? $('#top') : tgs;
      if (t !== r.tagAt || t && t.parentNode !== box) { r.tagAt?.remove(); if (t) box.insertBefore(t, me ? null : nextTag); r.tagAt = t; }
      if (t) { if (t.k !== k) t.firstChild.setAttribute('transform', `translate(0 ${.62 / k + 4})`); fitTo(t, r.X, r.Y); t.classList.toggle('picked', me); if (!me) nextTag = t; }
    }
  };
  let wait = 0; const later = () => { wait ||= requestAnimationFrame(() => { wait = 0; draw(); }); }; // 휠이나 손가락이 빨라도 한 화면에 한 번만 그린다
  const draw = () => {
    if (!svg.isConnected || !bw) return;
    vw = Math.min(fit(), Math.max(bw * .012, vw || (ratio() > 1.1 ? 720 : fit()))); cx = Math.min(MW, Math.max(0, cx)); cy = Math.min(MH, Math.max(0, cy));
    const vh = vw * ratio(), x = cx - vw / 2, y = cy - vh / 2, k = vw / bw;
    svg.setAttribute('viewBox', `${x} ${y} ${vw} ${vh}`);
    const r = $('#vr2'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', vw); r.setAttribute('height', vh);
    const zoomed = k !== lastK;
    if (zoomed) { lastK = k; near = k < .09; svg.classList.toggle('near', near); svg.classList.toggle('badge', k < .042); svg.classList.toggle('close', k < .021); svg.classList.toggle('mid', k < .75);
      for (const g of [sel, arw]) g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k})`);
      const put = [];
      for (const g of hvs) { const X = g.dataset.x / k, Y = g.dataset.y / k, d = [0, 24, -24, 48, -48, 72, -72].find(d => !put.some(p => Math.abs(p[0] - X) < 100 && Math.abs(p[1] - Y - d) < 23)); g.style.display = d == null ? 'none' : ''; if (d != null) { put.push([X, Y + d]); g.setAttribute('transform', `translate(${g.dataset.x} ${+g.dataset.y + d * k}) scale(${k})`); } } // 겹치면 숨기지 않고 위아래로 비킨다
    }
    cull(); drawW(x, y, vw, vh, k); if (zoomed || !fixed) mark1();
  };
  const zoom = (z, fx = .5, fy = .5) => { if (!z) { vw = 0; cx = 600; cy = MH / 2; return later(); } const o = vw, vh = ratio(); vw = Math.min(fit(), Math.max(bw * .012, vw * z)); cx += (o - vw) * (fx - .5); cy += (o - vw) * vh * (fy - .5); later(); };
  // 고른 자리 표시. 도시를 가리지 않게 빛나는 바닥은 그림 뒤에, 화살표는 그림 위쪽에 둔다
  const mark1 = () => {
    if (sel.style.display) { fixed = true; return; }
    const el = !cur ? null : cur.k ? svg.querySelector(`#wob image[data-w="${objs.indexOf(cur)}"]`) : picked?.at && (picked.at.querySelector('.bld, .cty image') || picked.at);
    if (picked && !el) { fixed = false; return; } // 화면 밖이면 다시 보일 때 맞춘다
    (!el ? arw : cur.k ? $('#wob') : picked.at).before(sel); fixed = true;
    const r = el?.getBoundingClientRect();
    const half = !r ? 16 : cur.m && near ? 1.15 / lastK : Math.max(16, r.width * .42);
    sel.firstChild.setAttribute('transform', `scale(${half})`);
    arw.firstChild.setAttribute('transform', `translate(0 ${-(r ? Math.max(12, arw.getScreenCTM().f - r.top) : 12) - 4})`);
  };
  const unpin = () => { sel.style.display = arw.style.display = 'none'; cur = picked = null; cull(); };
  const pin = (x, y) => { const [X, Y] = proj(x, y); for (const g of [sel, arw]) { g.dataset.x = X; g.dataset.y = Y; g.style.display = ''; g.setAttribute('transform', `translate(${X} ${Y}) scale(${lastK || 1})`); } };
  const go = (x, y) => { [cx, cy] = proj(x, y); vw = bw * .0165; draw(); pin(x, y); };
  const pop = (o, x, y) => {
    cur = o; picked = marks[pts.indexOf(o)] || null; cull(); mark1();
    const p = $('#pop'); p.hidden = false; x ??= o.x; y ??= o.y;
    const body = !o ? `<div class="nm"><b>X ${x} · Y ${y}</b></div>` : o.k
      ? `<img class="fart" width="72" height="64" src="mapart/${o.k}.webp" alt="">${flag(o.al[3], 's')}<div class="nm"><b>[${esc(o.al[1])}] ${o.name}</b><small>${esc(o.al[2] || W.al[o.al[0]]?.name || '')}</small><small>X ${x} · Y ${y}${o.st === 2 ? ' · 건설 중' : ''}</small>${o.next * 1000 > Date.now() ? `<small class="shd">🐻 다음 곰 사냥 ${when(o.next * 1000)}</small>` : o.ms ? `<small>🐻 지난 곰 사냥 ${when(o.ms * 1000)}</small>` : ''}</div>` : o.f
      ? `<img class="fart" width="72" height="64" src="mapart/${artOf(o.f)}.webp" alt="">${o.f.owner?.aid ? flag(o.f.owner.flag_url, 's') : ''}<div class="nm"><b>${esc(fName(o.f))}</b>${o.f.landmark ? `<small>X ${x} · Y ${y}</small>` : `<small>${o.f.owner?.aid ? `[${esc(o.f.owner.abbr)}] ${esc(o.f.owner.name)}` : '주인 없음'}, ${FSTATE[o.f.state] || '확인 중'}</small><small>X ${x} · Y ${y}${o.f.buff ? `, ${esc(FBUFF[o.f.buff.type] || o.f.buff.name)} +${esc(o.f.buff.pct)}%` : ''}</small>`}</div>`
      : `${face(o.m.v)}<div class="nm"><b>${tagOf(W, o.m)} ${esc(o.m.n)}</b><small>용광로 ${furnace(o.m.f)} · 전투력 ${fmt(o.m.p)}</small><small>X ${x} · Y ${y}${o.m.t ? ` · ${U.checked(ago(o.m.t))}` : ''}</small>${shieldOf(o.m) ? `<small class="shd">🛡️ ${U.left(left(o.m.sh))}</small>` : ''}</div>`;
    p.innerHTML = `${body}<div class="pb"><button class="btn" data-copy>좌표 복사</button>${o?.m ? `<a class="btn" href="#/p/${W.kid}/${o.m.c}">프로필</a>` : ''}</div><button class="px" aria-label="닫기">✕</button>`;
    p.querySelector('.px').onclick = () => { p.hidden = true; unpin(); };
    p.querySelector('[data-copy]').onclick = async e => { const b = e.target, s = `X:${x} Y:${y}`; try { await navigator.clipboard.writeText(s); b.textContent = '복사됨'; } catch { b.textContent = s; } };
  };
  const pick = m => { go(m.x + 1, m.y + 1); pop(pts[idx.get(m)]); if (innerWidth < 760) box.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const find = () => {
    const q = $('#mq').value.trim().toLowerCase(), aid = $('#fa').value.slice(1), c = q.match(/^\D*(\d{1,4})\s*[:,.\s]\s*\D*(\d{1,4})$/);
    const list = W.members.filter(m => (!aid || String(m.a) === aid) && (!q || `${m.n} ${m.c} ${W.al[m.a]?.abbr || ''}`.toLowerCase().includes(q)));
    $('#fr').innerHTML = (c ? `<button class="fl" data-xy="${c[1]},${c[2]}"><span class="pinb">⌖</span><span class="nm"><b>X ${c[1]} · Y ${c[2]}</b><small>이 좌표로 이동</small></span></button>` : '') + list.slice(0, 60).map(m => `<button class="fl" data-c="${m.c}"${m.x ? '' : ' disabled'}>${face(m.v)}<span class="nm"><b>${esc(m.n)}</b><small>${tagOf(W, m)} ${fmt(m.p)}</small></span><span class="xy">${m.x ? `${m.x}:${m.y}` : '위치 확인 전'}</span></button>`).join('') || none('찾는 플레이어가 없습니다.');
    const n = aid || '';
    seen = null; $('#ter').style.display = $('#st').checked ? '' : 'none'; for (const g of $('#ter').children) g.style.display = !n || g.dataset.a === n ? '' : 'none';
    for (const r of marks) r.off = !((!n || String(r.o.a) === n) && (r.o.f ? $('#sf').checked : $('#sp').checked));
    if (lastK) cull();
  };
  $('#fr').onclick = e => { const b = e.target.closest('.fl'); if (!b) return; if (b.dataset.xy) { const [x, y] = b.dataset.xy.split(',').map(Number); go(x, y); pop(null, x, y); if (innerWidth < 760) box.scrollIntoView({ block: 'center' }); } else pick(W.by[b.dataset.c]); };
  $('#mq').oninput = find; $('#mq').onkeydown = e => { if (e.key === 'Enter') { e.target.blur(); $('#fr .fl:not([disabled])')?.click(); } };
  const toHive = () => { const h = hives.find(h => String(h.a.aid) === $('#fa').value.slice(1)); if (h) { [cx, cy] = proj(h.x, h.y); vw = bw * .12; draw(); } };
  $('#fa').onchange = () => { find(); toHive(); draw(); }; $('#sf').onchange = $('#sp').onchange = find; $('#st').onchange = () => { find(); draw(); };
  box.querySelectorAll('[data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z));
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(e.deltaY < 0 ? .8 : 1.25, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
  const ptr = new Map(); let moved = false, gap = 0, start = null;
  const spread = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  svg.onpointerdown = e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = false; start = [e.clientX, e.clientY]; } else { moved = true; gap = spread(); } };
  svg.onpointermove = e => {
    const p = ptr.get(e.pointerId); if (!p) return;
    if (ptr.size === 1) {
      if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
      if (!moved) { moved = true; svg.setPointerCapture(e.pointerId); }
      cx -= (e.clientX - p[0]) * lastK; cy -= (e.clientY - p[1]) * lastK;
    }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const g = spread(), r = svg.getBoundingClientRect(), [a, b] = [...ptr.values()]; if (gap && g) zoom(gap / g, ((a[0] + b[0]) / 2 - r.left) / r.width, ((a[1] + b[1]) / 2 - r.top) / r.height); gap = g; } else later();
  };
  svg.onpointerup = svg.onpointercancel = svg.onpointerleave = e => { ptr.delete(e.pointerId); };
  const exact = e => { // 확대했을 때는 그림의 실제 모양 안을 눌렀는지 본다 (겹치면 앞에 그려진 것)
    const q = svg.createSVGPoint(); q.x = e.clientX; q.y = e.clientY; const p = q.matrixTransform(svg.getScreenCTM().inverse());
    for (let i = pts.length - 1; i >= 0; i--) { const o = pts[i]; if (!o.m) continue; const [X, Y] = proj(o.X, o.Y), dx = (p.x - X) / 1.1, dy = (p.y - Y + .2) / .85; if (dx * dx + dy * dy <= 1 && marks[i].at) return marks[i].at; }
    return null;
  };
  svg.onclick = e => { const g = near && !e.target.closest('[data-w]') ? exact(e) || e.target.closest('.bld')?.closest('.mk') : e.target.closest('[data-i]'); if (g && !moved) { const o = pts[g.dataset.i]; if (o.m && !near) { go(o.X, o.Y); } else pin(o.X, o.Y); pop(o); } const w = e.target.closest('[data-w]'); if (w && !moved) { const o = objs[w.dataset.w]; pin(mid2(o), mid3(o)); pop(o); } };
  find(); draw(); new ResizeObserver(() => { size(); lastK = 0; draw(); }).observe(svg);
  if (focus[0] === 'p') {
    const c = focus.slice(1), m = W.by[c];
    if (m?.x) { go(m.x + 1, m.y + 1); pop(pts[idx.get(m)]); }
    else { // 오래 접속하지 않으면 도시가 지도에서 사라진다
      const p = $('#pop'); p.hidden = false;
      p.innerHTML = `${face(m?.v || found[c]?.[5])}<div class="nm"><b>${esc(m?.n || found[c]?.[2] || 'ID ' + c)}</b><small>지도에 도시가 없습니다. 오래 접속하지 않은 유저일 수 있습니다.</small></div><div class="pb"><a class="btn" href="#/p/${W.kid}/${esc(c)}">프로필</a></div><button class="px" aria-label="닫기">✕</button>`;
      p.querySelector('.px').onclick = () => { p.hidden = true; };
    }
    box.scrollIntoView({ block: 'center' });
  }
  if (focus[0] === 'a') toHive();
}

// ── 7-2. 전체 왕국 지도 ──────────────────────
// 왕국 하나가 마름모 한 칸. 가장 오래된 왕국이 가운데, 번호가 커질수록 바깥이다.
// 칸 안의 무늬는 실제 도시 자리를 24×24 로 줄인 것 (scripts/atlas.py 가 만드는 atlas.json)
const PITCH = 1270, GAP = (PITCH - 1200) / 2, DARK = [0, .42, .68, .9]; // DARK: 도시가 많은 칸일수록 진하게
// 두 화면 [가운데 x, y, 너비] 사이를 멀리 보기·가까이 보기를 섞어 매끄럽게 잇는 길 (van Wijk, Nuij 2003)
function flight([x0, y0, w0], [x1, y1, w1]) {
  const R = 1.4, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
  if (d < 1e-3) { const S = Math.abs(Math.log(w1 / w0)) / R, g = w1 < w0 ? -1 : 1; return { S, at: s => [x0 + dx * (S ? s / S : 1), y0 + dy * (S ? s / S : 1), w0 * Math.exp(g * R * s)] }; }
  const b = (w, g) => -Math.asinh((w1 * w1 - w0 * w0 + g * R ** 4 * d * d) / (2 * w * R * R * d)), r0 = b(w0, 1), r1 = b(w1, -1), c0 = Math.cosh(r0);
  return { S: (r1 - r0) / R, at: s => { const u = w0 / (R * R * d) * (c0 * Math.tanh(R * s + r0) - Math.sinh(r0)); return [x0 + u * dx, y0 + u * dy, w0 * c0 / Math.cosh(R * s + r0)]; } };
}
const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), rgb = c => `rgb(${c})`;
// 전투력 순위에 따른 칸 색: 1%는 금색, 그다음은 밝은 얼음색에서 어두운 파란색으로
const tint = t => t < .01 ? [255, 210, 94] : t < .35 ? mixc([226, 240, 255], [150, 185, 242], (t - .01) / .34) : mixc([150, 185, 242], [84, 98, 176], (t - .35) / .65);
// 캔버스에 그릴 그림. 아직 못 받았으면 null
const badges = {}, pics = {}, photo = (src, done) => { const i = pics[src] ??= Object.assign(new Image(), { src }); if (done && !i.complete) i.addEventListener('load', done); return i.complete && i.naturalWidth ? i : null; };

let mapCam = null; // 왕국 지도에 갔다가 뒤로 오면 보던 자리로
// 왕국 하나의 도시: skins/<왕국>.json 을 지도에 그릴 모양으로
const cityList = j => ({ fs: [], al: Object.fromEntries((j?.al || []).map(([aid, abbr]) => [aid, { abbr }])), members: j?.rows ? j.rows.map(([c, , n, p, f, a, x, y, sk, sh]) => ({ c, n, p, f, a, x, y, sk, sh })) : (j?.c || []).map(([c, x, y, sk]) => ({ c, x, y, sk })) });

async function pageMap() {
  const my = seq, [K, A] = await Promise.all([kingdoms(), get('atlas.json').catch(() => null)]);
  if (my !== seq) return;
  const kids = K.list.map(k => +k.kid).sort((a, b) => a - b), n = Math.ceil(Math.sqrt(kids.length)), full = n * PITCH, c0 = (n - 1) / 2;
  const cells = Array.from({ length: n * n }, (_, i) => { const a = i % n - c0, b = Math.floor(i / n) - c0; return [i, Math.max(Math.abs(a), Math.abs(b)), Math.atan2(b, a)]; }).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(c => c[0]);
  const owner = new Int32Array(n * n), spot = {}, hue = {}; kids.forEach((k, i) => { owner[cells[i]] = k; spot[k] = cells[i]; hue[k] = tint((K.by[k].rank - 1) / kids.length); });
  const N = A?.n || 24, raw = A ? Uint8Array.from(atob(A.d), c => c.charCodeAt(0)) : null, row = Object.fromEntries((A?.k || []).map((k, i) => [k, i * N * N / 4]));
  const dots = (k, i) => row[k] == null ? 0 : raw[row[k] + (i >> 2)] >> (i & 3) * 2 & 3;
  const off = k => { const c = spot[k], x = c % n * PITCH + GAP, y = Math.floor(c / n) * PITCH + GAP; return [(x - y) / 2, -(x + y) / 2 * SQ]; };

  main.innerHTML = `<section class="hero"><h1>전체 왕국 지도</h1><p>유저를 찾으면 그 도시까지 날아갑니다. 왕국을 누르면 그 왕국 지도가 열립니다.</p></section>
  <div class="atl" id="ab"><canvas role="img" aria-label="전체 왕국 지도"></canvas>
  <div class="seek"><div><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6"/><path d="m13 13 5 5"/></svg><input id="aq" type="text" inputmode="search" enterkeyhint="search" placeholder="닉네임 또는 영주 ID" aria-label="닉네임 또는 영주 ID" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="al" aria-autocomplete="list"></div><div id="al" role="listbox" aria-label="유저 찾기" hidden></div></div>
  <div class="atip" id="at" hidden></div><div class="zoom"><button data-z="0.5" aria-label="확대">+</button><button data-z="2" aria-label="축소">−</button><button data-z="0" aria-label="전체 보기">⟲</button></div></div>`;
  const box = $('#ab'), cv = box.querySelector('canvas'), inp = $('#aq'), drop = $('#al'), tip = $('#at');
  let g = cv.getContext('2d'), vw = 0, vh = 0; // 지금 그리는 곳과 그 크기

  // 멀리서 보는 전체 그림은 한 번만 그려 둔다
  const side = n * (innerWidth < 760 ? 28 : 48), all = Object.assign(document.createElement('canvas'), { width: side, height: Math.round(side * SQ) });
  { const a = all.getContext('2d'), im = a.createImageData(all.width, all.height), px = new Uint32Array(im.data.buffer), pal = {};
    for (const k of kids) pal[k] = DARK.map(t => { const [r, G, b] = mixc(hue[k], [30, 40, 96], t); return (255 << 24 | b << 16 | G << 8 | r) >>> 0; });
    for (let Y = 0, i = 0; Y < all.height; Y++) for (let X = 0; X < all.width; X++, i++) {
      const u = (X + .5) / all.width * full - full / 2, v = full - (Y + .5) / all.height * full, x = v + u, y = v - u;
      if (x < 0 || y < 0 || x >= full || y >= full) continue;
      const a = Math.floor(x / PITCH), b = Math.floor(y / PITCH), k = owner[b * n + a], p = x - a * PITCH - GAP, q = y - b * PITCH - GAP;
      if (k && p >= 0 && q >= 0 && p < 1200 && q < 1200) px[i] = pal[k][dots(k, Math.floor(q * N / 1200) * N + Math.floor(p * N / 1200))];
    }
    a.putImageData(im, 0, 0); }

  let bw = 0, bh = 0, wait = 0, go = null; const home = [600, (1200 - full / 2) * SQ];
  const BAR = 72, fit = () => Math.max(full * 1.05, full * SQ * 1.03 * bw / (bh - BAR)), cam = [...home, 0], center = () => { cam[2] = fit(); cam[0] = home[0]; cam[1] = home[1] - BAR / 2 * cam[2] / bw; }; // 검색창 자리를 비운다
  const size = () => { bw = box.clientWidth; bh = box.clientHeight; const d = Math.min(2, devicePixelRatio || 1); cv.width = bw * d; cv.height = bh * d; };
  const later = () => { wait ||= requestAnimationFrame(t => { wait = 0; if (cv.isConnected) frame(t); }); };
  const land = new Path2D(LAND.map(poly).join('')), river = new Path2D(RIVER.map(r => poly(r).slice(0, -1)).join('')), dia = new Path2D(poly([[0, 0], [1200, 0], [1200, 1200], [0, 1200]]));
  let gridP = ''; for (let v = 100; v < 1200; v += 100) gridP += `M${proj(v, 0)}L${proj(v, 1200)}M${proj(0, v)}L${proj(1200, v)}`; gridP = new Path2D(gridP);
  // 도시 자리 무늬는 왕국마다 한 번만 만들어 둔다
  const shape = {}, ink = Object.fromEntries(kids.map(k => [k, DARK.map(t => rgb(mixc(hue[k], [30, 40, 96], t)))]));
  const towns = k => shape[k] ??= (() => { const s = 1200 / N, P = [0, 1, 2, 3].map(() => new Path2D()); for (let i = 0; i < N * N; i++) { const l = dots(k, i); if (!l) continue; const r = s * (.2 + l * .1), [X, Y] = proj((i % N + .5) * s, (Math.floor(i / N) + .5) * s), q = P[l]; q.moveTo(X - r, Y); q.lineTo(X, Y - r * SQ); q.lineTo(X + r, Y); q.lineTo(X, Y + r * SQ); } return P; })();
  const sprites = {}, dot = c => { const i = photo(house(c)); if (!i) return null; return sprites[c] ??= (() => { const s = Object.assign(document.createElement('canvas'), { width: 80, height: 72 }); s.getContext('2d').drawImage(i, 0, 0, 80, 72); return s; })(); };
  const art = (name, x, y, k, small) => { // 시설 그림. 크기 규칙은 왕국 지도(kMap)와 같다
    const im = photo(`mapart/${name}.webp`); if (!im) return; const [w, h, ax, ay, px] = ART[name], s = px / w * small * (k < .09 ? Math.max(1, (UNITS[name] || 4.2) / k / px) : 1);
    if (x > -200 && y > -200 && x < vw + 200 && y < vh + 200) g.drawImage(im, x - ax * s, y - ay * s, w * s, h * s);
  };

  const real = {}, CLOSE = 240; let busy = 0, seen = [], soon = 0;
  const load = () => { // 화면 가운데부터 한 번에 6곳씩
    soon = 0; if (go || !cv.isConnected) return; const k = cam[2] / bw, far = ([, ox, oy]) => Math.hypot(ox + 600 - cam[0], (oy + 420 - cam[1]) / SQ);
    for (const [kk] of seen.filter(q => !real[q[0]]).sort((a, b) => far(a) - far(b))) {
      if (busy >= 6) break; busy++; const r = real[kk] = { W: null, at: 0 };
      get(`skins/${kk}.json`).then(j => { if (!j) return; r.W ??= cityList(j); r.at = performance.now(); }).catch(() => { delete real[kk]; }).finally(() => { busy--; later(); });
    }
    // 도시가 크게 보이면 그 왕국은 닉네임까지
    const mid = k < .35 && seen.length && [...seen].sort((a, b) => far(a) - far(b))[0][0], r = mid && real[mid];
    if (r?.W && !r.full) { r.full = true; world(String(mid)).then(async W => { await loadAll(W); if (W.members.some(m => m.x)) r.W = W; W.flat = null; later(); }).catch(() => { }); }
  };
  const draw = () => {
    const d = cv.width / bw, [cx, cy, w] = cam, k = w / bw, tp = 1200 / k, sx = X => (X - cx) / k + bw / 2, sy = Y => (Y - cy) / k + bh / 2;
    vw = bw; vh = bh; made = 0; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, bw, bh);
    const near = Math.min(1, Math.max(0, (tp - 56) / 34));
    if (near < 1) g.drawImage(all, sx(600 - full / 2), sy((1200 - full) * SQ), full / k, full * SQ / k);
    if (!near) return;
    // 화면에 들어온 왕국만 하나씩 그린다
    const X0 = cx - w / 2 - 620, X1 = cx + w / 2 + 620, H = w * bh / bw / 2 + 440, day = Math.min(1, Math.max(0, (tp - 160) / 500)), list = [];
    const u0 = X0 - 600, u1 = X1 - 600, v0 = 1200 - (cy + H) / SQ, v1 = 1200 - (cy - H) / SQ, clip = v => Math.min(n - 1, Math.max(0, Math.floor(v / PITCH)));
    for (let j = clip(v0 - u1); j <= clip(v1 - u0); j++) for (let i = clip(v0 + u0); i <= clip(v1 + u1); i++) {
      const kk = owner[j * n + i]; if (!kk) continue; const [ox, oy] = off(kk); if (ox + 600 < X0 || ox + 600 > X1 || oy + 420 < cy - H || oy + 420 > cy + H) continue; list.push([kk, ox, oy]);
    }
    if (!go && tp > CLOSE) { seen = list.filter(([, ox, oy]) => Math.abs(ox + 600 - cx) < w / 2 + 560 && Math.abs(oy + 420 - cy) < w * bh / bw / 2 + 390); soon ||= setTimeout(load, 140); }
    const now = performance.now(), show = kk => { const W = go?.kid === kk && go.W || tp > CLOSE * .8 && real[kk]?.W; return W ? [W, go?.kid === kk ? 1 : Math.min(1, (now - real[kk].at) / 260)] : [null, 0]; };
    g.globalAlpha = near;
    for (const [kk, ox, oy] of list) {
      const [, on] = show(kk), base = mixc(hue[kk], [205, 209, 236], day);
      g.setTransform(d / k, 0, 0, d / k, d * sx(ox), d * sy(oy)); g.fillStyle = rgb(base); g.fill(dia);
      if (tp > 110) { g.save(); g.clip(dia); g.fillStyle = rgb(mixc(base, [120, 126, 178], .5)); g.fill(land); g.strokeStyle = '#6f90b8'; g.lineWidth = 4; g.stroke(river); if (tp > 400) { g.strokeStyle = '#ffffff47'; g.lineWidth = k; g.stroke(gridP); } g.restore(); }
      if (on >= 1) continue; if (on) later();
      g.globalAlpha = near * (1 - on); const P = towns(kk); for (const l of [1, 2, 3]) { g.fillStyle = ink[kk][l]; g.fill(P[l]); } g.globalAlpha = near;
    }
    g.setTransform(d, 0, 0, d, 0, 0);
    const small = Math.min(1, Math.max(.35, .95 / k));
    for (const [kk, ox, oy] of list) {
      const [W, on] = show(kk), X = sx(ox + 600), Y = sy(oy + 420);
      if (W) { g.globalAlpha = near * on; const B = tp <= 760 && !go?.W && stamp(W, tp, d); if (B) { const z = tp / B.tp; g.drawImage(B.c, sx(ox) - EDGE * z, sy(oy) - EDGE * z, B.w * z, B.h * z); } else paintWorld(W, ox, oy, k, small, tp, sx, sy); g.globalAlpha = near; } if (!W || on < 1) if (tp > 110) art('castle', X, Y, k, Math.min(small, tp / 900));
      if (tp > 64 && tp < 900) { g.globalAlpha = near * Math.min(1, (900 - tp) / 300); g.font = `800 ${Math.min(24, Math.max(11, tp * .12))}px Pretendard, system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = '#141b40'; g.fillStyle = '#fff'; const y = Y + tp * .24; g.strokeText('#' + kk, X, y); g.fillText('#' + kk, X, y); g.globalAlpha = near; }
    }
    if (go?.to) { // 찾아가는 도시
      const x = sx(go.to[0]), y = sy(go.to[1]) - Math.max(12, 1.1 / k) - 4; g.beginPath(); for (const [a, b] of [[0, 0], [-10, -12], [-4, -12], [-4, -24], [4, -24], [4, -12], [10, -12]]) g.lineTo(x + a, y + b); g.closePath(); g.fillStyle = '#12b5f0'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.fill(); g.stroke();
    }
    g.globalAlpha = 1;
  };
  const flat = W => W.flat ??= [...[...W.fs, ...LANDMARK, { x: 600, y: 600, art: 'castle', landmark: true }].filter(f => isNum(f.x)).map(f => [f.x + (f.landmark ? 0 : 1.5), f.y + (f.landmark ? 0 : 1.5), f.art || `facility_${Math.min(4, Math.max(1, +f.level || 1))}`]), ...W.members.filter(m => m.x).map(m => [m.x + 1, m.y + 1, '', m]).sort((a, b) => b[0] + b[1] - a[0] - a[1])];
  const paintWorld = (W, ox, oy, k, small, tp, sx, sy) => {
    const col = W.hue ??= hues(W), q = Math.min(small, tp / 1000), tags = [];
    for (const [x, y, name, m] of flat(W)) {
      const X = sx(ox + 600 + (x - y) / 2), Y = sy(oy + (1200 - (x + y) / 2) * SQ);
      if (name) { art(name, X, Y, k, Math.min(small, tp / 1300)); continue; }
      if (X < -60 || Y < -60 || X > vw + 60 || Y > vh + 60) continue;
      const im = k < .09 && photo(cityPic(m), later), s = im || dot(col[m.a] || '#59617f'); if (!s) continue;
      if (im) g.drawImage(im, X - 1.25 / k, Y - 1.1 / k, 2.5 / k, 1.86 / k); else g.drawImage(s, X - 9 * q, Y - 10 * q, 20 * q, 18 * q);
      if (k < .024 && m.n) tags.push([X, Y + .62 / k + 4, m]);
    }
    g.font = '700 11px Pretendard, system-ui, sans-serif'; g.textAlign = 'left';
    for (const [X, Y, m] of tags) { // 왕국 지도와 같은 이름표: 용광로 숫자, [연맹]이름
      const ab = W.al[m.a]?.abbr, t = (ab ? `[${ab}]` : '') + [...String(m.n)].slice(0, 14).join(''), f = isNum(m.f), w = g.measureText(t).width + (f ? 22 : 12), x = X - w / 2, fcn = fcOf(m.f);
      g.fillStyle = '#12315ad1'; g.strokeStyle = '#5b8fc499'; g.lineWidth = 1; g.beginPath(); g.rect(x, Y - 8, w, 16); g.fill(); g.stroke(); g.fillStyle = '#c9f1ff'; g.fillText(t, x + (f ? 16 : 6), Y + 4);
      if (fcn) { const i = photo(badges[fcn] ??= URL.createObjectURL(new Blob([fc(fcn).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="104" ').replace('<text ', '<text style="font:800 25px system-ui,sans-serif;fill:#fff;stroke:#2a0b0b;stroke-width:5px;paint-order:stroke" ')], { type: 'image/svg+xml' })), later); if (i) g.drawImage(i, x - 10.5, Y - 12, 23, 24); }
      else if (f) { g.beginPath(); g.arc(x + 1, Y, 9.5, 0, 7); g.fillStyle = '#1d3f74'; g.strokeStyle = '#d5ecff'; g.lineWidth = 1.5; g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(m.f, x + 1, Y + 4); g.textAlign = 'left'; }
    }
  };

  // 왕국이 여러 곳 보일 때는 도시 수만 개를 매번 그리지 않고, 왕국마다 한 번 그린 그림을 쓴다 (한 화면에 4장까지 새로 만든다)
  const EDGE = 24, stamps = []; let made = 0;
  const stamp = (W, tp, d) => {
    const want = [320, 480, 760].find(v => v >= tp); if (W.pic?.tp === want) return W.pic;
    if (made >= 4) { later(); return W.pic; } if ([...Object.values(W.hue ??= hues(W)), '#59617f'].some(c => !dot(c)) || Object.keys(ART).some(a => !photo(`mapart/${a}.webp`))) return W.pic;
    made++; const w = want + EDGE * 2, h = want * SQ + EDGE * 2, c = Object.assign(document.createElement('canvas'), { width: w * d, height: h * d }), k = 1200 / want, keep = [g, vw, vh];
    g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); vw = w; vh = h; paintWorld(W, 0, 0, k, Math.min(1, Math.max(.35, .95 / k)), want, X => X / k + EDGE, Y => Y / k + EDGE); [g, vw, vh] = keep;
    if (!W.pic) { stamps.push(W); if (stamps.length > 48) stamps.shift().pic = null; }
    return W.pic = { tp: want, c, w, h };
  };

  // 날아가기: 길을 따라 속도를 올렸다가 끝에서 줄인다. 도중에 도착지가 바뀌면 지금 자리에서 길만 다시 잡는다
  const frame = t => {
    if (go?.path) {
      const dt = Math.min(.04, (t - (go.t || t)) / 1000); go.t = t;
      const rest = go.path.S - go.s; go.v = Math.min(go.v + 5 * dt, 3.3, Math.sqrt(2 * 3.4 * Math.max(0, rest)) + .02); go.s = Math.min(go.path.S, go.s + go.v * dt);
      const c = go.path.at(go.s); cam[0] = c[0]; cam[1] = c[1]; cam[2] = c[2];
      draw(); if (go.s >= go.path.S && go.ready) return arrive(go.url);
      return later();
    }
    cam[2] = Math.min(fit(), Math.max(bw * .012, cam[2])); const lim = full / 2; cam[0] = Math.min(600 + lim, Math.max(600 - lim, cam[0])); cam[1] = Math.min(home[1] + lim * SQ, Math.max(home[1] - lim * SQ, cam[1])); draw();
  };
  const arrive = url => { // 왕국 지도가 뒤에서 열리면 그 위로 겹쳐 사라진다
    const r = cv.getBoundingClientRect(), t0 = performance.now(); go = null; cv.className = 'ghost'; Object.assign(cv.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(cv);
    location.hash = url;
    const fade = () => { const q = $('.gmap .world')?.getBoundingClientRect(); if (!q && performance.now() - t0 < 6000) return requestAnimationFrame(fade);
      if (q) cv.style.transform = `translate(${q.left + q.width / 2 - r.left - r.width / 2}px,${q.top + q.height / 2 - r.top - r.height / 2}px)`; cv.style.opacity = 0; setTimeout(() => cv.remove(), 500); };
    requestAnimationFrame(fade);
  };
  const fly = async (kid, c = '', name = '', spotted = null) => {
    if (go) return; const url = `#/k/${kid}/map${c ? '/p' + c : ''}`;
    if (!spot[kid] && spot[kid] !== 0 || matchMedia('(prefers-reduced-motion:reduce)').matches) { location.hash = url; return; }
    const [ox, oy] = off(kid), mw = innerWidth <= 760 ? bw : bw - 314, r = bh / mw, me = go = { kid: +kid, url, s: 0, v: 0, path: null };
    const head = to => { me.path = flight(cam, to); me.s = 0; later(); };
    inp.blur(); open(false); box.classList.add('fly'); tip.hidden = false; tip.innerHTML = `<b>#${kid}</b> ${esc(name)}`;
    const whole = [ox + 600, oy + 420, (r > 1.1 ? 720 : Math.max(MW, MH / r) * 1.04) * bw / mw]; mapCam = [...cam]; me.W = real[kid]?.W;
    const near1 = m => { const [X, Y] = proj(m.x + 1, m.y + 1); return [ox + X, oy + Y]; }; if (spotted) head([...(me.to = near1(spotted)), bw * .0165]); else head(whole);
    try {
      const W = await world(String(kid)), rest = loadAll(W);
      const aim = () => { const m = c && W.by[c]; W.flat = null; if (!m?.x) return; const to = near1(m);
        if (me.to && Math.hypot(me.to[0] - to[0], me.to[1] - to[1]) < .01) return; me.to = to;
        for (const o of W.members) if (o.x && Math.abs(o.x - m.x) < 24 && Math.abs(o.y - m.y) < 24) photo(cityPic(o));
        head([...to, bw * .0165]); };
      if (W.members.some(m => m.x)) me.W = W; aim(); await rest; me.W = W; aim();
    } catch (e) { console.error(e); }
    me.ready = true; later();
  };
  for (const a of Object.keys(ART)) photo(`mapart/${a}.webp`, later);

  // 찾는 동안 아래로 펼쳐지는 목록
  let rows = [], on = 0, turn = 0, timer = 0, asked = null, enter = false; const wides = {};
  const open = v => { drop.hidden = !v; inp.setAttribute('aria-expanded', v); };
  const mark = i => { on = i; drop.querySelectorAll('.fl').forEach((b, j) => { b.classList.toggle('on', j === on); b.setAttribute('aria-selected', j === on); }); const b = drop.querySelector('.on'); if (b) { inp.setAttribute('aria-activedescendant', b.id); b.scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant'); };
  const paint = (h, kid, note) => {
    const strong = (a, b) => (b[4] || 0) - (a[4] || 0), first = r => nameWords(r[2]).join('').startsWith(h.want), key = rows[on]?.[1];
    rows = [...(kid ? [[+kid]] : []), ...h.byId, ...h.same.sort(strong), ...h.near.sort((a, b) => first(b) - first(a) || strong(a, b))].slice(0, 100);
    drop.innerHTML = rows.map((r, i) => `<button class="fl" type="button" role="option" tabindex="-1" id="ao${i}" data-i="${i}">${r[1] ? `${face(r[5])}<span class="nm"><b>${esc(r[2])}</b><small>${r[3] ? `[${esc(r[3])}] ` : ''}ID ${r[1]}</small></span><span class="xy">#${r[0]}<small>${r[4] ? fmt(r[4]) : ''}</small></span>` : `<span class="pinb">⌖</span><span class="nm"><b>#${r[0]}</b><small>왕국 지도</small></span><span class="xy"><small>${U.kRank(K.by[r[0]].rank.toLocaleString())}</small></span>`}</button>`).join('') + (note ? none(note) : rows.length ? '' : none('찾는 플레이어가 없습니다.'));
    open(true); mark(Math.max(0, rows.findIndex(r => key && r[1] === key)));
  };
  const look = async () => {
    clearTimeout(timer); const text = asked = inp.value.trim(), t = ++turn, q = enter || !inp.matches(':focus') ? text : text.replace(/(.)[ㄱ-ㅣ]$/, '$1'), kid = q.replace(/^#/, ''); // 아직 다 치지 않은 글자는 빼고 찾는다
    if (!q) { rows = []; return open(false); }
    const num = /^\d{1,5}$/.test(kid) && K.by[+kid] ? String(+kid) : '', h = hits(q, ''); if (!h.want) return;
    await seek(q, h).catch(() => { }); if (t !== turn || !cv.isConnected) return;
    const more = REFRESH && h.want.length > 1 && !num; paint(h, num, more ? WAIT : '');
    if (more) timer = setTimeout(async () => { const r = wides[q] ??= await wide(q); if (t !== turn || !cv.isConnected) return; h.add(r || []); paint(h, num, r ? '' : '전체 검색이 잠시 되지 않아 모아 둔 유저만 나옵니다. 잠시 뒤에 다시 찾아 주세요.'); }, 500);
  };
  const choose = i => { const r = rows[i]; if (!r) return; if (r[1]) found[r[1]] ??= r; fly(r[0], r[1], r[2]); };
  const submit = async () => { enter = true; if (asked !== inp.value.trim()) await look(); enter = false; choose(on); };
  inp.oninput = () => { clearTimeout(timer); timer = setTimeout(look, 180); };
  inp.onkeydown = e => {
    if (e.key === 'Enter') { if (e.isComposing) enter = true; else { e.preventDefault(); submit(); } }
    else if (e.key === 'Escape') open(false);
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length && !e.isComposing) { e.preventDefault(); open(true); mark((on + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length); }
  };
  inp.addEventListener('compositionend', () => { if (enter) submit(); }); inp.onfocus = () => { if (rows.length) open(true); if (innerWidth <= 760) box.scrollIntoView({ block: 'start', behavior: 'smooth' }); }; // 휴대폰은 화면 키보드가 목록을 가리지 않게 올린다
  drop.onpointerdown = e => { if (e.pointerType === 'mouse') e.preventDefault(); }; // 누르는 동안 입력칸이 닫히지 않게
  drop.onclick = e => { const b = e.target.closest('.fl'); if (b) choose(+b.dataset.i); };

  // 끌기, 확대, 왕국 누르기
  const zoom = (z, fx = .5, fy = .5) => { if (go) return; if (!z) { center(); return later(); } const o = cam[2], w = Math.min(fit(), Math.max(bw * .012, o * z)); cam[0] += (o - w) * (fx - .5); cam[1] += (o - w) * bh / bw * (fy - .5); cam[2] = w; later(); };
  const under = e => { const r = cv.getBoundingClientRect(), k = cam[2] / bw, u = cam[0] + (e.clientX - r.left - bw / 2) * k - 600, v = 1200 - (cam[1] + (e.clientY - r.top - bh / 2) * k) / SQ, a = Math.floor((v + u) / PITCH), b = Math.floor((v - u) / PITCH); return a >= 0 && b >= 0 && a < n && b < n ? owner[b * n + a] : 0; };
  const cityAt = (e, kid) => { // 크게 보일 때 누른 자리의 도시 (겹치면 앞에 그려진 것)
    const k = cam[2] / bw, W = real[kid]?.W; if (!W || 1200 / k < 700) return null; const r = cv.getBoundingClientRect(), [ox, oy] = off(kid), x = cam[0] + (e.clientX - r.left - bw / 2) * k - ox, y = cam[1] + (e.clientY - r.top - bh / 2) * k - oy, L = flat(W);
    for (let i = L.length - 1; i >= 0; i--) { const m = L[i][3]; if (!m) break; const [X, Y] = proj(L[i][0], L[i][1]), dx = (x - X) / (k < .09 ? 1.1 : 10 * k), dy = (y - Y + (k < .09 ? .2 : 0)) / (k < .09 ? .85 : 10 * k); if (dx * dx + dy * dy <= 1) return m; }
    return null;
  };
  box.querySelectorAll('[data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z));
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoom(e.deltaY < 0 ? .8 : 1.25, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
  const ptr = new Map(); let moved = false, gap = 0, start = null; const spread = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  cv.onpointerdown = e => { inp.blur(); open(false); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { moved = false; start = [e.clientX, e.clientY]; } else { moved = true; gap = spread(); } };
  cv.onpointermove = e => {
    if (go) return; const p = ptr.get(e.pointerId);
    if (!p) { const k = e.pointerType === 'mouse' ? under(e) : 0; const m = k && cityAt(e, k), ab = m && real[k].W.al[m.a]?.abbr; tip.hidden = !k; cv.style.cursor = m || k && 1200 * bw / cam[2] < 1400 ? 'var(--hand)' : ''; if (k) tip.innerHTML = `<b>#${k}</b> ${m?.n ? esc((ab ? `[${ab}] ` : '') + m.n) : U.kRank(K.by[k].rank.toLocaleString())}`; return; }
    if (ptr.size === 1) { if (!moved && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return; if (!moved) { moved = true; cv.setPointerCapture(e.pointerId); } const k = cam[2] / bw; cam[0] -= (e.clientX - p[0]) * k; cam[1] -= (e.clientY - p[1]) * k; }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const s = spread(), r = cv.getBoundingClientRect(), [a, b] = [...ptr.values()]; if (gap && s) zoom(gap / s, ((a[0] + b[0]) / 2 - r.left) / r.width, ((a[1] + b[1]) / 2 - r.top) / r.height); gap = s; } else later();
  };
  cv.onpointerup = cv.onpointercancel = cv.onpointerleave = e => { ptr.delete(e.pointerId); if (e.type === 'pointerleave' && !go) tip.hidden = true; };
  cv.onclick = e => { const k = !moved && !go && under(e); if (!k) return; const m = cityAt(e, k); if (m) fly(k, m.c, m.n || '', m); else if (1200 * bw / cam[2] < 1400) fly(k); };
  size(); center(); if (mapCam) { cam.splice(0, 3, ...mapCam); mapCam = null; } draw(); new ResizeObserver(() => { if (cv.parentNode !== box || !box.clientWidth || box.clientWidth === bw && box.clientHeight === bh) return; const whole = cam[2] >= fit() * .999; size(); if (whole && !go) center(); later(); }).observe(box);
  if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
}

// ── 데이터 분석 ──────────────────────────
// 글과 그래프는 analysis/ 폴더에 따로 있고, 탭을 열 때만 읽는다
async function pageAnalysis(n, alive) {
  const A = await import('./analysis/page.js');
  if (!document.querySelector('.an-h')) await A.render(main, LANG, alive);
  if (n && alive()) A.jump(n); else if (alive()) scrollTo(0, 0);
}

// ── 일정 ───────────────────────────────
// 모든 서버 공통 일정은 calendar/events.json 에 둔다 (게임 공식 월간 달력 그림을 보고 매달 적는다).
// 왕국을 고르면 그 왕국의 SvS·성 전투, 서버 나이로 열리는 것(대략), 내가 적은 일정을 같이 보여 준다
const CEV = { svs: ['최강 왕국', 'svs', '⚔️'], showdown: ['연맹 대결', 'sd', '🛡️'], koi: ['빙원의 왕', 'koi', '🏆'], mob: ['연맹 총동원', 'mob', '🏺'], siege: ['바람의 공성전', 'siege', '🏰'] };
// 막대를 누르면 보이는 설명 (d 한 줄 소개, s 진행 방식, t 팁, go 관련 화면)
const EVI = {
  svs: { img: 'svs', d: '두 왕국이 맞붙는 서버 대전입니다. 준비 기간 점수에서 이긴 왕국이 전투일에 상대 왕국을 공격합니다.',
    s: [['준비 기간', '닷새 동안 날마다 주제(건설, 기초 능력, 야수 처치, 영웅 육성, 전투력 상승)가 바뀌고, 주제에 맞는 행동으로 점수를 모읍니다.'], ['전투일', '준비 기간에 이긴 왕국이 상대 왕국으로 넘어가 태양성을 공격합니다.'], ['보상', '개인, 연맹, 왕국 순위에 따라 보상을 받습니다.']],
    t: ['가속과 재료는 점수가 가장 큰 날에 쓰도록 아껴 두세요.', '전투일 전에 보호막과 병원 공간을 꼭 확인하세요.'], go: [['#/calc/svs', '최강 왕국 점수 계산기']] },
  showdown: { img: 'alliance-showdown', d: '전력이 비슷한 다른 연맹과 일주일 동안 점수로 겨룹니다.',
    s: [['진행', '날마다 주제가 바뀌고, 그날 주제에 맞는 행동으로 점수를 얻습니다.'], ['승패', '하루 점수가 더 높은 연맹이 그날 이깁니다.'], ['보상', '이긴 날 수와 개인 점수에 따라 보상을 받습니다.']],
    t: ['그날 주제에 맞춰 가속과 재료를 쓰세요.', '연맹원이 많이 참여할수록 유리합니다.'] },
  koi: { img: 'king-of-icefield', d: '한 주 동안 내 전투력을 얼마나 올렸는지로 겨루는 개인 이벤트입니다.',
    s: [['진행', '건설, 연구, 병사 훈련, 영웅, 영주 장비와 보석으로 전투력을 올리면 점수가 쌓입니다.'], ['순위', '왕국 안에서 개인 순위를 매깁니다.'], ['보상', '점수 단계와 순위에 따라 보상을 받습니다.']],
    t: ['큰 건설과 연구는 이 주에 끝나도록 맞추면 좋습니다.', '영주 장비와 보석 강화도 이때 하면 점수가 됩니다.'], go: [['#/calc/gear', '영주 장비 계산기'], ['#/calc/charm', '영주 보석 계산기']] },
  mob: { img: 'alliance-mobilization', d: '연맹원이 함께 과제를 해서 연맹 점수를 모으는 이벤트입니다.',
    s: [['진행', '연맹 과제 목록에서 과제를 받아 끝내면 개인 점수와 연맹 점수를 얻습니다.'], ['횟수', '하루에 받을 수 있는 과제 수가 정해져 있습니다.'], ['보상', '연맹 순위와 개인 점수에 따라 보상을 받습니다.']],
    t: ['점수가 높은 과제부터 받으세요.', '받은 과제는 제한 시간 안에 끝내야 점수가 됩니다.'] },
  siege: { img: 'winter-siege', d: '연맹이 부대를 거점에 배치해 지키고, 상대 거점을 빼앗아 별을 모으는 연맹 대전입니다.',
    s: [['부대', '용광로 25레벨 이상 영주는 부대 2개를 배치합니다.'], ['거점', '서버 나이 225일부터는 거점 6개(거점마다 20부대), 그 전에는 4개(거점마다 30부대)입니다.'], ['별', '거점 등급이 높을수록 지키는 부대마다 별이 많고, 성주 부대는 별을 더 줍니다.']],
    t: ['거점마다 성주는 가장 강한 부대 중에서 정하세요.', '준비 단계가 끝나면 거점마다 강한 부대만 수비에 남습니다.'] },
};
const AGE = [[40, '영웅 세대', 2], [53, '태양성 전투 열림'], [60, '불의 수정 시대 열림'], [80, 'SvS 열림'], [120, '영웅 세대', 3], [195, '영웅 세대', 4], [195, '영웅의 사명 열림'],
  ...[270, 360, 440, 520, 600, 680, 760, 840, 920, 1000, 1080, 1160].map((d, i) => [d, '영웅 세대', i + 5])];
let calP;
const xks = {};
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const myCal = () => { try { return JSON.parse(localStorage.cal || '[]'); } catch { return []; } };
const keepCal = a => { try { localStorage.cal = JSON.stringify(a); } catch { } };
async function pageCal(kid = '', ym = '') {
  kid = String(kid).replace(/\D/g, '');
  if (!kid && !location.hash.includes('/cal/-')) try { kid = localStorage.calK || ''; } catch { }
  const now = new Date(), [Y, M] = /^\d{4}-\d{2}$/.test(ym) ? ym.split('-').map(Number) : [now.getFullYear(), now.getMonth() + 1];
  const first = new Date(Y, M - 1, 1), weeks = Math.ceil((first.getDay() + new Date(Y, M, 0).getDate()) / 7);
  const [E, K] = await Promise.all([calP ??= fetch('calendar/events.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})), kingdoms()]);
  const k = kid && K.by[kid], x = k && REFRESH ? await (xks[kid] ??= XK({ kid })) : null;
  const day = {}, put = (d, o) => (day[d] ??= []).push(o), at = t => ymd(new Date(t));
  const G = (E.events || []).map(e => { const ev = CEV[e.k] || [e.k, 'age', '📅']; return { k: e.k, s: e.s, e: e.e, n: e.n || ev[0], c: ev[1], i: ev[2] || '📅' }; });
  const open = k ? new Date(new Date(K.at).getTime() - k.age_days * 864e5) : null;
  if (open) {
    open.setHours(0, 0, 0, 0);
    for (const [d, n, g] of AGE) put(ymd(new Date(open.getTime() + d * 864e5)), { n: g ? `${n} ${g}` : n, c: 'ev-age' });
    if (x?.svs?.start) put(x.svs.start, { n: 'SvS 전투' + (x.svs.opp ? ` · #${x.svs.opp}` : ''), c: 'ev-k' });
    for (const h of x?.hist || []) if (h.at) put(at(h.at * 1000), { n: '성 전투 (왕 임명)', c: 'ev-k' });
  }
  const list = myCal();
  list.forEach((m, i) => { if ((m.k || '') === kid) put(m.d, { n: (m.t ? m.t + ' ' : '') + m.n, c: 'ev-me' }); });
  const sd = d => open ? Math.floor((d - open) / 864e5) + 1 : 0;
  const go = (a, b) => `#/cal/${kid || '-'}/${a}-${String(b).padStart(2, '0')}`;
  const prev = M === 1 ? go(Y - 1, 12) : go(Y, M - 1), next = M === 12 ? go(Y + 1, 1) : go(Y, M + 1), today = ymd(now);
  // 공식 달력처럼: 주마다 날짜 줄, 그 아래 공통 일정 막대(여러 날에 걸쳐), 그 아래 칸마다 왕국·내 일정
  const wd = [...Array(7)].map((_, i) => `<span>${esc(new Date(2026, 10, 1 + i).toLocaleDateString(LOC, { weekday: 'short' }))}</span>`).join('');
  const rows = [];
  for (let w = 0; w < weeks; w++) {
    const d0 = new Date(Y, M - 1, 1 - first.getDay() + w * 7), ds = [...Array(7)].map((_, i) => new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i)), keys = ds.map(ymd);
    const nums = ds.map((d, i) => { const n = sd(d); return `<div class="cn${d.getMonth() !== M - 1 ? ' out' : ''}${keys[i] === today ? ' td' : ''}" style="grid-column:${i + 1}"><b>${d.getDate()}</b>${n > 0 ? `<small>D+${n}</small>` : ''}</div>`; }).join('');
    const bars = G.filter(g => g.s <= keys[6] && g.e >= keys[0]).map(g => { const a = Math.max(0, keys.findIndex(k => k >= g.s)), b = g.e >= keys[6] ? 6 : keys.findLastIndex(k => k <= g.e); return `<div class="cb cb-${esc(g.c)}" style="grid-column:${a + 1}/${b + 2}" title="${esc(g.n)}" data-ev="${G.indexOf(g)}" role="button" tabindex="0">${b - a >= 1 ? `${EVI[g.k]?.img ? `<img class="cbi" src="calendar/img/${EVI[g.k].img}.webp" alt="">` : `<i>${g.i}</i>`}${esc(g.n)}` : ''}</div>`; }).join('');
    const chips = keys.map((k, i) => (day[k] || []).length ? `<div class="cc" style="grid-column:${i + 1}">${day[k].map(o => `<span class="ev ${o.c}" title="${esc(o.n)}">${esc(o.n)}</span>`).join('')}</div>` : '').join('');
    rows.push(`<div class="cw">${nums}${bars}${chips}</div>`);
  }
  const mname = first.toLocaleDateString('en', { month: 'long' });
  const mineK = list.map((m, i) => [m, i]).filter(([m]) => (m.k || '') === kid).sort(([a], [b]) => (a.d + a.t).localeCompare(b.d + b.t));
  main.innerHTML = `<section class="hero"><h1>서버별 일정</h1><p>모든 서버 공통 일정과 내 왕국 일정을 한눈에 봅니다.</p>
    <form class="calk" id="calk"><input inputmode="numeric" placeholder="왕국 번호" aria-label="왕국 번호" value="${esc(kid)}"><button class="btn">찾기</button>${kid ? `<a class="btn" href="#/cal/-/${Y}-${String(M).padStart(2, '0')}">전체</a>` : ''}</form>
    <p>${k ? `<a href="#/k/${kid}">왕국 #${kid}</a> · D+${sd(now)}` : kid ? '없는 왕국' : '왕국 번호를 넣으면 그 왕국의 SvS, 성 전투, 서버 나이로 열리는 것이 함께 나옵니다.'}</p></section>
    <section class="cal2"><div class="ctop"><a class="cnav" href="${prev}" aria-label="이전">‹</a><div class="cmon"><b>${M}</b><span><i>${esc(mname)}</i><em>/${Y}</em></span></div><a class="cnav" href="${next}" aria-label="다음">›</a></div>
    <div class="scroll"><div class="cwd">${wd}</div>${rows.join('')}<p class="cnote">공식 달력 기준이며 참고용입니다. 정확한 시간은 게임 공지를 확인해 주세요.${k ? '<br>서버 나이로 열리는 것은 대략적인 날짜입니다.' : ''}</p></div>
    <p class="ctoday"><a class="btn" href="${go(now.getFullYear(), now.getMonth() + 1)}">오늘</a></p></section>
    <section class="card evi" id="evi" hidden></section>
    <section class="card"><h2>내 일정 추가</h2><form class="calme" id="calme"><input type="date" required value="${today}" aria-label="날짜"><input type="time" aria-label="시간"><input required maxlength="40" placeholder="예: 바람의 공성전" aria-label="이름"><button class="btn">추가</button></form>
    ${mineK.length ? `<ul class="calml">${mineK.map(([m, i]) => `<li><b>${esc(m.d)}</b> ${esc(m.t || '')} ${esc(m.n)} <button class="btn" data-del="${i}">지우기</button></li>`).join('')}</ul>` : ''}
    <p class="sub">내 일정은 이 브라우저에만 저장됩니다.${kid ? '' : ' 왕국을 고르면 왕국마다 따로 저장됩니다.'}</p></section>`;
  const show = (i, jump = true) => {
    const g = G[i], X = EVI[g.k], box = $('#evi'); if (!g) return;
    const D = t => new Date(t + 'T00:00:00'), fd = t => D(t).toLocaleDateString(LOC, { month: 'short', day: 'numeric', weekday: 'short' });
    const len = Math.round((D(g.e) - D(g.s)) / 864e5) + 1;
    const ag = g.k === 'siege' && k ? sd(D(g.s)) : 0;
    box.innerHTML = `<button class="evx" aria-label="닫기">×</button><div class="evh cb-${esc(g.c)}">${X?.img ? `<img src="calendar/img/${X.img}.webp" alt="">` : `<i>${g.i}</i>`}<div><h2>${esc(g.n)}</h2><p>${fd(g.s)} ~ ${fd(g.e)} · ${U.evDays(len)}</p></div></div>
      ${X ? `<p class="evd">${X.d}</p><dl class="evl">${X.s.map(([h, v]) => `<div><dt>${h}</dt><dd>${v}</dd></div>`).join('')}</dl>${ag > 0 ? `<p class="evk">📍 ${U.siegeK(ag, ag >= 225 ? 6 : 4)}</p>` : ''}
      <h3>💡 팁</h3><ul class="evt">${X.t.map(v => `<li>${v}</li>`).join('')}</ul>${X.go ? `<p class="evg">${X.go.map(([h, n]) => `<a class="btn" href="${h}">${n} →</a>`).join('')}</p>` : ''}` : ''}
      <p class="sub">이벤트 내용은 게임 업데이트에 따라 바뀔 수 있습니다. 정확한 내용은 게임 안 이벤트 화면을 확인해 주세요.</p>`;
    box.hidden = false; main.querySelectorAll('.cb.on').forEach(e => e.classList.remove('on')); main.querySelectorAll(`.cb[data-ev="${i}"]`).forEach(e => e.classList.add('on'));
    box.querySelector('.evx').onclick = () => { box.hidden = true; main.querySelectorAll('.cb.on').forEach(e => e.classList.remove('on')); };
    if (jump) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  main.querySelectorAll('.cb[data-ev]').forEach(e => { e.onclick = () => show(+e.dataset.ev); e.onkeydown = v => { if (v.key === 'Enter' || v.key === ' ') { v.preventDefault(); show(+e.dataset.ev); } }; });
  { const i = G.findIndex(g => g.s <= today && g.e >= today); if (i >= 0 && Y === now.getFullYear() && M === now.getMonth() + 1) show(i, false); }
  $('#calk').onsubmit = e => { e.preventDefault(); const v = e.target[0].value.replace(/\D/g, ''); try { localStorage.calK = v; } catch { } location.hash = `#/cal/${v || '-'}/${Y}-${String(M).padStart(2, '0')}`; };
  $('#calme').onsubmit = e => { e.preventDefault(); const [d, t, n] = [...e.target.querySelectorAll('input')].map(i => i.value.trim()); if (!d || !n) return; keepCal([...myCal(), { d, t, n, k: kid }]); pageCal(kid || '-', ym); };
  main.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const a = myCal(); a.splice(+b.dataset.del, 1); keepCal(a); pageCal(kid || '-', ym); });
}

// ── 계산기 ─────────────────────────────
// 비용 표는 calc/data.json (공개 자료를 모은 것, 출처는 파일 안 about). 영주 장비 6부위는 비용이 같다.
// 표 한 줄은 '그 단계에 오르는 비용'. 장비는 whiteoutstats 의 장비 전투력(combat)이 표의 전투력과 같아서 그걸로 지금 단계를 찾는다
let calcP;
const GQ = ['', '초록', '파랑', '보라', '금색', '빨강'];
const GSLOT = [['Helmet', '모자'], ['Charm', '시계'], ['Chest', '상의'], ['Legs', '하의'], ['Accessory', '반지'], ['Weapon', '지팡이']];
const GMAT = ['단단한 합금', '광택제', '설계 도면', '달빛 앰버'], CMAT = ['보석 매뉴얼', '보석 도면', '보석 비전'];
const GIMG = ['alloy', 'polish', 'plans', 'amber'], CIMG = ['cguide', 'cdesign', 'csecret'];
const SVSDAY = ['도시 건설', '기초 능력 향상', '야수 처치', '영웅 육성', '전투력 상승'];
const SVSIT = { speed: '가속 (분)', fc: '불의 수정', wheel: '행운의 룰렛 (회)', shardR: '파랑 영웅 조각', shardE: '보라 영웅 조각', shardM: '금색 영웅 조각', gather: '채집', pet: '펫 진급 점수', markA: '고급 야수의 증표', markC: '일반 야수의 증표', charm: '영주 보석 점수', gear: '영주 장비 점수', stone: '영웅 장비 정수석', widget: '전용 장비 위젯', mithril: '미스릴', terror: '극지 폭군 집결 (회)', beast: '야수 처치 (마리)', troop: '병사 훈련 (명)' };
const cstore = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage['calc_' + k] || 'null'); localStorage['calc_' + k] = JSON.stringify(v); } catch { return null; } };
const gName = (G, i) => { if (!i) return '없음'; const [q, t, s, a, n] = G[i - 1]; return `${GQ[q]}${t ? ' T' + t : ''}${s ? ' ★' + s : ''}${a ? ` (${a}/${n})` : ''}`; };
const cName = (C, i) => { if (!i) return '없음'; const [l, s] = C[i - 1]; return `Lv.${l}${s ? ` (${s}/${C.filter(r => r[0] === l && r[1]).length + 1})` : ''}`; };
const nf = n => Math.round(n).toLocaleString(LOC);
// 장비 그림: lordsequipment_icon_<부위1~6>00<1~7>. 빨강은 T0~3 5, T4 6, T5~6 7
const gPic = (G, slot, i) => { const [q, t] = i ? G[i - 1] : [1, 0]; return `data/img/lordsequipment_icon_${slot + 1}00${q < 5 ? q : t >= 5 ? 7 : t === 4 ? 6 : 5}.png`; };
const gQ = (G, i) => i ? G[i - 1][0] : 0;
function charmIdx(C, id) { // 3자리: 종류*100+레벨, 4자리: 종류*1000+레벨*10+단계 (단계는 다음 레벨로 가는 중간)
  const s = String(id || ''), L = s.length === 3 ? +s % 100 : s.length === 4 ? Math.floor(+s / 10) % 100 : 0, k = s.length === 4 ? +s % 10 : 0;
  if (!L) return 0; const i = C.findIndex(r => r[0] === L && r[1] === k); return (i < 0 ? C.findIndex(r => r[0] === L && !r[1]) : i) + 1;
}
async function calcWho(s) {
  const [k, c] = String(s || '').split('-'); if (!k || !c) return null;
  try { const W = await world(k), m = W.by[c]; if (!m) return { k, c }; if (!m.w) { const d = await get(`d/${k}/${c}.json`); if (d) m.w = d; } return { k, c, m, cg: m.w?.chief_gear }; } catch { return { k, c }; }
}
async function pageCalc(tab = 'gear', who = '') {
  if (!['gear', 'charm', 'svs'].includes(tab)) tab = 'gear';
  const D = await (calcP ??= fetch('calc/data.json', { cache: 'no-cache' }).then(r => r.json()));
  const G = D.gear, C = D.charm;
  const head = `<section class="hero"><h1>계산기</h1><p>영주 장비, 영주 보석에 필요한 재료와 최강 왕국 준비 점수를 계산합니다.</p>${tabs([['#/calc/gear', '영주 장비'], ['#/calc/charm', '영주 보석'], ['#/calc/svs', '최강 왕국 점수']], '#/calc/' + tab)}</section>`;
  const note = `<p class="sub">공개된 자료를 모은 표라 게임과 다를 수 있습니다. 재료를 쓰기 전에 게임에서 꼭 확인해 주세요.</p>`;
  if (tab === 'svs') return calcSvs(D.svs, head, note);
  const gearTab = tab === 'gear', T = gearTab ? G : C, MAT = gearTab ? GMAT : CMAT, MIMG = gearTab ? GIMG : CIMG, mi = gearTab ? 5 : 2, pi = gearTab ? 9 : 5, nm = gearTab ? gName : cName;
  const sk = tab === 'charm' ? 'charm2' : tab, st = cstore(sk) || { cur: Array(gearTab ? 6 : 18).fill(0), tgt: Array(6).fill(0), have: [] };
  let msg = '';
  const p = who ? await calcWho(who) : null;
  if (p) {
    const items = p.cg?.items || [];
    if (!p.m) msg = '영주를 찾지 못했습니다.';
    else if (p.cg?.hidden) msg = '🔒 이 영주가 장비를 비공개로 설정했습니다.';
    else if (!items.length) msg = `아직 장비 정보를 모으지 못했습니다. 프로필에서 새로고침을 누른 뒤 다시 와 주세요. <a class="lnk" href="#/p/${esc(p.k)}/${esc(p.c)}">→ #${esc(p.c)}</a>`;
    else {
      const by = s => items.find(x => x.slot === s);
      if (gearTab) st.cur = GSLOT.map(([s]) => { const x = by(s); return x ? G.findIndex(r => r[9] === x.combat) + 1 : 0; });
      else st.cur = GSLOT.flatMap(([s]) => { const g = by(s)?.gems || []; return [1, 2, 3].map(k => charmIdx(C, (g.find(e => +e.slot === k) || g[k - 1])?.id)); });
      st.tgt = st.tgt.map((t, i) => Math.max(t, ...(gearTab ? [st.cur[i]] : st.cur.slice(i * 3, i * 3 + 3))));
      msg = `지금 단계를 불러왔습니다: <b>${esc(p.m.n)}</b> · #${esc(p.k)}`;
    }
  }
  const opt = (v, from = 0) => T.map((_, i) => i).concat(T.length).filter(i => i >= from).map(i => `<option value="${i}"${i === v ? ' selected' : ''}>${esc(nm(T, i))}</option>`).join('');
  const sel = (k, i, v, cls = '') => `<select class="${cls}" data-k="${k}" data-i="${i}" aria-label="${k === 'cur' ? '지금' : '목표'}">${opt(v)}</select>`;
  const gs = gearTab ? st : cstore('gear'), gi = i => gs?.cur?.[i] || 0;
  const rows = GSLOT.map(([, n], i) => `<tr><th><span class="gpi q${gQ(G, gi(i))}"><img id="gp${i}" src="${gPic(G, i, gi(i))}" alt=""></span><small>${n}</small></th><td>${gearTab ? sel('cur', i, st.cur[i]) : [0, 1, 2].map(j => sel('cur', i * 3 + j, st.cur[i * 3 + j], 'sm')).join('')}</td><td>→</td><td>${sel('tgt', i, st.tgt[i])}</td></tr>`).join('');
  main.innerHTML = head + `<section class="card"><h2>내 영주 불러오기</h2><form class="calk clk" id="clk"><input inputmode="numeric" placeholder="왕국 번호" aria-label="왕국 번호" value="${esc(p?.k || '')}"><input placeholder="닉네임 또는 영주 ID" aria-label="닉네임 또는 영주 ID" autocomplete="off" value="${esc(p?.m?.n || p?.c || '')}"><button class="btn">불러오기</button></form><div id="cpick"></div>${msg ? `<p>${msg}</p>` : none('왕국 번호와 닉네임을 넣고 목록에서 고르세요. 직접 단계를 골라도 됩니다.')}</section>
    <section class="card"><h2>단계 고르기</h2><table class="ctab"><thead><tr><th></th><th>지금</th><th></th><th>목표 <select id="tall" aria-label="모두 목표"><option value="">모두</option>${opt(-1)}</select></th></tr></thead><tbody>${rows}</tbody></table>${gearTab ? '' : none('보석은 부위마다 3칸입니다. 목표는 부위의 3칸 모두에 적용됩니다.')}</section>
    <section class="card"><h2>필요한 재료</h2><div id="cres"></div>${note}</section>`;
  const calc = () => {
    const need = MAT.map(() => 0); let pw = 0;
    const one = (c, t) => { for (let i = c; i < t; i++) MAT.forEach((_, j) => need[j] += T[i][mi + j]); if (t > c) pw += (T[t - 1]?.[pi] || 0) - (T[c - 1]?.[pi] || 0); };
    st.cur.forEach((c, i) => one(c, st.tgt[gearTab ? i : Math.floor(i / 3)]));
    $('#cres').innerHTML = `<table class="ctab res"><thead><tr><th></th><th>필요</th><th>가진 양</th><th>부족</th></tr></thead><tbody>${MAT.map((n, j) => `<tr><th>${MIMG[j] ? `<img class="cmi" src="calc/img/${MIMG[j]}.webp" alt="">` : ''}${n}</th><td>${nf(need[j])}</td><td><input inputmode="numeric" data-h="${j}" value="${st.have[j] || ''}" aria-label="가진 양"></td><td class="${need[j] > (st.have[j] || 0) ? 'lack' : 'ok'}">${need[j] > (st.have[j] || 0) ? nf(need[j] - (st.have[j] || 0)) : '✓'}</td></tr>`).join('')}</tbody></table><p>전투력 <b>+${nf(pw)}</b></p>${gearTab ? '' : none('보석 비전 1개는 보석 매뉴얼 40개 또는 보석 도면 40개로 교환할 수 있습니다.')}`;
    $('#cres').querySelectorAll('[data-h]').forEach(x => x.onchange = () => { st.have[x.dataset.h] = +x.value.replace(/\D/g, '') || 0; cstore(sk, st); calc(); });
  };
  main.querySelectorAll('select[data-k]').forEach(x => x.onchange = () => { st[x.dataset.k][x.dataset.i] = +x.value; cstore(sk, st); calc(); if (gearTab && x.dataset.k === 'cur') { const i = +x.dataset.i, e = $('#gp' + i); e.src = gPic(G, i, st.cur[i]); e.parentNode.className = `gpi q${gQ(G, st.cur[i])}`; } });
  $('#tall').onchange = e => { if (e.target.value === '') return; const v = +e.target.value; st.tgt = st.tgt.map(() => v); main.querySelectorAll('select[data-k="tgt"]').forEach(x => x.value = v); cstore(sk, st); calc(); };
  // 닉네임을 치면 그 왕국 영주 중에서 찾아 목록으로 보여 주고, 고르면 불러온다
  const [ki, qi] = $('#clk').querySelectorAll('input'); let tm;
  const pick = async go => {
    const k = ki.value.replace(/\D/g, ''), q = qi.value.trim(), box = $('#cpick');
    if (!k || !q) { box.innerHTML = go && !k ? none('왕국 번호를 넣어 주세요.') : ''; return; }
    let W; try { W = await world(k); } catch { box.innerHTML = none('없는 왕국'); return; }
    if (/^\d{6,}$/.test(q) && (W.by[q] || go)) { location.hash = `#/calc/${tab}/${k}-${q}`; return; }
    const find = () => { const l = q.toLowerCase(); return W.members.filter(m => (m.n || '').toLowerCase().includes(l)).sort((a, b) => ((b.n || '').toLowerCase() === l) - ((a.n || '').toLowerCase() === l) || (b.p || 0) - (a.p || 0)); };
    let r = find(); if (!r.length && !W.all) { box.innerHTML = none('불러오는 중…'); await loadAll(W); r = find(); }
    if (ki.value.replace(/\D/g, '') !== k || qi.value.trim() !== q) return;
    if (go && r.length === 1) { location.hash = `#/calc/${tab}/${k}-${r[0].c}`; return; }
    box.innerHTML = r.length ? `<div class="cpl">${r.slice(0, 8).map((m, i) => li(W, m, i + 1, fmt(m.p)).replace(`#/p/${W.kid}/${m.c}`, `#/calc/${tab}/${k}-${m.c}`)).join('')}</div>` : none('영주를 찾지 못했습니다.');
  };
  qi.oninput = ki.oninput = () => { clearTimeout(tm); tm = setTimeout(() => pick(false), 300); };
  $('#clk').onsubmit = e => { e.preventDefault(); clearTimeout(tm); pick(true); };
  cstore(sk, st); calc();
}
function calcSvs(S, head, note) {
  const st = cstore('svs') || {};
  const inp = (k, ph = '') => `<input inputmode="numeric" data-s="${k}" value="${st[k] || ''}" placeholder="${ph}" aria-label="${k}">`;
  const used = ['speed', 'fc', 'troop', 'shardR', 'shardE', 'shardM', 'wheel', 'gear', 'charm', 'pet', 'markC', 'markA', 'stone', 'widget', 'mithril', 'beast', 'terror', 'gather'].filter(k => S.days.some(d => d.some(([x]) => x === k)));
  const field = k => k === 'speed' ? `<label><span>${SVSIT.speed}</span><span class="cin">${inp('speedD', '일')}${inp('speedH', '시간')}${inp('speedM', '분')}</span></label>`
    : k === 'gather' ? `<label><span>${SVSIT.gather}</span><span class="cin">${inp('meat', '고기')}${inp('wood', '나무')}${inp('coal', '석탄')}${inp('iron', '철')}</span></label>`
    : k === 'troop' ? `<label><span>${SVSIT.troop}</span><span class="cin">${inp('troop')}<select data-s="troopT" aria-label="병사 등급">${S.troop.map((_, i) => `<option value="${i}"${+st.troopT === i ? ' selected' : ''}>T${i + 1}</option>`).join('')}</select></span></label>`
    : k === 'beast' ? `<label><span>${SVSIT.beast}</span><span class="cin">${inp('beast')}<select data-s="beastL" aria-label="야수 레벨">${['1~10', '11~15', '16~20', '21~25', '26~30'].map((n, i) => `<option value="${i}"${+st.beastL === i ? ' selected' : ''}>Lv.${n}</option>`).join('')}</select></span></label>`
    : `<label><span>${SVSIT[k]}</span>${inp(k)}</label>`;
  main.innerHTML = head + `<section class="card"><h2>가진 아이템</h2><p class="sub">가진 양을 넣으면 준비 단계의 날마다 몇 점을 받는지 보여 줍니다.</p><div class="cform">${used.map(field).join('')}</div></section>
    <section class="card"><h2>날마다 받는 점수</h2><div id="cres"></div><p class="sub">같은 아이템을 여러 날에 셀 수는 없습니다. 아이템마다 점수가 가장 큰 날에 쓰세요. 날의 순서는 시즌마다 다를 수 있습니다.</p>${note}</section>`;
  const n = k => +String(st[k] || '').replace(/\D/g, '') || 0;
  const qty = k => k === 'speed' ? n('speedD') * 1440 + n('speedH') * 60 + n('speedM') : k === 'gather' ? 0 : n(k);
  const pts = (k, v) => k === 'troop' ? n('troop') * S.troop[+st.troopT || 0] : k === 'beast' ? n('beast') * S.beast[+st.beastL || 0] : k === 'gather' ? Math.floor(n('meat') / 1000) * 2 + Math.floor(n('wood') / 1000) * 2 + Math.floor(n('coal') / 200) * 2 + Math.floor(n('iron') / 50) * 2 : qty(k) * v;
  const calc = () => {
    const days = S.days.map(d => d.map(([k, v]) => [k, pts(k, v)]).filter(([, p]) => p > 0)), tot = days.map(d => d.reduce((s, [, p]) => s + p, 0)), top = Math.max(1, ...tot);
    $('#cres').innerHTML = days.map((d, i) => `<div class="cday"><h3><span>${i + 1}. ${SVSDAY[i]}</span> <b>${nf(tot[i])}</b></h3><div class="cbar"><i style="width:${tot[i] / top * 100}%"></i></div>${d.length ? `<p class="sub">${d.sort((a, b) => b[1] - a[1]).map(([k, p]) => `${SVSIT[k]} ${nf(p)}`).join(' · ')}</p>` : ''}</div>`).join('');
  };
  main.querySelectorAll('[data-s]').forEach(x => x[x.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => { st[x.dataset.s] = x.value; cstore('svs', st); calc(); });
  calc();
}

// ── 7. 드래곤 엠페러 예측 ─────────────────
// data/emperor.json (scripts/emperor.py 가 만든다). 경기 구역은 게임의 '프로스트 드래곤 엠페러' 화면에 나오는 왕국 범위다.
// 게임 화면 색: 짙은 파랑 판, 하늘색 테, 민트 제목, 금테 보라 리본, 파란 순위 막대와 트로피
const EMX = ['영주 장비', '펫', '전문가', '영주 보석', '영웅'];
// 게임에서 받은 엠페러 스킨 그림(emperor/). 이름과 효과는 게임 이름표(tr)로 언어마다 바꾼다
const EMSKIN = [['emperor/dragonis-dominion.jpg', 'Dragonis Dominion', '영주 정보 스킨', "Troops' Health", '+2.5%'], ['emperor/frost-dragon.jpg', 'Frost Dragon', '행군 스킨', 'Hunting March Speed', '+10.0%']];
const TROPHY = '<span class="emtr"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h3v3a4 4 0 0 1-4 4h-.3A5 5 0 0 1 13 14.9V18h3v3H8v-3h3v-3.1A5 5 0 0 1 8.3 12H8a4 4 0 0 1-4-4V5h3zm0 4H6v1a2 2 0 0 0 1 1.7zm10 0v2.7A2 2 0 0 0 18 8V7z"/></svg></span>';
// 서리용이 게임 영상처럼 날개를 퍼덕이며 10초쯤 날아다니다가, 무작위로 화면 밖으로 날아가거나 멀리 사라진다.
// 그림은 게임 영상(눈 배경·검정 배경 두 가지)에서 오린 움직이는 그림 한 장이다(날갯짓, 넓은 파란 빛 띠, 날개 끝 반짝이가 들어 있음).
// 지나간 길에는 파란 빛 줄기가 따라온다(화면 전체 캔버스 하나에 그린다). 그림이 커서(1MB 남짓) 다 받은 뒤에 날기 시작한다.
// main 이 아닌 body 에 붙여서, 1위 연맹·영주를 눌러 넘어간 화면에서도 계속 난다(flyKeep 이 그 화면 주소).
// 그 밖의 화면(위쪽 탭, 뒤로 가기 등)으로 옮기면 route() 가 dragonStop() 으로 바로 치운다. 화면을 가리지 않게 누를 수 없다
const DRAGON = 'emperor/frost-dragon-anim.webp', DBODY = [36, 53], DTILT = 22; // 그림 안 몸 가운데 자리(%), 머리가 덜 숙여지게 기울이는 각도
let flyEl = null, dragonReady = null, flyReq = 0, flyKeep = '';
function dragonFly() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!dragonReady) { const p = new Image(); p.src = DRAGON; dragonReady = (p.decode ? p.decode() : Promise.resolve()).catch(() => { }); }
  const my = ++flyReq; // 그림을 받는 동안 다른 화면으로 옮겼으면(dragonStop) 날지 않는다
  dragonReady.then(() => { if (my === flyReq) dragonLaunch(); });
}
function dragonStop() {
  flyReq++; flyKeep = '';
  flyEl?.remove(); flyEl = null; document.querySelectorAll('.emtrail').forEach(c => c.remove());
}
function dragonLaunch() {
  flyEl?.remove(); document.querySelectorAll('.emtrail').forEach(c => c.remove());
  const el = flyEl = document.createElement('div'); el.className = 'emfly'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<img src="${DRAGON}" alt=""><i class="dmk" style="left:${DBODY[0]}%;top:${DBODY[1]}%"></i>`;
  const cv = document.createElement('canvas'); cv.className = 'emtrail'; cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv, el);
  const R = (a, b) => a + Math.random() * (b - a), W = innerWidth, H = innerHeight, d = Math.random() < .5 ? 1 : -1; // d=-1 이면 좌우를 뒤집어 반대쪽에서 온다
  const at = (x, y, r, s, o = 1, f = 0) => ({ transform: `translate(${(d > 0 ? x : 1 - x) * W}px,${y * H}px) translate(-50%,-50%) rotate(${(r + DTILT) * d}deg) scale(${s * d},${s})`, opacity: o, filter: `blur(${f}px)` });
  const end = ['out', 'up', 'far'][Math.floor(Math.random() * 3)];
  const k = [at(1.3, R(-.35, -.15), 6, .6), at(R(.62, .75), R(.18, .3), 2, .85), at(R(.45, .58), R(.32, .45), -4, .9), at(R(.55, .68), R(.25, .35), 5, .95), at(R(.38, .5), R(.35, .5), -3, 1), at(R(.45, .55), R(.28, .4), 2, 1),
    end === 'out' ? at(-.55, R(.75, 1.2), 12, 1.8) // 보는 사람 옆을 스치듯 커지며 화면 밖으로
      : end === 'up' ? at(R(-.35, .05), -.55, -28, .85) // 위로 솟구쳐 화면 밖으로
        : at(R(.35, .65), R(.12, .28), 0, .05, 0, 3)]; // 하늘 멀리 작아지며 사라진다
  k.forEach((f, i) => { f.offset = [0, .16, .32, .48, .64, .8, 1][i]; f.easing = i === 5 && end !== 'far' ? 'ease-in' : 'ease-in-out'; });
  const fly = el.animate(k, { duration: 10000, fill: 'forwards' });
  // 빛 줄기: 몸 가운데가 지나간 1.5초 동안의 자리를 이어, 몸 쪽은 굵고 밝게 멀수록 가늘고 흐리게 칠한다
  const dpr = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d'), mk = el.querySelector('.dmk'), pts = [], LIFE = 1500;
  cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
  const ribbon = (wid, c0, c1) => {
    if (pts.length < 3) return;
    const L = [], Rt = [], n = pts.length - 1;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1, hw = p.w * wid * (.15 + .85 * i / n); L.push([p.x - ty / l * hw, p.y + tx / l * hw]); Rt.push([p.x + ty / l * hw, p.y - tx / l * hw]); });
    const gr = g.createLinearGradient(pts[0].x, pts[0].y, pts[n].x, pts[n].y); gr.addColorStop(0, c1); gr.addColorStop(1, c0);
    g.fillStyle = gr; g.beginPath(); L.concat(Rt.reverse()).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  };
  const tick = now => {
    if (!el.isConnected) { cv.remove(); return; }
    const r = mk.getBoundingClientRect(), w = el.getBoundingClientRect().width / 2, q = pts[pts.length - 1];
    if (!q || Math.hypot(r.left - q.x, r.top - q.y) > 1.5) pts.push({ x: r.left, y: r.top, t: now, w }); else q.t = now;
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    g.clearRect(0, 0, W, H);
    g.filter = 'blur(10px)'; ribbon(.32, 'rgba(60,170,255,.55)', 'rgba(60,170,255,0)');
    g.filter = 'blur(2px)'; ribbon(.12, 'rgba(120,210,255,.8)', 'rgba(120,210,255,0)');
    g.filter = 'none'; ribbon(.035, 'rgba(240,252,255,.9)', 'rgba(240,252,255,0)');
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  fly.finished.then(() => { el.remove(); cv.remove(); if (flyEl === el) { flyEl = null; flyKeep = ''; } }, () => { });
}
async function pageEmperor(n) {
  const fresh = !main.querySelector('.emp'); // 다른 화면에서 탭을 눌러 들어왔다(구역만 바꾼 게 아니다)
  const [E, idx] = await Promise.all([get('emperor.json'), get('index.json'), kingdoms().catch(() => null)]); // kingdoms: 스킨 이름표(KO)
  const head = `<section class="hero emh"><img class="emart" src="emperor/castle.jpg" alt=""><h1>프로스트 드래곤 엠페러</h1><p>우승 후보 예측</p></section>`;
  if (!E?.zones?.length) { main.innerHTML = head + `<section class="card">${none('예측 데이터를 준비하고 있습니다. 잠시 후 다시 열어 주세요.')}</section>`; return; }
  let mine = ''; try { mine = localStorage.empK || ''; } catch { }
  const inZ = (x, k) => k && x.lo <= +k && +k <= x.hi, home = E.zones.find(x => inZ(x, mine));
  const z = E.zones.find(x => x.n === +n) || home || E.zones.find(x => inZ(x, idx?.servers?.[0]?.kid)) || E.zones[E.zones.length - 1];
  const top = z.al[0], me = k => String(k) === mine ? ' me' : '', rk = r => r ? U.r(r) : '–';
  const ar = (a, i) => `<a class="emrow${me(a[0])}" href="#/k/${a[0]}/a/${a[1]}"${i ? '' : ' data-fly'}><span class="emno n${i + 1}">${i + 1}</span>${flag(a[4])}<span class="emnm"><b>${a[2] ? `[${esc(a[2])}] ` : ''}${esc(a[3] || '')}</b><small>왕국 #${a[0]} · ${U.inTop(a[8])}${a[9] ? ` · ${U.planets(a[9])}` : ''}</small><i class="embar"><em style="width:${a[6]}%"></em></i><small class="emrk">${EMX.map((m, j) => `<span>${m} ${rk(a[7][j])}</span>`).join(' · ')}</small>${a[10].length ? `<small>대표 영주 ${esc(a[10].join(', '))}</small>` : ''}</span><span class="emval"><b>${a[6].toFixed(1)}</b><small>점수</small></span>${TROPHY}</a>`;
  const pr = (p, i) => `<a class="emrow${me(p[0])}" href="#/p/${p[0]}/${p[1]}"${i ? '' : ' data-fly'}><span class="emno n${i + 1}">${i + 1}</span>${face(p[4])}<span class="emnm"><b>${p[3] ? `[${esc(p[3])}]` : ''}${esc(p[2] || 'ID ' + p[1])}</b><small>왕국 #${p[0]} · 전투력 ${fmt(p[5])}</small><i class="embar"><em style="width:${p[6]}%"></em></i><small class="emrk">${EMX.map((m, j) => `<span>${m} ${p[7][j] ? fmt(p[7][j]) : '–'}</span>`).join(' · ')}</small></span>${p[9] ? `<span class="empl"><img src="data/img/skin_icon_${esc(p[9])}.png" alt="도시 스킨" loading="lazy">${p[8] ? `<small>행성 ${ROMAN[p[8]]}</small>` : ''}</span>` : '<span></span>'}<span class="emval"><b>${p[6].toFixed(1)}</b><small>점수</small></span></a>`;
  const L = z.last, month = new Date(E.zones_at + '-01T00:00:00').toLocaleDateString(LOC, { year: 'numeric', month: 'long' });
  main.innerHTML = head + `<section class="emp"><div class="emz"><select id="ez" aria-label="경기 구역">${E.zones.map(x => `<option value="${x.n}"${x === z ? ' selected' : ''}>${U.zone(x.n)} · ${U.zoneOf(x.lo, x.hi)}${x === home ? ' · 내 왕국' : ''}</option>`).join('')}</select><form id="ek"><input type="number" inputmode="numeric" min="1" placeholder="내 왕국 번호" aria-label="내 왕국 번호" value="${esc(mine)}"><button class="btn">구역 찾기</button></form></div>
    <p class="emi"><b>${U.zone(z.n)}</b> · ${U.zoneOf(z.lo, z.hi)} · ${U.kCount(z.k)}${z.age ? ` · ${U.ageSpan(...z.age)}` : ''}</p><p class="emmsg" id="ekm" hidden></p>
    ${top ? `<div class="emst"><a class="emfl" data-fly href="#/k/${top[0]}/a/${top[1]}" aria-label="${esc(top[2])}">${flag(top[4])}</a><a class="emrib" data-fly href="#/k/${top[0]}/a/${top[1]}"><span>#${top[0]} [${esc(top[2])}] ${esc(top[3] || '')}</span></a><p class="emsub">예측 1위 · 점수 <b>${top[6].toFixed(1)}</b></p>${L ? `<p class="emlast"><span><small>지금 엠페러</small> <b>#${L[0]} ${L[5] ? `<a href="#/k/${L[0]}/a/${L[5]}">[${esc(L[1])}]</a>` : `[${esc(L[1])}]`}${L[6] ? `<a href="#/p/${L[0]}/${L[6]}">${esc(L[2])}</a>` : esc(L[2])}</b></span><span>${U.lastRank(rk(L[3]), rk(L[4]))}</span></p>` : ''}</div>` : none('이 구역은 아직 순위 데이터가 없습니다.')}</section>
    ${top ? `<div class="two"><section class="emp emcard"><h2>우승 후보 연맹</h2>${z.al.map(ar).join('')}</section><section class="emp emcard"><h2>가장 센 영주</h2>${z.pl.map(pr).join('')}</section></div>` : ''}
    <section class="emp emcard"><h2>엠페러 스킨</h2><div class="emsk">${EMSKIN.map(([src, n, t, b, v]) => `<figure><img src="${src}" alt="" loading="lazy"><figcaption><b>${esc(tr(n))}</b><small>${t} · ${U.evDays(30)}</small><span>${esc(tr(b))} <em>${v}</em></span></figcaption></figure>`).join('')}</div></section>
    <section class="emp emcard emnote"><h2>예측 방법</h2><p>구역 안 모든 왕국의 순위(왕국마다 상위 50명)에서 영주 장비, 펫, 전문가, 영주 보석, 영웅 항목마다 구역 상위 100명을 뽑았습니다. 같은 연맹 사람들의 값을 더해 가장 높은 연맹을 100점으로 놓고, 다섯 항목 점수를 평균했습니다. 영주 점수는 항목마다 구역 1등을 100점으로 놓고 평균했습니다.</p><p>전투력은 병사 수의 영향이 커서 넣지 않았습니다. 엠페러는 점령 시간으로 겨루므로 활동 시간과 연맹 단합에 따라 결과가 달라질 수 있습니다.</p><p>${U.empBasis(month)}${z.guess ? ' 이 구역은 게임 화면에서 범위를 확인하지 못해 앞뒤 구역 사이의 왕국으로 채웠습니다.' : ''} ${U.empAt(new Date(E.at + 'T00:00:00').toLocaleDateString(LOC))}</p></section>`;
  main.querySelectorAll('[data-fly]').forEach(a => a.addEventListener('click', () => { flyKeep = a.hash; dragonFly(); }));
  if (fresh) dragonFly();
  $('#ez').onchange = e => { location.hash = '#/emperor/' + e.target.value; };
  $('#ek').onsubmit = e => {
    e.preventDefault();
    const k = e.target.querySelector('input').value.trim(), x = E.zones.find(y => inZ(y, k)), msg = $('#ekm');
    if (!x) { msg.hidden = false; msg.textContent = '경기 구역 표에 없는 왕국입니다. 아직 엠페러에 참여하지 않는 왕국일 수 있습니다.'; return; }
    try { localStorage.empK = k; } catch { }
    if (x === z) { last = ''; route(); } else location.hash = '#/emperor/' + x.n;
  };
}

// ── 주소와 테마 ───────────────────────────
let seq = 0, last = '';
// 메뉴의 주황색 표시. 왕국·연맹·플레이어처럼 메뉴에 없는 화면은 들어오기 전에 있던 메뉴를 그대로 둔다(연맹 현황 → 연맹 → 연맹원)
// ── 영웅 도감 (data/heroes.json 은 scripts/heroes.py 가 만든다) ──
const HD = { q: '', gen: '', cls: '', use: '', sort: 'use', kg: '' };
const SHARD = [1, 1, 2, 2, 2, 2, 5, 5, 5, 5, 5, 15, 15, 15, 15, 15, 15, 40, 40, 40, 40, 40, 40, 100, 100, 100, 100, 100, 100, 100]; // 성급마다 여섯 단계, 모든 영웅이 같다
const hName = n => KO[n] || HERO[n] || n, hGen = g => g === 'R' ? '희귀' : g === 'E' ? '에픽' : 'S' + g, hQ = g => g === 'R' ? 3 : g === 'E' ? 4 : 5;
const useP = (a, b) => b ? (a / b * 100).toFixed(a / b < .1 ? 1 : 0) + '%' : '–';
const useBar = (a, b) => `<span class="ubar"><i style="width:${b ? Math.min(100, a / b * 100) : 0}%"></i></span>`;
const hPic = (h, c = '') => `<span class="hpic q${hQ(h[1])} ${c}">${img(h[3], '', PERSON)}${armBadge(ARM[h[2]])}</span>`;
async function pageHero(name) {
  const [D, ST] = await Promise.all([get('heroes.json'), guide('stories.json').catch(() => null)]);
  if (!D) { main.innerHTML = `<section class="hero"><h1>영웅 도감</h1></section>${none('아직 데이터가 없습니다.')}`; return; }
  const basis = `<p class="sub">플레이어 ${D.n.toLocaleString()} · ${when(D.at)}</p>`;
  const i = name ? D.h.findIndex(h => h[0] === name) : -1;
  if (i >= 0) return pageHeroOne(D, i, basis, say2(ST?.[name]), ST);
  const gens = [...new Set(D.h.map(h => h[1]))].filter(g => g !== 'R' && g !== 'E').sort((a, b) => b - a).concat('E', 'R');
  const sel = (k, label, list) => `<select data-hd="${k}" aria-label="${label}">${list.map(([v, t]) => `<option value="${v}"${String(HD[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  main.innerHTML = `<section class="hero"><h1>영웅 도감</h1><p>전투력 상위 플레이어가 경기장에서 실제로 쓰는 영웅을 모았습니다.</p></section>
    <section class="card"><div class="bar-f"><input type="search" id="hq" placeholder="영웅 검색" aria-label="영웅 검색" value="${esc(HD.q)}">
    ${sel('gen', '영웅 세대', [['', '모든 세대'], ...gens.map(g => [g, hGen(g)])])}${sel('cls', '병종', [['', '모든 병종'], ...[1, 2, 3].map(c => [c, ARM[c][0]])])}${sel('use', '쓰임새', [['', '모든 쓰임새'], ...['b', 'r', 'g'].map(k => [k, HUSE[k][1]])])}
    ${sel('sort', '정렬 기준', [['use', '사용률 높은 순'], ['new', '최신 세대 순']])}</div>
    <label class="hkg"><b>내 왕국의 영웅 세대</b> ${sel('kg', '내 왕국의 영웅 세대', [['', '전체'], ...Object.keys(D.g).map(g => [g, 'S' + g])])}</label>
    <p class="sub">고르면 같은 세대 왕국의 사용률이 나옵니다.</p></section><div class="dex" id="dex"></div>${basis}`;
  const draw = () => {
    const [n, c] = HD.kg ? D.g[HD.kg] : [D.n, null], use = j => c ? c[j] || 0 : D.h[j][4], q = HD.q.trim().toLowerCase(), ord = g => g === 'R' ? -1 : g === 'E' ? 0 : g;
    const rows = D.h.map((h, j) => [h, j]).filter(([h]) => (!HD.gen || String(h[1]) === HD.gen) && (!HD.cls || String(h[2]) === HD.cls) && (!HD.use || heroUse(h[0])[HD.use]) && (!q || h[0].toLowerCase().includes(q) || hName(h[0]).toLowerCase().includes(q)))
      .sort((a, b) => (HD.sort === 'new' ? ord(b[0][1]) - ord(a[0][1]) : 0) || use(b[1]) - use(a[1]));
    $('#dex').innerHTML = rows.map(([h, j]) => `<a class="dc" href="#/hero/${encodeURIComponent(h[0])}">${hPic(h)}<b>${esc(hName(h[0]))}</b><small>${hGen(h[1])} · ${ARM[h[2]][0]}</small>${useBar(use(j), n)}<span class="du">${useP(use(j), n)}</span></a>`).join('') || none('조건에 맞는 영웅이 없습니다.');
  };
  $('#hq').oninput = e => { HD.q = e.target.value; draw(); };
  main.querySelectorAll('[data-hd]').forEach(s => s.onchange = () => { HD[s.dataset.hd] = s.value; draw(); });
  draw();
}
// 어디에 좋을까: 병종의 역할과, 경기장에서 같은 병종 3위 안에 드는 왕국 세대(사용률 10% 이상)
const HROLE = { 1: '앞줄에서 적의 공격을 받아 내며 버티는 역할입니다.', 2: '가운데에서 공격과 방어를 함께 맡는 역할입니다.', 3: '뒷줄에서 큰 피해를 주는 역할입니다.' };
// 첫 번째 원정 스킬(5레벨): [효과, 값(%), 확률(%), 적용되는 병종]. 효과 이름은 HEFF
const HEFF = { A: () => tr("Troops' Attack"), D: () => tr("Troops' Defense"), H: () => tr("Troops' Health"), L: () => tr("Troops' Lethality"), a: () => tr("Enemy Troops' Attack"), d: () => tr("Enemy Troops' Defense"), l: () => tr("Enemy Troops' Lethality"), X: () => '주는 피해', T: () => '받는 피해', t: () => '적이 받는 피해', x: () => '적이 주는 피해', N: () => '일반 공격 피해', S: () => '체력 소모', i: () => tr('Iron Gathering Speed'), w: () => tr('Wood Gathering Speed'), c: () => tr('Coal Gathering Speed'), m: () => tr('Meat Gathering Speed') };
const HSK = {
  Smith: [['i', 25]], Eugene: [['w', 25]], Charlie: [['c', 25]], Cloris: [['m', 25]], Gina: [['S', -20]],
  Jessie: [['X', 25]], Jasser: [['X', 25]], Jeronimo: [['X', 25]], Sonya: [['X', 20]], Dominic: [['X', 20]], Aisling: [['X', 20]],
  'Seo-yoon': [['A', 25]], Bradley: [['A', 25]], Magnus: [['A', 25]], Rufus: [['A', 25]], Viveca: [['A', 25]],
  Blanchette: [['L', 25]], Hervor: [['L', 25]], Hank: [['L', 25]], Bertha: [['L', 25]],
  Hendrik: [['d', -25]], Ligeia: [['d', -25]], Estrella: [['d', -25]], Eleanor: [['d', -25]], Luca: [['d', -25]],
  Gwen: [['t', 25]], Mia: [['t', 50, 50]], Flora: [['t', 50, 50]], Lynn: [['X', 50, 40]], Greg: [['X', 40, 20]], Alonso: [['L', 50, 40]], Reina: [['N', 30]],
  Gregory: [['A', 15], ['D', 10]], Philly: [['A', 15], ['D', 10]], Zinman: [['D', 10], ['H', 10]], Flint: [['X', 100, 0, 1]],
  Wayne: [['X', 25]], Norah: [['X', 15, 0, 1], ['X', 15, 0, 3], ['T', -15, 0, 1], ['T', -15, 0, 3]], Edith: [['X', 20, 0, 2], ['T', -20, 0, 3]],
  'Ling Xue': [['a', -20]], Logan: [['a', -20]], Freya: [['a', -20]], Vulcanus: [['a', -20]], Elif: [['a', -25]], Ursar: [['a', -25]], Nikola: [['a', -25]], Aurora: [['a', -25]],
  Fred: [['l', -20]], Lloyd: [['l', -20]], Cara: [['l', -20]], Balor: [['l', -20]], 'Lumak Bokan': [['x', -20]],
  Sergey: [['T', -20]], Bahiti: [['T', -20]], Karol: [['T', -20]], Xura: [['T', -20]], Aisha: [['T', -25]], Natalia: [['T', -50, 40]], Molly: [['T', -50, 40]], Hector: [['T', -50, 40]],
  Patrick: [['H', 25]], Eleonora: [['H', 25]], Seigel: [['H', 25]], Jordan: [['H', 25]], Gatot: [['D', 30, 0, 1]], Gisela: [['D', 30, 0, 1]], Aiden: [['D', 50, 40, 1]], 'Wu Ming': [['T', -25, 0, 1]], Ahmose: [['T', -70, 0, 1]],
};
// 몇 번에 한 번씩 발동해 숫자 하나로 적기 어려운 영웅. Wayne 은 네 번에 한 번 더 공격하는 것을 평균으로 적었다
Object.assign(HSK, { Renee: [['X', 200, 0, 2]], Gordon: [['X', 100, 0, 2]] });
// 쓰임새: 2 잘 맞음, 1 조건부. b 곰 사냥 참가, r 공격 집결 참가, g 수비 지원
const HWEAK = ['Reina', 'Gregory', 'Philly', 'Zinman', 'Norah', 'Edith', 'Renee', 'Gordon', 'Flint', 'Gwen', 'Wayne'];
function heroUse(n) {
  const k = HSK[n]; if (!k) return {};
  const e = k.map(x => x[0]).join(''), lv = k[0][2] || k[0][3] || HWEAK.includes(n) ? 1 : 2, u = {};
  if (/[iwcm]/.test(e)) return { c: 2 };
  if (e === 'S') return { h: 2 };
  if (/[XALdtN]/.test(e)) { u.b = n === 'Mia' ? 2 : lv; u.r = n === 'Gwen' ? 2 : lv; }
  if (/[TDHalx]/.test(e)) u.g = lv;
  if (n === 'Flint' || n === 'Edith') delete u.b;
  return u;
}
// 곰 사냥 집결을 직접 열 때 앞세우기 좋은 왕국 세대
const HLEAD = { Jeronimo: 'S1', Natalia: 'S1', Molly: 'S1–S2', Bahiti: 'S1–S3', Zinman: 'S1', Flint: 'S2–S3', Alonso: 'S2–S5', Mia: 'S3–S13', Lynn: 'S4–S6', Hector: 'S5', Gwen: 'S5–S6', Bradley: 'S7–S9', Blanchette: 'S10–S12', Rufus: 'S11–S15', Vulcanus: 'S13–S15', Dominic: 'S14+', Aisling: 'S16+', Eleanor: 'S17+' };
const HUSE = { b: ['🐻', '곰 사냥 참가'], r: ['⚔️', '공격 집결 참가'], g: ['🛡️', '수비 지원'], c: ['⛏️', '자원 채집'], h: ['🐺', '야수 사냥'] };
function heroUseHtml(n) {
  const k = HSK[n]; if (!k) return '';
  const u = heroUse(n), tag = Object.entries(u).map(([t, v]) => `<span class="${v === 2 ? 'ok' : ''}">${HUSE[t][0]} ${HUSE[t][1]}${v === 2 ? '' : ' <small>조건부</small>'}</span>`).join('') + (HLEAD[n] ? `<span class="ok">${'🚩'} 곰 사냥 집결장 <small>${HLEAD[n]}</small></span>` : '');
  const eff = k.map(([e, v, p, a]) => `<li>${a ? ARM[a][0] + ' · ' : ''}${esc(HEFF[e]())} <b>${v > 0 ? '+' : '−'}${Math.abs(v)}%</b>${p ? ` <small>(확률 ${p}%)</small>` : ''}</li>`).join('');
  return `<div class="hut">${tag}</div><h3 class="gl">${u.c || u.h ? '대표 원정 스킬' : '첫 번째 원정 스킬'} · Lv.5</h3><ul class="hsk">${eff}</ul>${u.c || u.h ? '' : '<p class="sub">집결에 참가할 때는 맨 앞 영웅의 첫 번째 원정 스킬만 적용됩니다.</p>'}${u.g && !u.b ? '<p class="sub">곰 사냥에 참가할 때는 다른 영웅을 앞세우세요.</p>' : ''}${Object.values(u).includes(1) ? '<p class="sub">조건부는 효과가 작거나, 확률로 발동하거나, 일부 병종에만 적용되는 스킬입니다.</p>' : ''}`;
}
function heroGood(D, i) {
  const h = D.h[i], top = Object.entries(D.g).map(([g, [n, c]]) => [g, 1 + D.h.filter((o, j) => o[2] === h[2] && (c[j] || 0) > (c[i] || 0)).length, c[i] || 0, n]).filter(([, r, v, n]) => r <= 3 && v / n >= .1);
  return `<section class="card"><h2>어디에 좋을까?</h2><p class="story">${HROLE[h[2]]}</p>${heroUseHtml(h[0])}${top.length ? `<h3 class="gl">경기장에서 많이 쓰는 왕국 세대</h3><div class="hgd">${top.map(([g, r, v, n]) => `<span class="r${r}"><b>S${g}</b><em>${U.r(r)}</em><small>${useP(v, n)}</small></span>`).join('')}</div><p class="sub">같은 병종 영웅 중 사용률 순위입니다. 3위 안에 드는 세대만 보여줍니다.</p>` : `<p class="sub">경기장에서 같은 병종 사용률 3위 안에 드는 세대가 없습니다.</p>`}</section>`;
}
function pageHeroOne(D, i, basis, story, ST) {
  // 이야기에 서로 이름이 나오는 영웅
  const has = (a, b) => new RegExp(`\\b${b}\\b`).test(ST?.[a]?.en || ''), kin = D.h.filter((o, j) => j !== i && (has(D.h[i][0], o[0]) || has(o[0], D.h[i][0])));
  const h = D.h[i], st = cstore('hero') || [0, 30];
  const opts = v => Array.from({ length: 31 }, (_, k) => `<option value="${k}"${k === v ? ' selected' : ''}>★${Math.floor(k / 6)}${k % 6 ? ` + ${k % 6}/6` : ''}</option>`).join('');
  const gens = Object.entries(D.g).filter(([, [n, c]]) => c[i] / n >= .001);
  main.innerHTML = `<section class="hero center"><a class="back" href="#/hero" aria-label="영웅 도감">←</a>${hPic(h, 'big')}<h1>${esc(hName(h[0]))}</h1><p>${hGen(h[1])} · ${ARM[h[2]][0]}</p></section>
    <section class="card"><dl class="stats"><div><dt>사용률</dt><dd>${useP(h[4], D.n)}</dd></div><div><dt>평균 성급</dt><dd>${h[5] == null ? '–' : '★ ' + h[5]}</dd></div>${h[6] == null ? '' : `<div><dt>전용 장비 평균 레벨</dt><dd>${h[6]}</dd></div>`}</dl></section>
    ${heroGood(D, i)}
    ${story ? `<section class="card"><h2>이야기</h2><p class="story">${esc(story)}</p>${kin.length ? `<h3 class="gl">이야기에 함께 나오는 영웅</h3><div class="mates">${kin.map(o => `<a href="#/hero/${encodeURIComponent(o[0])}">${hPic(o)}<b>${esc(hName(o[0]))}</b></a>`).join('')}</div>` : ''}</section>` : ''}
    <div class="two"><section class="card"><h2>왕국 세대별 사용률</h2>${gens.length ? `<div class="ug">${gens.map(([g, [n, c]]) => `<b>S${g}</b>${useBar(c[i], n)}<span>${useP(c[i], n)}</span>`).join('')}</div>` : none('아직 데이터가 없습니다.')}</section>
    <div><section class="card"><h2>함께 많이 쓰는 영웅</h2><div class="mates">${(D.m[i] || []).map(([j, c]) => `<a href="#/hero/${encodeURIComponent(D.h[j][0])}">${hPic(D.h[j])}<b>${esc(hName(D.h[j][0]))}</b><small>${useP(c, h[4])}</small></a>`).join('') || none('아직 데이터가 없습니다.')}</div></section>
    <section class="card"><h2>영웅 조각 계산기</h2><div class="shc"><label>지금 <select id="sh0">${opts(st[0])}</select></label><span>→</span><label>목표 <select id="sh1">${opts(st[1])}</select></label></div><p class="shr"><span>필요한 조각</span> <b id="shn"></b></p></section></div></div>
    ${basis}`;
  const calc = () => { const a = +$('#sh0').value, b = +$('#sh1').value; cstore('hero', [a, b]); $('#shn').textContent = SHARD.slice(a, Math.max(a, b)).reduce((s, v) => s + v, 0).toLocaleString(); };
  $('#sh0').onchange = $('#sh1').onchange = calc; calc();
}

// ── 이벤트 도감 (guide/events.json, 영웅 이야기는 guide/stories.json. 한국어와 영어가 있고 다른 언어는 영어로 보인다) ──
const guide = f => cache['guide/' + f] ??= fetch('guide/' + f, { cache: 'no-cache' }).then(r => { if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); }).catch(e => { delete cache['guide/' + f]; throw e; });
const say2 = o => o?.[LANG] ?? o?.en ?? '';
const EVT = { a: '연맹', s: '개인', k: '왕국 대전', n: '신규 영주', h: '시즌' }, ET = { t: '' };
const evImg = e => `<div class="eim"><img src="${esc(e.img)}" alt="" loading="lazy"></div>`;
const evCard = e => `<a class="ecd e-${e.t}" href="#/event/${e.id}">${evImg(e)}<div class="etx"><small>${EVT[e.t]}</small><h2>${esc(say2(e.n))}</h2>${LANG === 'ko' ? `<i>${esc(e.n.en)}</i>` : ''}<p>${esc(say2(e.d))}</p>${say2(e.w) ? `<b>⏰ ${esc(say2(e.w))}</b>` : ''}</div></a>`;
function pageEventOne(E, e) {
  const X = EVI[e.x.evi], ul = (h, a, n) => a?.length ? `<section class="card"><h2>${h}</h2><${n ? 'ol class="evo"' : 'ul class="evt"'}>${a.map(v => `<li>${esc(say2(v))}</li>`).join('')}</${n ? 'ol' : 'ul'}></section>` : '';
  main.innerHTML = `<section class="hero center"><a class="back" href="#/event" aria-label="이벤트 도감">←</a><img class="evbig" src="${esc(e.img)}" alt=""><h1>${esc(say2(e.n))}</h1><p>${EVT[e.t]}${LANG === 'ko' ? ` · ${esc(e.n.en)}` : ''}</p></section>
    <section class="card"><p class="story">${X ? X.d : esc(say2(e.d))}</p>${say2(e.w) ? `<p class="evw">⏰ ${esc(say2(e.w))}</p>` : ''}</section>
    ${X ? `<div class="two"><section class="card"><h2>진행 순서</h2><dl class="evl">${X.s.map(([h, v]) => `<div><dt>${h}</dt><dd>${v}</dd></div>`).join('')}</dl></section><section class="card"><h2>💡 팁</h2><ul class="evt">${X.t.map(v => `<li>${v}</li>`).join('')}</ul>${X.go ? `<p class="acts">${X.go.map(([h, n]) => `<a class="btn" href="${h}">${n} →</a>`).join('')}</p>` : ''}</section></div>`
      : `<div class="two"><div>${ul('진행 순서', e.x.p, 1)}${ul('참여 조건', e.x.r)}</div><div>${ul('보상', e.x.g)}${ul('💡 팁', e.x.t)}</div></div>`}
    <p class="sub">이벤트 내용은 게임 업데이트에 따라 바뀔 수 있습니다. 정확한 내용은 게임 안 이벤트 화면을 확인해 주세요.</p>
    <h2>같은 종류 이벤트</h2><div class="evg">${E.filter(o => o.t === e.t && o !== e).slice(0, 3).map(evCard).join('')}</div>`;
}
async function pageEvent(id) {
  const E = await guide('events.json'), one = id && E.find(e => e.id === id);
  if (one) return pageEventOne(E, one);
  main.innerHTML = `<section class="hero"><h1>이벤트 도감</h1><p>이벤트마다 무엇을 하는지 짧게 정리했습니다.</p></section>
    <div class="chips" role="group" aria-label="이벤트 종류">${[['', '전체'], ...Object.entries(EVT)].map(([k, n]) => `<button class="btn" data-et="${k}">${n}</button>`).join('')}</div><div class="evg" id="evg"></div>`;
  const draw = () => {
    main.querySelectorAll('[data-et]').forEach(b => b.setAttribute('aria-pressed', b.dataset.et === ET.t));
    $('#evg').innerHTML = E.filter(e => !ET.t || e.t === ET.t).map(evCard).join('');
  };
  main.querySelectorAll('[data-et]').forEach(b => b.onclick = () => { ET.t = b.dataset.et; draw(); });
  draw();
}

const MENU = { '': '', vs: 'vs', vsp: 'vs', ally: 'ally', top: 'top', emperor: 'emperor', analysis: 'analysis', cal: 'cal', calc: 'calc', hero: 'hero', event: 'event' };
let menu = null;
async function route() {
  const my = ++seq, [pg = '', ...r] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (pg !== 'emperor' && location.hash !== flyKeep) dragonStop(); // 엠페러 탭 밖으로 옮기면 나는 용을 바로 치운다(1위 연맹·영주를 눌러 간 화면은 빼고)
  if (menu === null) try { menu = sessionStorage.menu ?? null; } catch { } // 새로고침해도 이어 간다
  menu = pg in MENU ? MENU[pg] : menu ?? (pg === 'k' && r[1] === 'a' ? 'ally' : ''); // 링크로 바로 연 연맹 화면은 연맹 현황
  try { sessionStorage.menu = menu; } catch { }
  document.querySelectorAll('.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + menu)); setTimeout(navIn);
  document.body.classList.toggle('emv', menu === 'emperor' && (pg === 'p' || (pg === 'k' && r[1] === 'a'))); // 엠페러 탭에서 들어간 연맹·영주 화면은 엠페러 탭처럼 남색으로
  const key = pg === 'analysis' || pg === 'emperor' ? pg : pg + r[0] + r[1]; if (key !== last) { main.innerHTML = none('불러오는 중…'); scrollTo(0, 0); } last = key;
  try {
    // 늦게 끝난 이전 화면이 새 화면을 덮지 않게, 데이터부터 받아 둔다
    if (pg === 'k' || pg === 'p') await world(r[0]); else if (pg !== 'analysis') await kingdoms();
    if (my !== seq) return;
    await (pg === 'k' ? pageKingdom(...r) : pg === 'p' ? pagePlayer(...r) : pg === 'vs' ? pageVs(...r) : pg === 'vsp' ? pageVsp(...r) : pg === 'ally' ? pageAlly() : pg === 'top' ? pageTop() : pg === 'emperor' ? pageEmperor(...r) : pg === 'find' ? pageFind(...r) : pg === 'map' ? pageMap() : pg === 'analysis' ? pageAnalysis(r[0], () => my === seq) : pg === 'cal' ? pageCal(...r) : pg === 'calc' ? pageCalc(...r) : pg === 'hero' ? pageHero(r[0]) : pg === 'event' ? pageEvent(r[0]) : pageKingdoms());
  } catch (e) { console.error(e); if (my === seq) main.innerHTML = `<section class="card">데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</section>`; }
}
$('#theme').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.theme = t; } catch { } };
addEventListener('hashchange', route);
// 머리글과 꼬리말도 고른 언어로. 언어 이름은 번역되지 않게 \u 로 적는다
const LANGS = { ko: '\uD55C\uAD6D\uC5B4', en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', ru: 'Русский', tr: 'Türkçe', 'zh-CN': '简体中文', 'zh-TW': '繁體中文', ja: '日本語', it: 'Italiano', pl: 'Polski', th: 'ไทย', id: 'Indonesia', ar: 'العربية' };
document.documentElement.lang = LANG; if (!document.documentElement.dataset.lang) document.title = '화이트아웃 왕국 현황';
$('.logo').innerHTML = `${LANG === 'ko' ? '<img src="wordmark.png" alt="화이트아웃 서바이벌" width="115" height="44">' : '<img src="wordmark-en.png" alt="Whiteout Survival" width="165" height="44">'}<span>왕국 현황<small>화이트아웃 서바이벌 유저 사이트</small></span>`;
$('.top nav').setAttribute('aria-label', '메뉴');
const navIn = () => { const n = $('.top nav'), a = n.querySelector('[aria-current]'); if (a) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; }; // 좁은 화면에서 고른 메뉴가 보이게 옆으로 민다
setTimeout(navIn);
[...$('.top nav').children].forEach((a, i) => { a.textContent = ['왕국 목록', '연맹 현황', '전체 순위', '엠페러 예측', '비교', '일정', '이벤트', '계산기', '영웅 도감', '데이터 분석'][i]; });
$('#theme').setAttribute('aria-label', '밝은 화면, 어두운 화면 바꾸기');
$('#theme').insertAdjacentHTML('beforebegin', `<select id="lang" aria-label="Language">${Object.entries(LANGS).map(([k, n]) => `<option value="${k}"${k === LANG ? ' selected' : ''}>${n}</option>`).join('')}</select>`);
$('#lang').onchange = e => { try { localStorage.lang = e.target.value; } catch { } if (document.documentElement.dataset.lang) location.href = e.target.value + location.hash; else location.reload(); };
// 공식 채널: 바닥에 로고만 두고 누르면 새 창으로. 네이버는 한국어 화면에만, X 는 한국어면 한국 계정
const ICON = { naver: 'M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845Z', instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077', discord: 'M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z', facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z', x: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z', youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z', github: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12', apple: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
  googleplay: 'M22.018 13.298l-3.919 2.218-3.515-3.493 3.543-3.521 3.891 2.202a1.49 1.49 0 0 1 0 2.594zM1.337.924a1.486 1.486 0 0 0-.112.568v21.017c0 .217.045.419.124.6l11.155-11.087L1.337.924zm12.207 10.065l3.258-3.238L3.45.195a1.466 1.466 0 0 0-.946-.179l11.04 10.973zm0 2.067l-11 10.933c.298.036.612-.016.906-.183l13.324-7.54-3.23-3.21z',
  gift: 'M20 7h-2.18A3 3 0 0 0 12 3.76 3 3 0 0 0 6.18 7H4a2 2 0 0 0-2 2v2a1 1 0 0 0 1 1h1v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8h1a1 1 0 0 0 1-1V9a2 2 0 0 0-2-2Zm-5-2a1 1 0 1 1 0 2h-2a2 2 0 0 1 2-2ZM9 5a2 2 0 0 1 2 2H9a1 1 0 0 1 0-2Zm2 15H6v-8h5Zm0-10H4V9h7Zm7 10h-5v-8h5Zm2-10h-7V9h7Z' };
const SNS = [
  ...(LANG === 'ko' ? [['naver', 'https://cafe.naver.com/whiteoutsurvival01', '네이버 카페']] : []),
  ['instagram', 'https://www.instagram.com/whiteoutsurvival/', 'Instagram'],
  ['discord', 'https://discord.gg/whiteoutsurvival', 'Discord'],
  ['facebook', 'https://www.facebook.com/WhiteoutSurvival', 'Facebook'],
  LANG === 'ko' ? ['x', 'https://x.com/WOS_Korea', 'X (@WOS_Korea)'] : ['x', 'https://x.com/WOS_Global', 'X (@WOS_Global)'],
  ['youtube', 'https://www.youtube.com/@WhiteoutSurvivalOfficial', 'YouTube'],
  ['apple', 'https://apps.apple.com/us/app/whiteout-survival/id6443575749', 'App Store'],
  ['googleplay', 'https://play.google.com/store/apps/details?id=com.gof.global&hl=' + LANG, 'Google Play'],
  ['gift', 'https://wos-giftcode.centurygame.com/', '쿠폰 교환', '쿠폰 교환'],
];
$('footer').innerHTML = `<nav class="sns" aria-label="공식 채널"><span>공식 채널</span>${SNS.map(([i, u, n, t]) => `<a href="${u}" target="_blank" rel="noopener" title="${n}" aria-label="${n}" class="sns-${i}${t ? ' txt' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[i]}"/></svg>${t ? `<span>${t}</span>` : ''}</a>`).join('')}</nav><p class="me"><a href="https://github.com/suyeong-cookie/WhiteOutSurvival_User_Status" target="_blank" rel="noopener" title="GitHub" aria-label="GitHub"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON.github}"/></svg>GitHub</a><span>문의</span> <a href="mailto:didtndud2000@naver.com">didtndud2000@naver.com</a></p><p>데이터 출처: <a href="https://api.whiteoutstats.com/" rel="noopener">api.whiteoutstats.com</a>. 실제 게임과 차이가 날 수 있습니다. 공식 사이트가 아닌 유저 사이트이며, 게임 이미지의 권리는 Century Games에 있습니다.</p>`;
document.querySelector('.logo').addEventListener('click', e => { if (location.hash.replace(/^#\/?/, '') === '') { e.preventDefault(); last = ''; route(); } scrollTo(0, 0); });
route();
