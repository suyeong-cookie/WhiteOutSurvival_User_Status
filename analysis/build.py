"""수집해 둔 데이터로 '데이터 분석' 탭의 숫자를 계산한다. (표준 라이브러리만 사용)

  1. data/ 의 JSON 을 SQLite 표로 옮긴다.
  2. analysis/sql/*.sql 을 차례로 실행한다. 파일 이름의 번호는 처음 세운 가설 번호다.
     8번(보호막과 위치)은 게임에 맞지 않아 뺐으므로, 09 부터는 화면의 가설 번호가 하나 작다.
  3. 신뢰구간과 무작위 배치 비교만 파이썬으로 계산해 analysis/report.json 에 저장한다.
  4. 같은 결과를 analysis/history/<날짜>.json 에도 쌓아 '지난 기록' 탭에서 본다.

매주 월요일 .github/workflows/analysis.yml 이 자동으로 실행한다.

쓰는 법:
  git fetch origin data && mkdir -p data && git archive origin/data | tar -x -C data
  python3 analysis/build.py
"""
import bisect
import json
import math
import os
import random
import re
import sqlite3
import statistics
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = Path(os.environ.get("WOS_DATA_DIR") or HERE.parent / "data")
TRACKED = {"3730", "3713"}  # 전원을 조회한 왕국. 상위 50명만 조회한 다른 왕국과 섞지 않는다

# 도시 스킨으로 나눈 유저 묶음. 결제 기록이 아니라 추정이다
WHALE = {6000220: 1, 6000460: 2, 6000470: 3, 6000480: 4, 6000490: 5, 6000500: 6}  # 화이트아웃 행성 I~VI
LIGHT = {6000200, 6000390, 6000120, 6000420}  # 버섯, 눈사람, 배, 화산
UNKNOWN = set(range(6000010, 6000019)) | {6000020, 6000030}  # 기본 도시, 어두운 성 2종

PAIRED = ("05_fights", "06_officers", "16_alliance_mid", "16_alliance_low", "17_officer_leave", "18_photo_pair", "20_moved_leave")


# 행군 스킨: 도시 스킨이 기본·눈사람·버섯이어도 행군 스킨이 이것들이 아니면 소·중과금으로 본다.
# 전원 추적 왕국의 상위 100명만 data/march/<왕국>.json 에 있다 ({uid: [스킨 번호, 이름, 받은 시각]})
# Wings of the Icy Wind(6030020)는 무료지만 전투력이 아주 높아야 받으므로 과금으로 센다 (2026-12-13 사용자 확인)
FREE_MARCH = re.compile(r"snow ?man|mushroom|default|basic", re.I)


def group(skin, march=None):
    g = "whale" if skin in WHALE else "light" if skin in LIGHT else "unknown" if skin in UNKNOWN else "payer"
    if g in ("light", "unknown") and march and march[0] and not FREE_MARCH.search(march[1] or ""):
        return "payer"
    return g


def load(path, default=None):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def stamp(text):
    return datetime.fromisoformat(text.replace("Z", "+00:00")).timestamp()


def plain(url):
    """직접 올린 사진이 아니라 게임이 주는 사진인가."""
    return int(not url or url.startswith("/assets/"))


class Median:
    """SQLite 에 없는 중앙값 함수."""
    def __init__(self):
        self.v = []

    def step(self, x):
        if x is not None:
            self.v.append(x)

    def finalize(self):
        return statistics.median(self.v) if self.v else None


def home_finder(boards):
    """영주 ID 로 계정이 처음 만들어진 왕국을 추정하는 함수를 만든다.

    영주 ID 는 계정을 만든 순서대로 커지고 왕국도 순서대로 열린다. 왕국마다 영주 ID 중앙값을 구해
    이웃 11개 왕국으로 고르게 한 뒤, 어떤 ID 가 어느 왕국의 중앙값과 가까운지 찾는다."""
    kids = sorted(boards, key=int)
    mid = [statistics.median(boards[k]) for k in kids]
    smooth = [statistics.median(mid[max(0, i - 5):i + 6]) for i in range(len(mid))]
    line, top = [], 0
    for v in smooth:
        top = max(top, v)
        line.append(top)
    nums = [int(k) for k in kids]
    return lambda c: nums[min(len(nums) - 1, bisect.bisect_left(line, int(c)))]


def fill(db):
    db.executescript("""
    CREATE TABLE server(kid INTEGER PRIMARY KEY, age INTEGER, power REAL, people INTEGER, whales INTEGER);
    -- 전원의 전투력을 아는 왕국의 유저. pos 는 왕국 안 전투력 순위, n 은 왕국 인원, home 은 계정을 처음 만든 왕국(추정)
    CREATE TABLE city(kid INTEGER, fid INTEGER, power REAL, skin INTEGER, grp TEXT, aid INTEGER,
                      dist REAL, shield INTEGER, pos INTEGER, n INTEGER, home INTEGER, PRIMARY KEY(kid, fid));
    CREATE TABLE planet(kid INTEGER, fid INTEGER, tier INTEGER);            -- 모든 왕국의 행성 스킨 유저
    CREATE TABLE top50(kid INTEGER, fid INTEGER, pos INTEGER, power REAL, home INTEGER);
    CREATE TABLE member(kid INTEGER, fid INTEGER, kills REAL, role TEXT, PRIMARY KEY(kid, fid));
    CREATE TABLE detail(kid INTEGER, fid INTEGER, lang TEXT, gears INTEGER, red INTEGER, exclusive REAL, PRIMARY KEY(kid, fid));
    CREATE TABLE alliance(kid INTEGER, pos INTEGER, power REAL, members INTEGER);
    -- 연맹 명단을 10개 넘게 받은 왕국의 연맹원. gone = 명단에는 있는데 지도에서 도시가 사라짐, apos = 연맹의 왕국 안 순위
    CREATE TABLE roster(kid INTEGER, fid INTEGER, power REAL, role TEXT, apos INTEGER, plain INTEGER, home INTEGER, gone INTEGER);
    -- 상세 정보를 받은 유저. idle = 마지막 접속 뒤 지난 날, lived = 왕국이 열린 날부터 마지막 접속까지(추적 왕국만),
    -- grew = 최근 며칠 사이 전투력이 달라졌는지(추적 왕국만)
    CREATE TABLE visit(kid INTEGER, fid INTEGER, tracked INTEGER, power REAL, furnace INTEGER, lang TEXT, home INTEGER,
                       idle REAL, lived REAL, onmap INTEGER, grew INTEGER, PRIMARY KEY(kid, fid));
    CREATE TABLE transfer(kid INTEGER, fid INTEGER, to_kid INTEGER, day TEXT);  -- 추적 왕국에서 다른 왕국으로 옮긴 유저
    """)
    s = load(DATA / "summary.json")
    info = {str(r[s["fields"].index("kid")]): dict(zip(s["fields"], r)) for r in s["rows"]}
    boards, seen, lists, where = {}, [], {}, defaultdict(set)  # where: 유저의 도시가 있는 왕국
    for f in (DATA / "k").glob("*.json"):
        k = load(f)
        seen.append(k["fetched_at"])
        flags = k.get("flags") or {}
        size = {a: (flags.get(str(a)) or [0, None])[1] if len(flags.get(str(a)) or []) > 1 else None for a in [r[0] for r in k["al"]]}
        rank = {r[0]: i for i, r in enumerate(sorted(k["al"], key=lambda r: -(r[3] or 0)), 1)}
        db.executemany("INSERT INTO alliance VALUES(?,?,?,?)", [(int(f.stem), rank[r[0]], r[3], size[r[0]]) for r in k["al"]])
        if k.get("full"):  # 명단을 거의 다 받은 연맹만 쓴다
            got = Counter(m[7] for m in k["m"])
            whole = {a for a, n in got.items() if size.get(a) and n >= size[a] * .9}
            if len(whole) >= 10:
                lists[int(f.stem)] = [(m[0], m[3], m[6], rank[m[7]], plain(m[8])) for m in k["m"] if m[0] and m[7] in whole]
        pp = k["b"].get("personal_power") or []
        if f.stem in info and len(pp) >= 30:
            boards[f.stem] = ([int(c) for c in k["p"]], pp[:50])
        db.executemany("INSERT OR REPLACE INTO member VALUES(?,?,?,?)",
                       [(int(f.stem), m[0], m[5], m[6]) for m in k.get("m") or [] if m[0] and m[6]])
    home = home_finder({k: v[0] for k, v in boards.items()})
    for k, (_, pp) in boards.items():
        db.executemany("INSERT INTO top50 VALUES(?,?,?,?,?)",
                       [(int(k), c, i, p, home(c)) for i, (c, p) in enumerate(pp, 1)])
    for f in (DATA / "skins").glob("*.json"):
        j, kid = load(f), int(f.stem)
        seen.append(j["at"])
        rows = [(r[0], r[8]) for r in j.get("rows") or []] or [(r[0], r[3]) for r in j.get("c") or []]
        for c, _ in rows:
            where[c].add(kid)
        planets = [(kid, c, WHALE[sk]) for c, sk in rows if sk in WHALE]
        db.executemany("INSERT INTO planet VALUES(?,?,?)", planets)
        i = info.get(f.stem, {})
        db.execute("INSERT INTO server VALUES(?,?,?,?,?)", (kid, i.get("age_days"), i.get("power"), len(rows), len(planets)))
        march = load(DATA / "march" / f"{kid}.json", {})
        full = sorted((r for r in j.get("rows") or [] if r[3]), key=lambda r: -r[3])
        at = stamp(j["at"])
        db.executemany("INSERT OR IGNORE INTO city VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                       [(kid, r[0], r[3], r[8], group(r[8], march.get(str(r[1]))), r[5], math.hypot(r[6] - 600, r[7] - 600),
                         int(bool(r[9]) and float(r[9]) > at), pos, len(full), home(r[0])) for pos, r in enumerate(full, 1)])
    mapped = {r[0] for r in db.execute("SELECT DISTINCT kid FROM city")}
    for kid, rows in lists.items():
        if kid in mapped:  # 다른 왕국 지도에 있는 유저는 떠난 것이 아니라 옮긴 것이라 뺀다
            db.executemany("INSERT INTO roster VALUES(?,?,?,?,?,?,?,?)",
                           [(kid, c, p, r, a, ph, home(c), int(c not in where)) for c, p, r, a, ph in rows if kid in where.get(c, {kid})])
    opened, grew = {}, {}
    for t in TRACKED:
        opened[t] = stamp(load(DATA / "states" / f"{t}.json")["state"]["opened_on"] + "T00:00:00Z")
        for u, v in load(DATA / "phist" / f"{t}.json")["p"].items():
            v = [x for x in v if x]
            if len(v) > 1:
                grew[int(u)] = int(v[0] != v[-1])
        db.executemany("INSERT INTO transfer VALUES(?,?,?,?)", [(int(t), e["c"], int(e["to"]), e["d"])
                                                               for e in load(DATA / "events" / f"{t}.json") if e["t"] == "out"])
    went = set(db.execute("SELECT kid, fid FROM transfer"))
    for f in (DATA / "d").glob("*/*.json"):
        d, t = load(f), f.parent.name
        p, last = d.get("player") or {}, (d.get("player") or {}).get("last_active_at")
        kid, c = int(t), p.get("chief_id")
        if last and kid in mapped and ((kid, c) in went or str(p.get("kid")) == t and kid in where.get(c, {kid})):
            db.execute("INSERT OR REPLACE INTO visit VALUES(?,?,?,?,?,?,?,?,?,?,?)", (
                kid, c, int(t in TRACKED), p.get("power"), p.get("furnace_level"), p.get("language"), home(c), (stamp(d["fetched_at"]) - last) / 86400,
                (last - opened[t]) / 86400 if t in opened else None, int(kid in where.get(c, ())), grew.get(p.get("uid")) if t in TRACKED else None))
        if t in TRACKED:
            continue
        heroes = d.get("heroes") or []
        gear = [g for h in heroes for g in h.get("gear") or []]
        db.execute("INSERT OR REPLACE INTO detail VALUES(?,?,?,?,?,?)", (
            p.get("kid"), p.get("chief_id"), p.get("language"), len(gear), sum(bool(g.get("red")) for g in gear),
            statistics.mean(h.get("exclusive_gear_level") or 0 for h in heroes) if heroes else None))
    db.executescript("CREATE INDEX c1 ON city(kid, grp, pos); CREATE INDEX r1 ON roster(kid, power); ANALYZE;")
    return max(seen)


def interval(pairs, stat, rounds=1000):
    """왕국 단위로 다시 뽑아 95% 신뢰구간을 구한다. 같은 왕국 유저끼리 닮은 점을 감안한 방법이다."""
    by = defaultdict(list)
    for kid, *v in pairs:
        by[kid].append(v)
    keys, rng, out = list(by), random.Random(1), []
    for _ in range(rounds):
        out.append(stat([v for k in rng.choices(keys, k=len(keys)) for v in by[k]]))
    out.sort()
    return out[int(rounds * .025)], out[int(rounds * .975)]


def scatter(db, rounds=300):
    """행성 유저를 왕국 전투력에 비례해 무작위로 놓으면 왕국마다 몇 명씩 있을지 계산한다."""
    rows = db.execute("SELECT power, whales FROM server WHERE power > 0").fetchall()
    total, rng, acc = sum(r[1] for r in rows), random.Random(1), Counter()
    for _ in range(rounds):
        hit = Counter(rng.choices(range(len(rows)), [r[0] for r in rows], k=total))
        acc.update("0" if not n else "1" if n == 1 else "2-4" if n < 5 else "5-9" if n < 10 else "10+"
                   for n in (hit[i] for i in range(len(rows))))
    return {k: round(v / rounds) for k, v in acc.items()}


def main():
    db = sqlite3.connect(":memory:")
    db.create_aggregate("median", 1, Median)
    at = fill(db)
    out = {}
    for f in sorted((HERE / "sql").glob("*.sql")):
        cur = db.execute(f.read_text(encoding="utf-8"))
        cols = [c[0] for c in cur.description]
        out[f.stem] = [{c: round(v, 4) if isinstance(v, float) else v for c, v in zip(cols, r)} for r in cur]
        print(f"{f.stem}: {len(out[f.stem])}행")
    for key in PAIRED:  # 짝지은 비교는 요약과 신뢰구간만 남긴다. 세 번째 칸이 대상, 네 번째 칸이 비교한 유저다
        a, b = list(out[key][0])[2:4]
        pairs = [(r["kid"], r[a], r[b]) for r in out[key]]
        ratio = key == "05_fights"
        mid = statistics.median if ratio else statistics.fmean
        stat = (lambda v: mid([x[0] for x in v]) / mid([x[1] for x in v])) if ratio else (lambda v: mid([x[0] for x in v]) - mid([x[1] for x in v]))
        lo, hi = interval(pairs, stat)
        out[key] = {"pairs": len(pairs), a: round(mid([p[1] for p in pairs]), 4), b: round(mid([p[2] for p in pairs]), 4),
                    "value": round(stat([p[1:] for p in pairs]), 4), "lo": round(lo, 4), "hi": round(hi, 4),
                    "win": sum(p[1] > p[2] for p in pairs), "lose": sum(p[1] < p[2] for p in pairs)}
    chance = scatter(db)
    for r in out["07_cluster"]:
        r["random"] = chance.get(r["whales"], 0)
    report = {"at": at, "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%d"), **out}
    (HERE / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf-8")
    keep(report)


def keep(report):
    """'지난 기록' 탭에서 보도록 이번 결과를 history/<데이터 기준일>.json 에 쌓는다. 같은 날짜는 덮어쓴다."""
    folder = HERE / "history"
    folder.mkdir(exist_ok=True)
    day = report["at"][:10]
    (folder / f"{day}.json").write_text(json.dumps(report, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    days = sorted({f.stem for f in folder.glob("????-??-??.json")}, reverse=True)
    (folder / "index.json").write_text(json.dumps(days), encoding="utf-8")


if __name__ == "__main__":
    main()
