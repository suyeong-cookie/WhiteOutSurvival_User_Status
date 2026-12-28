// 프로필 새로고침 버튼이 부르는 작은 서버 (Cloudflare Workers).
// API 키는 여기 적지 않고, Cloudflare 설정의 비밀 값 WOS_KEY 에 넣는다.
const SITE = 'https://suyeong-cookie.github.io';
const SITES = [SITE, 'https://wos-status.vercel.app']; // 새로고침을 허용할 사이트 주소
const KEEP = 500;          // 하루 호출이 이보다 적게 남으면 새로고침을 막는다 (자동 수집 몫)
const saved = new Map();   // 같은 사람은 5분 안에 다시 부르지 않는다
const visitors = new Map(); // 한 사람이 1분에 5번까지
let blockedUntil = 0;

const reply = (body, status = 200) => new Response(typeof body === 'string' ? body : JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': SITE, Vary: 'Origin', 'Cache-Control': 'no-store' },
});

async function load(id, key) {
  const res = await fetch(`https://api.whiteoutstats.com/v1/players/${id}?include=base,heroes,ranks,chief_gear,troops&max_age=300&wait=45`, {
    headers: { Authorization: 'Bearer ' + key, Accept: 'application/json', 'User-Agent': 'wos-server-compare/1.0' },
  });
  const left = res.headers.get('X-RateLimit-Remaining-Day');
  if (left !== null && +left < KEEP) blockedUntil = Date.now() + 10 * 60e3;
  if (res.status === 429) return { status: 429, text: '{"error":"busy"}' };
  if (res.status === 404) return { status: 404, text: '{"error":"notfound"}' };
  if (res.status === 202) return { status: 503, text: '{"error":"pending"}' };
  if (!res.ok) return { status: 502, text: '{"error":"api"}' };
  return { status: 200, text: await res.text() };
}

const extra = new Map(); // 공개 페이지 정보 30분 보관
const slimP = j => ({
  skins: (j.skins || []).map(s => ({ t: s.skintype, n: s.name, i: s.icon, e: s.expire_ts })),
  offices: [].concat(j.offices || []).filter(o => o && o.name).map(o => ({ n: o.name, k: o.kind_label, r: o.realm_label, i: o.icon_url, at: o.appointed_at, b: (o.buffs || []).map(b => [b.label, b.display]) })),
});
const slimK = j => {
  const kv = j.kvk_matchup || {}, th = (j.throne || {}).kvk || {};
  return {
    court: (j.court || []).filter(c => c.nick_name).map(c => ({ n: c.nick_name, a: c.alliance_abbr, f: c.fid, r: c.role || c.office_name, i: c.office_icon, tg: c.tg_label, v: c.avatar_url, k: c.kid })),
    pyr: j.pyramid || null, act: j.active_players, total: j.player_count, absorbed: j.absorbed_kids || [],
    week: (j.week || []).slice(0, 30).map(w => ({ n: w.nick_name, a: w.alliance_abbr, l: w.label, ago: w.ago })),
    svs: kv.us ? { season: kv.season, start: kv.war_start, opp: (kv.opponent || {}).kid, cmp: (kv.compare || []).map(c => [c.label, c.us, c.them, c.kind]) } : null,
    won: th.won, lost: th.lost,
    hist: (th.cycles || []).map(c => ({ at: c.appointed_at, opp: c.opponent_kid, prep: c.prep, castle: c.castle, res: c.result, s: c.prep_score, os: c.prep_opp_score, n: c.nick_name, a: c.alliance_abbr, r: c.role, days: (c.days || []).map(d => [d.home_score, d.away_score, d.status]) })),
    totals: (j.ingame_totals || []).map(t => [t.label, t.total]),
  };
};
// 유저 찾기: [왕국, 영주 ID, 닉네임, 연맹 태그, 전투력, 사진, uid, 용광로]
// 이전 기록: [uid, 닉네임, 연맹, 전투력, 용광로, 사진, 다른 왕국, 본 때]
const slimT = j => {
  const row = r => [r.uid, r.nick_name, r.alliance_abbr, r.power, r.stove_lv, r.avatar_url, r.direction === 'out' ? r.kid_to : r.kid_from, r.seen_at];
  return { season: (j.season || {}).label, live: j.live, totals: j.totals || null, in: (j.in || []).slice(0, 100).map(row), out: (j.out || []).slice(0, 100).map(row) };
};
// 곰 사냥 시각: [연맹 ID, 함정 종류, 다음 사냥]
const slimB = j => ({ ts: j.ts, t: (j.t || []).filter(r => r[8] && j.a[r[2]]).map(r => [j.a[r[2]][0], r[3], r[8]]) });
const slimS = j => (j.results || []).filter(r => r.fid && r.kid).map(r => [r.kid, r.fid, r.nick_name, r.alliance_abbr, r.power, r.avatar_url, r.uid, r.stove_lv]);
async function site(kind, id) {
  const key = kind + id, now = Date.now(), hit = extra.get(key);
  if (hit && now - hit.at < 30 * 60e3) return hit.job;
  const url = kind === 'p' ? `https://whiteoutstats.com/api/players/${id}` : kind === 't' ? `https://whiteoutstats.com/api/kingdoms/${id}/transfers` : kind === 'b' ? `https://whiteoutstats.com/api/map/alliance-layer?kid=${id}` : kind === 's' ? `https://whiteoutstats.com/api/search?q=${encodeURIComponent(id)}&limit=100` : `https://whiteoutstats.com/api/kingdoms/${id}?players=1&alliances=1`;
  const job = fetch(url, { headers: { 'User-Agent': 'wos-server-compare/1.0', Accept: 'application/json' } })
    .then(r => r.ok ? r.json() : null).then(j => j ? { status: 200, text: JSON.stringify(kind === 'p' ? slimP(j) : kind === 's' ? slimS(j) : kind === 't' ? slimT(j) : kind === 'b' ? slimB(j) : slimK(j)) } : { status: 404, text: '{"error":"notfound"}' })
    .catch(() => ({ status: 502, text: '{"error":"api"}' }));
  if (extra.size > 500) extra.clear();
  extra.set(key, { at: now, job });
  const r = await job; if (r.status !== 200) extra.delete(key);
  return r;
}

// 연맹 모집 정보. 연맹원까지 1.5MB 라서 앞부분의 연맹 정보만 읽고 끊는다
async function ally(id) {
  const r = await fetch(`https://whiteoutstats.com/api/alliances/${id}`, { headers: { 'User-Agent': 'wos-server-compare/1.0', Accept: 'application/json' }, cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) return { status: r.status === 404 ? 404 : 502, text: '{"error":"api"}' };
  const body = r.body.getReader(), dec = new TextDecoder();
  let s = '', end = -1;
  while (end < 0 && s.length < 1e5) {
    const { done, value } = await body.read();
    if (done) break;
    s += dec.decode(value, { stream: true });
    end = s.search(/,\s*"members":\s*\[/);
  }
  body.cancel().catch(() => { });
  const a = JSON.parse(end < 0 ? s : s.slice(0, end) + '}').alliance || {};
  return { status: 200, text: JSON.stringify({ lang: a.language_label, join: a.public_label, lv: a.condition_level, pw: a.condition_power, n: a.count, max: a.member_max, leader: a.leader_name, about: a.manifesto }) };
}

const app = {
  async fetch(req, env) {
    // 게임 그림: 그 사이트가 다른 사이트에서 바로 띄우는 것을 막아서 여기서 받아 준다 (7일 보관)
    const pic = new URL(req.url).pathname.match(/^\/i\/([\w-]{1,80}\.png)$/);
    if (pic) {
      const r = await fetch(`https://whiteoutstats.com/assets/icons/${pic[1]}`, { headers: { 'User-Agent': 'wos-server-compare/1.0' }, cf: { cacheTtl: 604800, cacheEverything: true } });
      if (!r.ok || !(r.headers.get('Content-Type') || '').startsWith('image/')) return new Response('', { status: 404 });
      return new Response(r.body, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800', 'Access-Control-Allow-Origin': '*' } });
    }
    if (!SITES.includes(req.headers.get('Origin'))) return reply({ error: 'origin' }, 403);
    if (req.method !== 'GET') return reply({ error: 'method' }, 405);
    const path = new URL(req.url).pathname, x = path.match(/^\/x\/([pktb])\/(\d{1,12})$/), al = path.match(/^\/x\/a\/(\d{5,12})$/);
    if (x) { const r = await site(x[1], x[2]); return reply(r.text, r.status); }
    if (al) { const r = await ally(al[1]).catch(() => ({ status: 502, text: '{"error":"api"}' })); return reply(r.text, r.status); }
    const map = path.match(/^\/x\/m\/(\d{1,6})$/); // 왕국 전원: 공개 지도를 그대로 넘긴다 (30분 보관)
    if (map) {
      const now = Date.now(), ip = 'm' + (req.headers.get('CF-Connecting-IP') || ''), recent = (visitors.get(ip) || []).filter(t => now - t < 60e3);
      if (recent.length >= 20) return reply({ error: 'busy' }, 429);
      if (visitors.size > 2000) visitors.clear();
      visitors.set(ip, [...recent, now]);
      const r = await fetch(`https://whiteoutstats.com/api/map?kid=${map[1]}&layers=cities&limit=50000`, { headers: { 'User-Agent': 'wos-server-compare/1.0', Accept: 'application/json' }, cf: { cacheTtl: 1800, cacheEverything: true } }).catch(() => null);
      return r?.ok ? new Response(r.body, reply('')) : reply({ error: 'api' }, 502);
    }
    if (path === '/x/s') {
      const q = (new URL(req.url).searchParams.get('q') || '').trim().slice(0, 40);
      if (q.length < 2) return reply('[]');
      const now = Date.now(), ip = 's' + (req.headers.get('CF-Connecting-IP') || ''), recent = (visitors.get(ip) || []).filter(t => now - t < 60e3);
      if (recent.length >= 20) return reply({ error: 'busy' }, 429);
      if (visitors.size > 2000) visitors.clear();
      visitors.set(ip, [...recent, now]);
      const r = await site('s', q.toLowerCase()); return reply(r.text, r.status);
    }
    const id = path.match(/^\/(\d{4,12})$/)?.[1];
    if (!id) return reply({ error: 'id' }, 400);

    const now = Date.now();
    for (const [k, v] of saved) if (now - v.at > 5 * 60e3) saved.delete(k);
    if (saved.has(id)) { const r = await saved.get(id).job; return reply(r.text, r.status); }

    if (now < blockedUntil) return reply({ error: 'quota' }, 429);
    const ip = req.headers.get('CF-Connecting-IP') || '', recent = (visitors.get(ip) || []).filter(t => now - t < 60e3);
    if (recent.length >= 5) return reply({ error: 'busy' }, 429);
    if (visitors.size > 2000) visitors.clear();
    visitors.set(ip, [...recent, now]);

    const job = load(id, env.WOS_KEY).catch(() => ({ status: 502, text: '{"error":"api"}' }));
    if (saved.size < 200) saved.set(id, { at: now, job });
    const r = await job;
    if (r.status !== 200) saved.delete(id);
    return reply(r.text, r.status);
  },
};

// 허용한 주소에서 온 요청이면 응답에도 그 주소를 적어 준다
export default {
  async fetch(req, env, ctx) {
    const res = await app.fetch(req, env, ctx), origin = req.headers.get('Origin');
    if (!SITES.includes(origin) || res.headers.get('Access-Control-Allow-Origin') !== SITE) return res;
    const out = new Response(res.body, res);
    out.headers.set('Access-Control-Allow-Origin', origin);
    return out;
  },
};
