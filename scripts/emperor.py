"""드래곤 엠페러 예측: 경기 구역마다 우승 후보 연맹과 가장 센 영주를 data/emperor.json 에 쓴다.

경기 구역은 게임의 '프로스트 드래곤 엠페러' 화면에 나오는 왕국 번호 범위다. 엠페러 때마다 바뀌므로 ZONES 를 게임 화면대로 고친다.

예측 점수
  구역 안 왕국들의 순위(왕국마다 상위 PER 명)를 모아 항목마다 구역 상위 TOP 명을 뽑는다.
  같은 연맹 사람의 값을 더하고, 가장 높은 연맹을 100 으로 둔 비율을 항목 다섯 개로 평균한다.
  영주 점수는 항목마다 구역 1등을 100 으로 둔 비율의 평균이다.
  전투력은 병사 수의 영향이 커서 넣지 않는다. 2026-12 45구역 실제 엠페러가 전투력으로는 구역 39위였지만
  영주 장비 8위, 펫 3위, 전문가 6위, 영주 보석 9위였다.

data/emperor.json
  zones  [{n, lo, hi, k(데이터가 있는 왕국 수), age([가장 어린, 가장 오래된 왕국의 개설 일수]), guess, last, al, pl}]
  al     [왕국, 연맹 ID, 태그, 이름, 깃발, 연맹 전투력, 예측 점수, [항목별 연맹 순위], 구역 상위에 든 연맹원 수, 그중 행성 스킨 수, [대표 연맹원 3명]]
  pl     [왕국, ID, 이름, 연맹 태그, 사진, 전투력, 점수, [항목별 값], 행성 단계(0~6), 도시 스킨]
  last   [왕국, 연맹 태그, 이름, 그 연맹의 예측 순위, 그 영주의 순위, 연맹 ID, 영주 ID] 게임에서 확인한 지금 엠페러
"""
import json
from pathlib import Path

AVATAR = "https://gof-formal-avatar.akamaized.net/avatar/"
METRICS = ["chief_gear", "pet_power", "master_power", "chief_charm", "hero_total"]  # 영주 장비, 펫, 전문가, 영주 보석, 영웅
WHALE = {6000220: 1, 6000460: 2, 6000470: 3, 6000480: 4, 6000490: 5, 6000500: 6}  # 화이트아웃 행성 I~VI
PER = 50      # 왕국마다 쓰는 순위 인원. 전원 추적 왕국(100명)도 다른 왕국과 같게 자른다
TOP = 100     # 항목마다 구역에서 보는 인원
ALLY = 10     # 구역마다 보여 줄 연맹 수
PEOPLE = 20   # 구역마다 보여 줄 영주 수

ZONES_AT = "2026-12"  # 아래 범위를 확인한 엠페러
# (경기 구역, 첫 왕국, 마지막 왕국). 사이에 빈 번호는 없어진 왕국이다
ZONES = [
    (1, 4, 7), (2, 14, 60), (3, 68, 170), (4, 179, 295), (5, 298, 399),
    (6, 404, 517), (7, 520, 614), (8, 617, 753), (9, 754, 892), (10, 904, 1045),
    (11, 1052, 1182), (12, 1190, 1351), (13, 1352, 1467), (14, 1468, 1551), (15, 1553, 1640),
    (16, 1641, 1723), (17, 1724, 1807), (18, 1809, 1895), (19, 1896, 1976), (20, 1977, 2051),
    (21, 2052, 2126), (22, 2127, 2201), (23, 2202, 2276), (24, 2277, 2351), (25, 2352, 2431),
    (26, 2432, 2501), (27, 2502, 2571), (28, 2572, 2641), (29, 2642, 2711), (30, 2712, 2783),
    (31, 2784, 2849), (32, 2850, 2915), (33, 2916, 2981), (34, 2982, 3047), (35, 3048, 3113),
    (36, 3114, 3180), (37, 3181, 3247), (38, 3248, 3315), (39, 3316, 3379), (40, 3380, 3443),
    (41, 3444, 3509), (42, 3510, 3578), (43, 3579, 3647), (44, 3648, 3716), (45, 3717, 3785),
    (46, 3786, 3855),
]
GUESS = {16}  # 게임 화면 사진에 범위가 안 보여 15구역과 17구역 사이 왕국으로 채운 구역
LAST = {45: (3778, "ICY", "Komah")}  # 게임에서 확인한 지금 엠페러 {구역: (왕국, 연맹 태그, 이름)}


def zone_of(kid, zones=ZONES):
    return next((z for z in zones if z[1] <= int(kid) <= z[2]), None)


def load(path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, ValueError):
        return default


def kingdom(data, kid, tracked):
    """한 왕국의 순위, 사람, 연맹, 도시 스킨. 전원 추적 왕국은 states·roster 를, 다른 왕국은 k 파일을 쓴다."""
    boards, people, allies = {}, {}, {}
    sk = load(data / "skins" / f"{kid}.json", {})
    skin = {r[0]: r[8] for r in sk.get("rows") or []} | {c[0]: c[3] for c in sk.get("c") or []}
    if kid in tracked:
        st = load(data / "states" / f"{kid}.json")
        if not st:
            return None
        ro = load(data / "roster" / f"{kid}.json", {})
        for m in ro.get("members", []):
            people[m["c"]] = [m.get("n"), m.get("a"), (m.get("v") or "").replace(AVATAR, ""), m.get("p")]
        for a in ro.get("alliances", []):
            allies[a["aid"]] = [a.get("abbr"), a.get("name"), a.get("power"), a.get("flag_url")]
        for name, rows in st.get("boards", {}).items():
            boards[name] = [(r["chief_id"], r["score"]) for r in rows[:PER] if r.get("chief_id")]
            for r in rows[:PER]:
                p = people.setdefault(r.get("chief_id"), [r.get("nick_name"), r.get("aid"), "", None])
                p[1] = p[1] or r.get("aid")
    else:
        k = load(data / "k" / f"{kid}.json")
        if not k:
            return None
        pic = {m[0]: (m[8], m[3]) for m in k.get("m", [])}
        for fid, (n, _, aid) in k.get("p", {}).items():
            people[int(fid)] = [n, aid, *pic.get(int(fid), ("", None))]
        for aid, abbr, name, power in k.get("al", []):
            allies[aid] = [abbr, name, power, (k.get("flags", {}).get(str(aid)) or [None])[0]]
        boards = {name: [(f, v) for f, v in rows[:PER]] for name, rows in k.get("b", {}).items()}
    for f, v in boards.get("personal_power", []):
        if f in people:
            people[f][3] = v
    return {"boards": boards, "people": people, "allies": allies, "skin": skin}


def zone(data, z, tracked, ages, last, guess):
    n, lo, hi = z
    K = {}
    for kid in range(lo, hi + 1):
        if (data / "k" / f"{kid}.json").exists() or str(kid) in tracked:
            w = kingdom(data, str(kid), tracked)
            if w:
                K[kid] = w
    best = {}                       # 항목마다 구역 1등 값
    value = {}                      # (왕국, ID) -> [항목별 값]
    sums = [dict() for _ in METRICS]  # 항목마다 {연맹: 값 합계}
    inside = {}                     # 연맹 -> 구역 상위에 든 사람들
    for i, m in enumerate(METRICS):
        rows = sorted(((v or 0, kid, f) for kid, w in K.items() for f, v in w["boards"].get(m, [])), reverse=True)[:TOP]
        best[m] = rows[0][0] if rows else 0
        for v, kid, f in rows:
            value.setdefault((kid, f), [0] * len(METRICS))[i] = v
            aid = K[kid]["people"].get(f, [None, None])[1]
            if aid:
                sums[i][aid] = sums[i].get(aid, 0) + v
                inside.setdefault(aid, set()).add((kid, f))
    score = lambda vals: round(sum(v / best[m] * 100 if best[m] else 0 for v, m in zip(vals, METRICS)) / len(METRICS), 1)
    people = []
    for (kid, f), vals in value.items():
        name, aid, pic, power = K[kid]["people"].get(f, [None, None, "", None])
        tag = K[kid]["allies"].get(aid, [None])[0]
        sk = K[kid]["skin"].get(f) or 0
        people.append([kid, f, name, tag, pic or "", power, score(vals), vals, WHALE.get(sk, 0), sk])
    people.sort(key=lambda r: (-r[6], -(r[5] or 0)))
    top = [max(s.values(), default=0) for s in sums]
    ranks = [{a: j + 1 for j, a in enumerate(sorted(s, key=lambda a: -s[a]))} for s in sums]
    allies = []
    for aid, who in inside.items():
        kid = next(iter(who))[0]
        abbr, name, power, flag = K[kid]["allies"].get(aid, [None, None, None, None])
        sc = round(sum(s.get(aid, 0) / t * 100 if t else 0 for s, t in zip(sums, top)) / len(METRICS), 1)
        mine = [p for p in people if (p[0], p[1]) in who]
        allies.append([kid, aid, abbr, name, flag, power, sc, [r.get(aid) for r in ranks], len(who), sum(1 for p in mine if p[8]), [p[2] for p in mine[:3]]])
    allies.sort(key=lambda r: (-r[6], -(r[5] or 0)))
    out = {"n": n, "lo": lo, "hi": hi, "k": len(K), "age": None, "guess": n in guess, "al": allies[:ALLY], "pl": people[:PEOPLE]}
    span = [a for k, a in ages.items() if lo <= k <= hi and a is not None]
    if span:
        out["age"] = [min(span), max(span)]
    if n in last:
        kid, tag, name = last[n]
        ar = next((i for i, a in enumerate(allies) if a[0] == kid and a[2] == tag), None)
        pr = next((i for i, p in enumerate(people) if p[0] == kid and p[2] == name), None)
        out["last"] = [kid, tag, name, None if ar is None else ar + 1, None if pr is None else pr + 1,
                       None if ar is None else allies[ar][1], None if pr is None else people[pr][1]]
    return out



def build(data, today, zones=ZONES, tracked=None, last=None, guess=None):
    """data/emperor.json 을 쓰고 구역 수를 돌려준다."""
    data = Path(data)
    if tracked is None:
        tracked = {s["kid"] for s in (load(data / "index.json", {}) or {}).get("servers", [])}
    s = load(data / "summary.json", {}) or {}
    f = s.get("fields", [])
    ages = {r[f.index("kid")]: r[f.index("age_days")] for r in s.get("rows", [])} if "age_days" in f else {}
    out = {"at": today, "zones_at": ZONES_AT, "metrics": METRICS,
           "zones": [zone(data, z, tracked, ages, LAST if last is None else last, GUESS if guess is None else guess) for z in zones]}
    (data / "emperor.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(out["zones"])
