// 프로필 새로고침 버튼이 부르는 작은 서버 (Cloudflare Workers).
// API 키는 여기 적지 않고, Cloudflare 설정의 비밀 값 WOS_KEY 에 넣는다.
const SITE = 'https://suyeong-cookie.github.io';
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

export default {
  async fetch(req, env) {
    if (req.headers.get('Origin') !== SITE) return reply({ error: 'origin' }, 403);
    if (req.method !== 'GET') return reply({ error: 'method' }, 405);
    const id = new URL(req.url).pathname.match(/^\/(\d{4,12})$/)?.[1];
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