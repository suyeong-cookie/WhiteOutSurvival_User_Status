"""모든 왕국의 하루 변화를 data/track/<왕국>.json 에 쌓는다.

지도에서 받은 도시 목록을 지난번 목록과 비교하므로 API 호출을 쓰지 않는다.
  days       기록한 날짜 (최근 30일)
  p, n       상위 30명의 날짜별 전투력(천 단위)과 [이름, 연맹]
  new, gone  날짜별로 지도에 새로 나타난 인원, 지도에서 사라진 인원
  in, out    들어온 유저, 나간 유저 [날짜, 영주 ID, 이름, 전투력, 상대 왕국]
             상대 왕국이 null 이면 다른 왕국에서 찾지 못한 상위 유저다.
  past       보관이 끝난 달의 이동 인원 {"2026-12": [들어옴, 나감]}
이민은 한 달에 한 번이라 이름은 다음 이민이 시작될 무렵까지만 두고, 그 뒤에는 인원수만 남긴다.
"""
import json
import re
from datetime import date, timedelta

TOP = 30       # 전투력을 기록할 상위 인원
FOLLOW = 60    # 한 번 기록한 사람은 이 순위 안에 있는 동안 계속 기록한다
NAMED = 100    # 상대 왕국을 모르는 유저는 이 순위 안일 때만 이름을 남긴다
KEEP = 30      # 전투력 보관 일수
KEEP_MOVES = 35  # 들어오고 나간 유저의 이름 보관 일수
LOST_DAYS = 2  # 사라진 유저를 다른 왕국에서 찾아보는 일수
RANK_DAYS = 7  # 순위 자료가 이보다 오래된 왕국은 원래 왕국을 찾는 데 쓰지 않는다
SHORT = .7     # 인원이 이보다 줄면 목록이 잘린 것으로 보고 한 번 건너뛴다


class Tracker:
    def __init__(self, data, today):
        self.data, self.today = data, today
        self.where, self.twice = {}, set()  # 영주 ID → 왕국, 두 왕국 지도에 함께 있는 영주 ID
        for _, f in by_time(data / "skins", rb'"at":"([^"]+)"'):  # 같은 사람이 두 곳에 있으면 최근 지도가 남는다
            ids = people(self.load(f, {}))
            self.twice |= ids & self.where.keys()
            self.where.update(dict.fromkeys(ids, int(f.stem)))
        self.ranked, self.ranked_before = {}, {}  # 순위와 명단에서 본 왕국. 지도에 없던 유저의 원래 왕국을 찾을 때 쓴다
        for at, f in by_time(data / "k", rb'"fetched_at":"([^"]+)"'):
            if at.decode() < self.ago(RANK_DAYS):
                continue
            j, kid = self.load(f, {}), int(f.stem)
            for c in {int(c) for c in j["p"]} | {m[0] for m in j["m"] if m[0]}:
                if c in self.ranked:
                    self.ranked_before[c] = self.ranked[c]
                self.ranked[c] = kid
        since = self.ago(LOST_DAYS)
        self.lost = {c: (int(k), d) for d, by in self.load(data / "gone.json", {}).items() if d >= since
                     for k, ids in by.items() for c in ids}

    def ago(self, days):
        return (date.fromisoformat(self.today) - timedelta(days)).isoformat()

    @staticmethod
    def load(path, default):
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            return default

    @staticmethod
    def dump(path, value):
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    def read(self, kid):
        return self.load(self.data / "track" / f"{kid}.json",
                         {"days": [], "p": {}, "n": {}, "new": [], "gone": [], "in": [], "out": []})

    def write(self, kid, t):
        since = self.ago(KEEP_MOVES)
        for i, k in enumerate(("in", "out")):
            live = [e for e in t[k] if e[0] > since][-1500:]
            for e in t[k][:len(t[k]) - len(live)]:  # 날짜 순서로 쌓이므로 앞쪽이 지울 기록이다
                if e[4] is not None:
                    t.setdefault("past", {}).setdefault(e[0][:7], [0, 0])[i] += 1
            t[k] = live
        self.dump(self.data / "track" / f"{kid}.json", t)

    def save(self):
        """아직 어디로 갔는지 모르는 유저. 다음 실행에서 다른 왕국에 나타나면 이동으로 바꾼다."""
        out = {}
        for c, (kid, d) in self.lost.items():
            out.setdefault(d, {}).setdefault(str(kid), []).append(c)
        self.dump(self.data / "gone.json", out)

    def column(self, t, day):
        if day not in t["days"]:
            t["days"].append(day)
            for rows in (t["new"], t["gone"], *t["p"].values()):
                rows.append(None)
            cut = max(0, len(t["days"]) - KEEP)
            for k in ("days", "new", "gone"):
                t[k] = t[k][cut:]
            t["p"] = {c: r[cut:] for c, r in t["p"].items() if any(v is not None for v in r[cut:])}
            t["n"] = {c: v for c, v in t["n"].items() if c in t["p"]}
        return t["days"].index(day)

    def powers(self, t, day, rows):
        """rows: 전투력이 높은 순서의 (영주 ID, 이름, 전투력, 연맹)"""
        i = self.column(t, day)
        for rank, (c, name, power, abbr) in enumerate(rows[:FOLLOW]):
            c = str(c)
            if power and (rank < TOP or c in t["p"]):
                t["p"].setdefault(c, [None] * len(t["days"]))[i] = round(power / 1000)
                t["n"][c] = [name, abbr]

    def ranked_home(self, c, kid):
        src = self.ranked.get(c)
        return self.ranked_before.get(c) if src == kid else src

    def back(self, t, c, day):
        """사라졌다고 적은 유저를 찾았을 때 그 기록을 되돌린다."""
        t["out"] = [e for e in t["out"] if e[1] != c or e[4] is not None]
        if day in t["days"] and t["gone"][t["days"].index(day)]:
            t["gone"][t["days"].index(day)] -= 1

    def moved(self, t, kid, src, city, lost_day=None):
        c, since = city["fid"], self.ago(3)
        if any(e[1] == c and e[4] == src and e[0] >= since for e in t["in"]):
            return  # 지도가 늦게 바뀌어 다시 보인 것
        e = [self.today, c, city.get("nick_name"), city.get("power")]
        t["in"].append(e + [src])
        s = self.read(src)
        if lost_day:
            self.back(s, c, lost_day)
        s["out"].append(e + [kid])
        self.write(src, s)

    def compare(self, kid, old, cities):
        """새 도시 목록을 지난번 파일(old)과 비교해 기록한다. 목록이 잘린 것 같으면 False."""
        before, now = people(old), {c["fid"]: c for c in cities}
        if len(now) < SHORT * len(before) and not old.get("short"):
            return False
        kid, t = int(kid), self.read(kid)
        tags = {a[0]: a[1] for a in old.get("al") or []}
        was = sorted(((r[0], r[2], r[3], tags.get(r[5])) for r in old.get("rows") or []), key=lambda r: -(r[2] or 0))
        top = sorted(((c["fid"], c.get("nick_name"), c.get("power"), c.get("alliance_abbr")) for c in cities),
                     key=lambda r: -(r[2] or 0))
        if not t["days"] and was and old["fetched_at"][:10] < self.today:
            self.powers(t, old["fetched_at"][:10], was)  # 처음이면 지난번 전투력도 넣는다
        known = {int(c): (n[0], next((v * 1000 for v in reversed(t["p"][c]) if v is not None), None))
                 for c, n in t["n"].items()}
        known.update({r[0]: (r[1], r[2]) for r in was[:NAMED]})
        high = {r[0] for r in top[:NAMED]}
        i = self.column(t, self.today)
        self.powers(t, self.today, top)
        if before:
            new = gone = 0
            for c in now.keys() - before:
                src = self.where.get(c)
                if src is not None and src != kid:
                    self.moved(t, kid, src, now[c])
                elif c in self.lost:
                    src, day = self.lost.pop(c)
                    if src == kid:
                        self.back(t, c, day)
                    else:
                        self.moved(t, kid, src, now[c], day)
                elif (src := self.ranked_home(c, kid)) is not None:
                    self.moved(t, kid, src, now[c])
                else:
                    new += 1
                    if c in high:
                        t["in"].append([self.today, c, now[c].get("nick_name"), now[c].get("power"), None])
            for c in before - now.keys():
                if self.where.get(c) != kid or c in self.twice:
                    continue  # 다른 왕국에서 이미 찾은 유저
                gone += 1
                del self.where[c]
                self.lost[c] = (kid, self.today)
                if c in known:
                    t["out"].append([self.today, c, *known[c], None])
            t["new"][i] = (t["new"][i] or 0) + new
            t["gone"][i] = (t["gone"][i] or 0) + gone
        self.where.update(dict.fromkeys(now, kid))
        self.write(kid, t)
        return True


def by_time(folder, pattern):
    """왕국 파일을 자료 시각이 오래된 순서로. 시각은 파일 앞부분만 읽어 찾는다."""
    out = []
    for f in folder.glob("*.json"):
        with f.open("rb") as h:
            m = re.search(pattern, h.read(300))
        out.append((m[1] if m else b"", f))
    return sorted(out, key=lambda x: x[0])


def people(j):
    return {r[0] for r in j.get("rows") or j.get("c") or []}
