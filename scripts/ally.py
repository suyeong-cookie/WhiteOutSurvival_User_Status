"""왕국마다 연맹의 날짜별 전투력과 인원을 data/ally/<왕국>.json 에 쌓는다.

매일 받는 지도의 도시 목록에서 연맹원 전투력을 더하므로 API 호출을 쓰지 않는다.
  days  기록한 날짜 (최근 30일)
  a     {연맹 ID: [태그, 이름, 깃발 번호, [날짜별 전투력(백만 단위)], [날짜별 인원]]}
'연맹 현황' 화면이 읽는 data/ally.json(상위 목록), 전체 목록 data/ally/list/<번호>.json, 태그·이름으로 찾는 색인 search/a/ 도 여기서 만든다.
  rows  [왕국, 연맹 ID, 태그, 이름, 깃발 번호, 인원, [전투력]]. 전투력의 마지막 칸이 days 의 마지막 날이다
"""
import json
import re
from datetime import date, timedelta

TOP = 30       # 왕국마다 새로 기록할 상위 연맹 수
FOLLOW = 60    # 한 번 기록한 연맹은 이 순위 안에 있는 동안 계속 기록한다
SMALL = 3      # 이보다 적은 연맹은 기록하지 않는다
KEEP = 30      # 보관 일수
SHOW = 8       # 목록에 보여 줄 일수 (오늘과 지난 7일)
LIST = 3000    # 처음 화면에 쓰는 상위 목록(ally.json)의 연맹 수
PART = 5000    # 전체 목록을 이 개수씩 전투력 순서로 나눠 data/ally/list/<번호>.json 에 둔다


def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def flag_no(url):
    m = re.search(r"alliance_badge_(\w+)\.png", url or "")
    return m[1] if m else ""


def millions(v):
    v /= 1e6
    return round(v) if v >= 100 else round(v, 1)


def put(t, day, members, names):
    """members: 유저마다 (연맹 ID, 전투력). names: {연맹 ID: (태그, 이름, 깃발 주소)}"""
    sums = {}
    for aid, power in members:
        if aid in names:
            s = sums.setdefault(aid, [0, 0])
            s[0] += power or 0
            s[1] += 1
    best = sorted((a for a in sums.items() if a[1][1] >= SMALL and a[1][0]), key=lambda a: -a[1][0])
    if not best:
        return False
    if day not in t["days"]:
        t["days"].append(day)
        for a in t["a"].values():
            a[3].append(None)
            a[4].append(None)
    i, cut = t["days"].index(day), max(0, len(t["days"]) - KEEP)
    for a in t["a"].values():  # 같은 날 다시 받으면 그날 값을 새로 쓴다
        a[3][i] = a[4][i] = None
    for rank, (aid, (power, count)) in enumerate(best[:FOLLOW]):
        old = t["a"].get(str(aid))
        if not old and rank >= TOP:
            continue
        tag, name, flag = names[aid]
        a = t["a"][str(aid)] = [tag, name, flag_no(flag)] + (old[3:] if old else [[None] * len(t["days"]), [None] * len(t["days"])])
        a[3][i], a[4][i] = millions(power), count
    t["days"] = t["days"][cut:]
    t["a"] = {k: a[:3] + [a[3][cut:], a[4][cut:]] for k, a in t["a"].items() if any(v is not None for v in a[3][cut:])}
    return True


def record(data, kid, day, j):
    """새로 받은 지도 하나를 그날 기록으로 넣는다."""
    path = data / "ally" / f"{kid}.json"
    t = load(path, {"days": [], "a": {}})
    here = [(c.get("aid"), c.get("power")) for c in j.get("cities") or [] if c.get("aid") and str(c.get("kid")) == str(kid)]
    if put(t, day, here, {a["aid"]: (a.get("abbr"), a.get("name"), a.get("flag_url")) for a in j.get("alliances") or [] if a.get("aid")}):
        dump(path, t)


def start(data, kid):
    """기록이 없는 왕국은 저장해 둔 지난번 지도로 첫날을 채운다. 이름까지 저장한 왕국만 할 수 있다."""
    path, old = data / "ally" / f"{kid}.json", load(data / "skins" / f"{kid}.json", {})
    if path.exists() or not old.get("rows"):
        return
    t = {"days": [], "a": {}}
    if put(t, old["fetched_at"][:10], [(r[5], r[3]) for r in old["rows"]], {a[0]: tuple(a[1:4]) for a in old.get("al") or []}):
        dump(path, t)


def build(data, search, today, shards):
    """모든 왕국의 연맹을 모아 전투력 순서 목록과 찾기 색인을 만든다. shards: 이름 → 색인 번호들"""
    for f in (data / "skins").glob("*.json"):
        start(data, f.stem)
    days = [(date.fromisoformat(today) - timedelta(SHOW - 1 - i)).isoformat() for i in range(SHOW)]
    rows, done = [], set()
    for f in (data / "ally").glob("*.json"):
        t = load(f, None)
        done.add(f.stem)
        at = {d: i for i, d in enumerate(t["days"])}
        if t["days"][-1] < days[0]:
            continue
        for aid, (tag, name, flag, power, count) in t["a"].items():
            if power[-1] is None:
                continue  # 마지막 지도에 없는 연맹
            line = [power[at[d]] if d in at else None for d in days]
            while line[0] is None:
                line.pop(0)
            rows.append([int(f.stem), int(aid), tag, name, flag, count[-1], line])
    # 왕국이 합쳐지면 같은 연맹이 두 왕국 파일에 있다. 더 최근 날짜에 본 쪽만 남긴다
    rows.sort(key=lambda r: next(i for i, v in enumerate(reversed(r[6])) if v is not None))
    rows = list({r[1]: r for r in reversed(rows)}.values())
    seen = {r[1] for r in rows}
    for f in (data / "k").glob("*.json"):  # 아직 지도를 받지 않은 왕국은 순위에 나온 전투력을 쓴다
        if f.stem not in done:
            k = load(f, {})
            for aid, tag, name, power in k["al"][:TOP]:
                if aid in seen or not power:
                    continue
                flag, count = (k["flags"].get(str(aid)) or [None, None])[:2]
                rows.append([int(f.stem), aid, tag, name, flag_no(flag), count, [millions(power)]])
    last = lambda r: next(v for v in reversed(r[6]) if v is not None)
    rows.sort(key=lambda r: (-last(r), r[0], r[1]))
    parts = -(-len(rows) // PART)
    for i in range(parts):
        dump(data / "ally" / "list" / f"{i}.json", rows[i * PART:(i + 1) * PART])
    for f in (data / "ally" / "list").glob("*.json"):  # 연맹이 줄어 남은 뒤쪽 파일
        if int(f.stem) >= parts:
            f.unlink()
    dump(data / "ally.json", {"days": days, "count": len(rows), "kingdoms": len({r[0] for r in rows}), "parts": parts, "rows": rows[:LIST]})
    found = {}
    for r in rows:
        for i in shards(f"{r[2]} {r[3]}"):
            found.setdefault(i, []).append(r)
    for i in range(256):
        dump(search / "a" / f"{i}.json", found.get(i, []))
    return len(rows)
