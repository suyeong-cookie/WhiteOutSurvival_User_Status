"""servers.txt 의 서버 데이터를 받아 data/ 에 JSON 으로 저장한다. (표준 라이브러리만 사용)

환경변수
  WOS_KEY      whiteoutstats.com API 키 (필수)
  TOP_PLAYERS  서버마다 상세 조회할 상위 플레이어 수 (기본 10, 최대 50, 하루 1번)
"""
import gzip
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import ally
import emperor
from track import Tracker

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("WOS_DATA_DIR") or ROOT / "data")
SEARCH = Path(os.environ.get("WOS_SEARCH_DIR") or ROOT / "search")  # 배포할 때만 쓰고 저장하지 않는다
SERVERS_FILE = Path(os.environ.get("WOS_SERVERS_FILE") or ROOT / "servers.txt")
API = os.environ.get("WOS_API") or "https://api.whiteoutstats.com/v1"
KEY = os.environ.get("WOS_KEY", "").strip()
TOP_PLAYERS = max(0, min(50, int(os.environ.get("TOP_PLAYERS") or 10)))

DAILY_RESERVE = 50         # 이만큼은 남겨 두고 멈춘다
HOURLY_CALLS = 50          # 매시간 전체 왕국 목록(43회)과 추적 왕국을 갱신하는 데 드는 호출
PLAYER_REFRESH_HOURS = 20  # 플레이어 상세는 하루 1번 정도만
ROWS = 100                 # 랭킹 보드마다 저장할 줄 수

ALLIANCES = 40             # 연맹원 명단을 받을 상위 연맹 수 (하루 1번, 연맹 1개 = 호출 1회)
SKIN_RUN, SKIN_GAP = 500, 2  # 다른 왕국 도시 스킨: 1시간에 최대 500개 왕국, 2초 간격
FRONT = 24                 # 첫 화면 왕국 수. 전체 명단은 매일, 상위 50명 영웅은 3일마다 받는다
DAILY = 100                # 순위를 매일 새로 받을 상위 왕국 수
FRONT_TAGS, OTHER_TAGS = 20, 5  # 왕국마다 명단을 받을 연맹 수 (1개 = 호출 1회, 최대 100명)
ROSTERS = 300              # 연맹 명단 전체를 받을 상위 왕국 수
HEROES, OTHER_HEROES = 50, 10  # 영웅·장비를 받을 인원: 첫 화면 왕국, 나머지 왕국 (전체 순위 100명은 왕국과 관계없이 받는다)
DETAIL_DAYS = 75           # 새로 받지 않은 지 이만큼 지난 영웅·장비는 지운다
# Pages 한도는 1GB 이고 사이트에는 유저 찾기 색인(약 100MB)이 더 붙는다. 위 규칙대로면 데이터는 700MB 쯤에서 더 늘지 않는다.
# 예상보다 커져도 이미 받은 것은 계속 새로 고치고, 처음 받는 것만 건너뛴다
DETAIL_MB, MAX_MB = 720, 800  # 영웅·장비와 명단, 지도
RUN_CALLS = 900            # 한 번 실행에서 대량 수집에 쓸 최대 호출 수 (분당 60회라 약 15분)
COMFORT = 300              # 하루 호출이 이보다 적게 남으면 큰 작업은 건너뛴다

CORE_BOARDS = ["personal_power", "hero_total", "chief_gear", "chief_charm",
               "troop_power", "pet_power", "kills", "alliance_power"]
BOARDS = CORE_BOARDS + ["alliance_kills", "furnace", "rebel_conquest", "single_hero", "building_power",
                        "research_power", "island_prosperity", "migrant_score", "labyrinth",
                        "land_of_heroes", "cave_of_monsters", "charm_mine", "research_center",
                        "gear_forge", "gaia_heart", "master_power"]
BOARD_ALIASES = {"lord_equip": "chief_gear", "chief_gear_power": "chief_gear",
                 "lord_gem": "chief_charm", "chief_charm_power": "chief_charm",
                 "science_power": "research_power", "single_hero_power": "single_hero",
                 "state_transfer_score": "migrant_score"}
SUMMARY_FIELDS = ["kid", "age_days", "player_count", "active_players", "active_7d", "alliance_count",
                  "power", "avg_power", "power_rank", "activity_rank", "health", "power_gain_7d",
                  "tc_pushers_7d", "alliance_power", "alliance_kills", "gov_power", "kills",
                  "hero_power", "hero_total", "troop_power", "building_power", "research_power",
                  "chief_gear_power", "chief_charm_power", "pet_power", "island_prosperity",
                  "migrant_score", "labyrinth", "master_power"]
ROW_FIELDS = ["rank", "chief_id", "uid", "nick_name", "aid", "abbr", "name", "score"]
HISTORY_FIELDS = ["power", "hero_total", "troop_power", "chief_gear_power",
                  "chief_charm_power", "active_players", "player_count", "kills", "alliance_kills"]


class ApiError(Exception):
    def __init__(self, status, text):
        super().__init__(f"HTTP {status}: {text}")
        self.status = status


class OutOfQuota(Exception):
    pass


STARTED = time.time()
quota = {"minute": None, "minute_reset": 0, "day": None}


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def note_quota(headers):
    for name, header in (("minute", "X-RateLimit-Remaining-Minute"),
                         ("minute_reset", "X-RateLimit-Reset-Minute"),
                         ("day", "X-RateLimit-Remaining-Day")):
        try:
            quota[name] = int(headers[header])
        except (KeyError, TypeError, ValueError):
            pass


def call(path, cost=1):
    """API 호출. 분당 한도는 기다리고, 하루 한도가 부족하면 OutOfQuota."""
    for attempt in range(3):
        if quota["day"] is not None and cost and quota["day"] - cost < DAILY_RESERVE:
            raise OutOfQuota(f"오늘 남은 호출 {quota['day']}회")
        if quota["minute"] is not None and quota["minute"] < cost:
            pause = quota["minute_reset"] - time.time()
            time.sleep(min(61, pause + 1) if pause > 0 else 0)
            quota["minute"] = None
        req = urllib.request.Request(API + path, headers={
            "Authorization": "Bearer " + KEY,
            "Accept": "application/json",
            "User-Agent": "wos-server-compare/1.0",
        })
        try:
            with urllib.request.urlopen(req, timeout=75) as res:
                note_quota(res.headers)
                return json.load(res)
        except urllib.error.HTTPError as e:
            note_quota(e.headers)
            body = e.read(300).decode("utf-8", "replace")
            if e.code == 429:
                try:
                    wait = int(e.headers.get("Retry-After") or 60)
                except ValueError:
                    wait = 60
                if wait > 90:
                    raise OutOfQuota("429, 하루 한도 도달")
                quota["minute"] = None
            elif e.code >= 500:
                wait = 5
            else:
                raise ApiError(e.code, body)
            error = ApiError(e.code, body)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            wait, error = 5, e
        if attempt < 2:
            time.sleep(wait)
    raise error


# ── 응답 정리 ─────────────────────────────────────────────

def board_slug(*names):
    for n in names:
        if isinstance(n, str):
            n = BOARD_ALIASES.get(n, n)
            if n in BOARDS:
                return n
    return None


def find_rows(value):
    """보드 하나에서 순위 목록(딕셔너리 리스트)을 찾는다."""
    if isinstance(value, list):
        return value if all(isinstance(r, dict) for r in value) else None
    if isinstance(value, dict):
        for k in ("rows", "entries", "ranks", "players", "alliances", "items", "list", "data"):
            if isinstance(value.get(k), list):
                return find_rows(value[k])
        for v in value.values():
            if isinstance(v, list) and v and isinstance(v[0], dict) and "score" in v[0]:
                return v
    return None


def clean_rows(rows):
    out = []
    for i, r in enumerate(rows[:ROWS], 1):
        if r.get("score") is None:
            continue
        row = {k: r[k] for k in ROW_FIELDS if r.get(k) is not None}
        row.setdefault("rank", i)
        out.append(row)
    return out


def parse_boards(resp):
    inner = resp.get("state") if isinstance(resp.get("state"), dict) else {}
    boards = resp.get("boards") or inner.get("boards") or resp.get("ranks") or {}
    if isinstance(boards, dict):
        pairs = list(boards.items())
    elif isinstance(boards, list):
        pairs = [(None, b) for b in boards]
    else:
        pairs = []
    found = {}
    for key, b in pairs:
        meta = b if isinstance(b, dict) else {}
        slug = board_slug(key, meta.get("key"), meta.get("board"), meta.get("slug"), meta.get("type"))
        rows = find_rows(b)
        if slug and rows:
            found[slug] = clean_rows(rows)
    return found


# ── 수집 ────────────────────────────────────────────────

def fetch_state(kid, label):
    path = DATA / "states" / f"{kid}.json"
    old = read_json(path, {})
    resp = call(f"/states/{kid}?include=boards&limit={ROWS}")
    state = resp["state"] if isinstance(resp.get("state"), dict) else resp
    if not isinstance(state.get("power"), (int, float)):
        raise ValueError(f"예상과 다른 응답: 키 {sorted(resp)[:20]}")
    state = {k: v for k, v in state.items() if not isinstance(v, (list, dict))}
    result = {"kid": kid, "label": label, "fetched_at": now_iso(), "state": state,
              "boards": {k: v for k, v in (old.get("boards") or {}).items() if k in BOARDS}}

    boards = parse_boards(resp)
    missing = [b for b in CORE_BOARDS if b not in boards]
    try:
        for b in missing:  # 한 번에 안 온 보드만 따로 받는다
            try:
                rows = find_rows(call(f"/states/{kid}/ranks?board={b}&limit={ROWS}"))
            except ApiError as e:
                print(f"  {kid} 보드 {b} 건너뜀: {e}")
                continue
            if rows:
                boards[b] = clean_rows(rows)
    finally:
        result["boards"].update(boards)
        write_json(path, result)
        save_history(kid, state)
    return result


def save_history(kid, state):
    path = DATA / "history" / f"{kid}.json"
    today = now_iso()[:10]
    rows = [r for r in read_json(path, []) if r.get("d") != today]
    rows.append({"d": today, **{k: state[k] for k in HISTORY_FIELDS
                                if isinstance(state.get(k), (int, float))}})
    write_json(path, rows[-400:])


def fetch_facilities(kid):
    rows = call(f"/states/{kid}/facilities").get("facilities")
    if rows:
        write_json(DATA / "facilities" / f"{kid}.json", {"fetched_at": now_iso(), "facilities": rows})


def get_map(kid, path="?kid={}&layers=cities&limit=50000"):
    """사이트의 공개 지도 데이터 (공식 API 에는 도시 스킨과 연맹 영토가 없다)."""
    req = urllib.request.Request("https://whiteoutstats.com/api/map" + path.format(kid),
                                 headers={"User-Agent": "wos-server-compare/1.0", "Accept": "application/json",
                                          "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=60) as res:
        body = res.read()
        if res.headers.get("Content-Encoding") == "gzip":
            body = gzip.decompress(body)
    return json.loads(body)


def save_skins(kid, j, full):
    """full 이면 이름까지(rows), 아니면 영주 ID·위치·스킨만(c) 저장한다."""
    cities = [c for c in j.get("cities") or [] if c.get("fid") and c.get("x") is not None and str(c.get("kid")) == kid]
    path = DATA / "skins" / f"{kid}.json"
    if cities and not track_changes(kid, read_json(path, {}), cities):
        write_json(path, {**read_json(path, {}), "ts": int(time.time()), "short": 1})  # 다음에도 이만큼이면 그대로 받아들인다
        print(f"  {kid} 도시 목록이 {len(cities)}곳으로 크게 줄어 한 번 건너뜀")
        return len(cities)
    if cities:
        save_ally(kid, j)
    at = (j.get("stats") or {}).get("location_updated_at")
    out = {"v": 2, "ts": int(time.time()), "fetched_at": now_iso(),
           "at": datetime.fromtimestamp(at, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if at else now_iso()}
    if full:
        out["al"] = [[a.get("aid"), a.get("abbr"), a.get("name"), a.get("flag_url")] for a in j.get("alliances") or []]
        out["rows"] = [[c.get("fid"), c.get("uid"), c.get("nick_name"), c.get("power"), c.get("stove_lv"), c.get("aid"),
                        c["x"], c["y"], c.get("city_skin_id"), c.get("shield_endtime")] for c in cities]
    else:
        out["c"] = [[c["fid"], c["x"], c["y"], c.get("city_skin_id")] for c in cities]
    if cities:
        write_json(path, out)
    return len(cities)


tracker = None


def track_changes(kid, old, cities):
    """지난번 지도와 비교해 전투력 변화와 왕국 이동을 기록한다. 기록이 실패해도 지도는 저장한다."""
    global tracker
    try:
        tracker = tracker or Tracker(DATA, now_iso()[:10])
        return tracker.compare(kid, old, cities)
    except Exception as e:
        print(f"::warning::{kid} 변화 기록 실패: {type(e).__name__} {e}")
        return True


def save_ally(kid, j):
    """연맹의 그날 전투력과 인원. 기록이 실패해도 지도는 저장한다."""
    try:
        ally.start(DATA, kid)
        ally.record(DATA, kid, now_iso()[:10], j)
    except Exception as e:
        print(f"::warning::{kid} 연맹 기록 실패: {type(e).__name__} {e}")


def save_lost():
    if tracker:
        tracker.save()


def save_terr(kid):
    """연맹 본부·깃발·사냥 함정. 영토는 화면에서 이것으로 계산한다."""
    j = get_map(kid, "/alliance-layer?kid={}")
    write_json(DATA / "terr" / f"{kid}.json", {
        "ts": j.get("ts"),
        "a": [[a[0], a[1], a[4], a[5]] for a in j.get("a") or []],
        "h": [[r[0], r[1], r[2], r[4], r[5]] for r in j.get("h") or []],
        "b": [[r[0], r[1], r[2], r[3], r[4]] for r in j.get("b") or [] if r[3]],  # 끊긴 깃발은 뺀다
        "t": [[r[0], r[1], r[2], r[3], r[5], r[8]] for r in j.get("t") or []],
        "f": [[r[2], r[3], r[4]] for r in j.get("f") or [] if r[1] == 23 and r[4] >= 0],
    })


def fetch_skins(kid):
    """추적 왕국은 6시간에 1번. 거절당하면 재시도나 우회 없이 예전 것을 그대로 쓴다."""
    path = DATA / "skins" / f"{kid}.json"
    old = read_json(path, {})
    if old.get("v") == 2 and time.time() - old.get("ts", 0) < 6 * 3600 and (DATA / "terr" / f"{kid}.json").exists():
        return
    save_terr(kid)
    write_json(path, {**old, "v": 2, "ts": int(time.time())})  # 실패해도 6시간 뒤에 다시
    n = save_skins(kid, get_map(kid), True)
    if not n:
        raise ValueError("도시 목록이 비어 있음")
    print(f"  {kid} 도시 {n}곳")


def fetch_march(tracked):
    """전원 추적 왕국의 전투력 상위 100명이 장착한 행군 스킨 (지도 데이터에는 도시 스킨만 있다).
    공개 영주 페이지를 한 번에 5명만, 1초 간격으로 받고, 7일이 지나면 다시 받는다.
    사이트가 거절하면 재시도나 우회 없이 이번 회차를 멈춘다."""
    left = 5
    for kid in tracked:
        rows = read_json(DATA / "skins" / f"{kid}.json", {}).get("rows") or []
        top = [r[1] for r in sorted(rows, key=lambda r: -(r[3] or 0)) if r[1]][:100]
        path = DATA / "march" / f"{kid}.json"
        old = read_json(path, {})
        keep = {u: old[u] for u in map(str, top) if u in old}  # 100위 밖으로 밀려난 사람은 지운다
        due = [u for u in top if time.time() - (keep.get(str(u)) or [0, 0, 0])[2] > 7 * 86400]
        for uid in due[:left]:
            req = urllib.request.Request(f"https://whiteoutstats.com/api/players/{uid}",
                                         headers={"User-Agent": "wos-server-compare/1.0", "Accept": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=30) as res:
                    j = json.loads(res.read())
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    keep[str(uid)] = [0, "", int(time.time())]
                    continue
                print(f"::warning::행군 스킨 받기를 멈춤: HTTP {e.code}")
                left = 0
                break
            m = next((x for x in j.get("skins") or [] if x.get("skintype") == 2), None)
            keep[str(uid)] = [m.get("id") or 0, m.get("name") or "", int(time.time())] if m else [0, "", int(time.time())]
            left -= 1
            time.sleep(1)
        if keep != old:
            write_json(path, keep)
        if left <= 0:
            break


def data_mb():
    return sum(f.stat().st_size for f in DATA.rglob("*.json")) / 1e6


def fetch_all_skins(tracked):
    """다른 왕국의 도시 스킨. 첫 화면 왕국부터 전투력 순서로 돌아가며 모두 하루 1번.
    사이트가 거절하면 바로 멈추고 하루 쉰다."""
    path = DATA / "skins_ts.json"
    st = read_json(path, {"next": 0, "ts": {}})
    now = time.time()
    if now < st["next"]:
        return
    s = read_json(DATA / "summary.json", {"fields": ["kid", "power"], "rows": []})
    ki, pi = s["fields"].index("kid"), s["fields"].index("power")
    order = [str(r[ki]) for r in sorted(s["rows"], key=lambda r: -(r[pi] or 0))]
    order = [k for k in order if k not in tracked]
    front, ts = set(order[:FRONT]), st["ts"]
    named = set(order[:300])  # 이름까지 저장해 지도에 모두 보일 왕국 (용량 때문에 300개)
    def due_now(k):
        return now - ts.get(k, 0) > 22 * 3600 or k in named and not (DATA / "terr" / f"{k}.json").exists()

    todo = [k for k in order if k in front and due_now(k)]
    grow = data_mb() < MAX_MB
    # 안 받은 왕국을 전투력 순서로 먼저, 다음은 오래된 순서
    todo += sorted((k for k in order if k not in front and due_now(k) and (grow or k in ts)), key=lambda k: ts.get(k, 0))
    st["next"] = int(now) + 3300  # 1시간에 1번만
    got = people = fails = 0
    try:
        for kid in todo[:SKIN_RUN]:
            if time.time() - STARTED > 2400:
                break
            before, ts[kid] = ts.get(kid, 0), int(now)
            try:
                people += save_skins(kid, get_map(kid), kid in named)
                got += 1
                if kid in named:
                    time.sleep(SKIN_GAP)
                    save_terr(kid)
                fails = 0
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                code = getattr(e, "code", 500)
                if code >= 500:  # 사이트의 일시 오류. 이 왕국은 다음 시간에 다시 받고, 이어서 3번이면 이번에는 그만한다
                    ts[kid] = before
                    fails += 1
                    print(f"  {kid} 지도 건너뜀: {e}")
                    if fails >= 3:
                        raise
                    time.sleep(20)
                elif code not in (404, 409):  # 404, 409 는 지도가 없는 왕국. 나머지는 거절이라 하루 쉰다
                    st["next"] = int(now) + 86400
                    ts[kid] = before
                    raise
            time.sleep(SKIN_GAP)
    finally:
        write_json(path, st)
        print(f"  다른 왕국 도시 스킨 {got}개 왕국 {people}명, 누적 {len(ts)}개 왕국")


def fetch_players(kid, boards):
    path = DATA / "players" / f"{kid}.json"
    old = read_json(path, {})
    recent = is_recent(old) and old.get("v") == 2
    # 영웅 정보가 빈 사람이 있으면 다음 회차에 다시 받는다 (하루 3번까지)
    missing = any(not p.get("heroes") for p in old.get("players", []))
    tries = old.get("tries", 1) if recent else 0
    ids = [str(r["chief_id"]) for r in boards.get("personal_power", []) if r.get("chief_id")][:TOP_PLAYERS]
    short = len(old.get("players", [])) < len(ids) * 0.8
    if not ids or (quota["day"] or 0) < COMFORT or (recent and (not (missing or short) or tries >= 3)):
        return
    resp = call(f"/players?ids={','.join(ids)}&include=base,heroes,ranks,chief_gear,troops&wait=60", cost=len(ids))
    players = resp.get("players")
    if isinstance(players, dict):
        players = list(players.values())
    if not players:
        print(f"  {kid} 플레이어 상세가 비어 있음")
        return
    order = {pid: i for i, pid in enumerate(ids)}
    players.sort(key=lambda p: order.get(str(p.get("chief_id")), 999))
    write_json(path, {"ts": old["ts"] if recent else int(time.time()), "v": 2, "tries": tries + 1, "fetched_at": now_iso(), "players": players})


def fetch_svs(kid):
    """SvS 매치업·점수·개인 순위. Frosty 키일 때만 API가 준다."""
    if not quota.get("frosty"):
        return
    got = {}
    for name, path in (("match", "svs"), ("scores", "svs/scores"),
                       ("players", "svs/ranks?type=players&phase=overall&scope=pair&limit=100"),
                       ("alliances", "svs/ranks?type=alliances&phase=overall&scope=pair&limit=100")):
        try:
            got[name] = call(f"/states/{kid}/{path}")
        except ApiError as e:
            if e.status not in (403, 404):
                raise
    season = (got.get("match") or got.get("scores") or {}).get("season")
    if season:
        path = DATA / "svs" / f"{kid}.json"
        book = read_json(path, {})
        book.setdefault(str(season), {}).update(got)
        write_json(path, book)


def is_recent(old):
    return time.time() - old.get("ts", 0) < PLAYER_REFRESH_HOURS * 3600


def fc_level(furnace):
    return max(0, (furnace - 30) // 5) if isinstance(furnace, int) else 0


def fetch_roster(kid, boards):
    """상위 연맹의 명단을 받고, 어제 명단과 비교해 변화를 기록한다."""
    path = DATA / "roster" / f"{kid}.json"
    old = read_json(path, {})
    if is_recent(old) or (quota["day"] or 0) < COMFORT:
        return
    tags = list(dict.fromkeys(r["abbr"] for r in boards.get("alliance_power", []) if r.get("abbr")))[:ALLIANCES]
    if not tags:
        return

    def get(tag):
        return call(f"/alliances/{kid}/{urllib.parse.quote(tag, safe='')}?include=info,roster")

    got = {}
    for tag in tags:
        try:
            got[tag] = get(tag)
        except ApiError as e:
            print(f"  {kid} 연맹 {tag} 건너뜀: {e}")
    stale = [tag for tag, r in got.items() if not r.get("fresh")]
    if stale:  # 갱신이 끝난 뒤 다시 받는다 (10분 안의 재호출은 무료)
        time.sleep(45)
        for tag in stale:
            try:
                got[tag] = get(tag)
            except ApiError:
                pass

    alliances, members = {}, {}
    for r in got.values():
        al = r.get("alliance") or {}
        rows = r.get("members") or []
        if not al.get("aid") or not rows:
            continue
        alliances[al["aid"]] = {k: al.get(k) for k in
                                ("aid", "name", "abbr", "power", "count", "leader_name", "flag_url")}
        for m in rows:
            if m.get("uid"):
                members[m["uid"]] = {"u": m["uid"], "c": m.get("chief_id"), "n": m.get("nick_name"),
                                     "p": m.get("power"), "f": m.get("furnace_level"), "k": m.get("kills"),
                                     "r": m.get("alliance_rank_label"), "a": al["aid"], "v": m.get("avatar_url")}
    if not members:
        raise ValueError("연맹원 명단이 비어 있음")
    if old.get("members"):
        record_changes(kid, old, alliances, members)
    write_json(path, {"ts": int(time.time()), "fetched_at": now_iso(),
                      "alliances": list(alliances.values()), "members": list(members.values())})
    save_player_history(kid, members)


def record_changes(kid, old, alliances, members):
    before = {m["u"]: m for m in old["members"]}
    old_al = {a["aid"]: a for a in old["alliances"]}
    tag = lambda aid: (alliances.get(aid) or old_al.get(aid) or {}).get("abbr") or "?"
    today, events, gone = now_iso()[:10], [], []

    def add(kind, m, **extra):
        events.append({"d": today, "t": kind, "u": m["u"], "c": m["c"], "n": m["n"], "p": m["p"], **extra})

    for u, m in members.items():
        o = before.get(u)
        if not o:
            if m["a"] in old_al:  # 어제 못 본 연맹이면 전원이 새 얼굴이라 제외
                add("new", m, to=tag(m["a"]))
            continue
        if o["n"] != m["n"]:
            add("name", m, **{"from": o["n"]})
        if o["a"] != m["a"]:
            add("move", m, **{"from": tag(o["a"]), "to": tag(m["a"])})
        if fc_level(m["f"]) > fc_level(o["f"]):
            add("fc", m, **{"from": fc_level(o["f"]), "to": fc_level(m["f"])})
    for u, o in before.items():
        if u not in members and o["a"] in alliances and o.get("c"):
            gone.append(o)
    gone.sort(key=lambda m: -(m["p"] or 0))
    if gone[:50]:  # 다른 서버로 갔는지 확인
        ids = ",".join(str(m["c"]) for m in gone[:50])
        try:
            resp = call(f"/players?ids={ids}&include=base", cost=len(gone[:50]))
            where = {str(p.get("chief_id")): p.get("player") or p for p in resp.get("players") or []}
            for m in gone[:50]:
                p = where.get(str(m["c"]))
                if p and p.get("kid") and str(p["kid"]) != str(kid):
                    add("out", m, **{"from": tag(m["a"]), "to": str(p["kid"])})
                elif p:
                    add("left", m, **{"from": tag(m["a"])})
        except (ApiError, OutOfQuota) as e:
            print(f"  {kid} 이전 확인 건너뜀: {e}")
    path = DATA / "events" / f"{kid}.json"
    write_json(path, (events + read_json(path, []))[:1500])


def save_player_history(kid, members):
    """플레이어별 전투력과 처치 기록 (최근 60일)."""
    path = DATA / "phist" / f"{kid}.json"
    h = read_json(path, {"days": [], "p": {}})
    today = now_iso()[:10]
    if today not in h["days"]:
        h["days"].append(today)
    i, n = h["days"].index(today), len(h["days"])
    cut = max(0, n - 60)
    for key in ("p", "k"):  # p=전투력, k=처치
        book = h.setdefault(key, {})
        for u, m in members.items():
            row = book.setdefault(str(u), [])
            row.extend([None] * (n - len(row)))
            row[i] = m[key]
        h[key] = {u: r[cut:] for u, r in book.items() if any(v is not None for v in r[cut:])}
    h["days"] = h["days"][cut:]
    write_json(path, h)


def slim(w):
    """플레이어 상세에서 화면에 쓰는 것만 남긴다."""
    out = {k: w.get(k) for k in ("player", "ranks", "chief_gear", "troops")}
    out["heroes"] = []
    for h in w.get("heroes") or []:
        s = {k: h.get(k) for k in ("name", "level", "stars", "icon", "position", "exclusive_gear_level")}
        s["exclusive_gear"] = {"name": (h.get("exclusive_gear") or {}).get("name")}
        s["gear"] = [{k: g.get(k) for k in ("slot", "name", "enhancement_level", "refine_level", "quality", "red", "troop")}
                     for g in h.get("gear") or []]
        out["heroes"].append(s)
    return out


def fetch_details(pairs, ts):
    """[(왕국, 영주 ID)] 최대 50명의 영웅·장비·병력·위치를 저장하고, 받은 사람을 돌려준다."""
    resp = call(f"/players?ids={','.join(c for _, c in pairs)}"
                "&include=base,heroes,ranks,chief_gear,troops&wait=60", cost=len(pairs))
    got = {str(w.get("chief_id")): w for w in resp.get("players") or []}
    now = int(time.time())
    for kid, c in pairs:
        w = got.get(c)
        # 영웅이 아직 비었으면 다음 날 다시 받는다
        ts[c] = [now, 1 if w and w.get("heroes") else 0]
        if w:
            write_json(DATA / "d" / kid / f"{c}.json", {"fetched_at": now_iso(), **slim(w)})
    add_to_kingdoms(pairs, got)
    return got


def add_to_kingdoms(pairs, got):
    """받은 사람의 사진·용광로·연맹 깃발을 왕국 파일에도 넣어 목록에 보이게 한다."""
    for kid in {k for k, _ in pairs}:
        path = DATA / "k" / f"{kid}.json"
        k = read_json(path, None)
        if not k:
            continue
        rows = {str(m[0]): m for m in k["m"]}
        for c in (c for x, c in pairs if x == kid and c in got):
            p = got[c].get("player") or {}
            if str(p.get("kid")) != kid:
                continue
            a = p.get("alliance") or {}
            rows[c] = [p.get("chief_id"), p.get("uid"), p.get("nick_name"), p.get("power"), p.get("furnace_level"),
                       p.get("kills"), a.get("rank_label"), a.get("aid"), (p.get("avatar_url") or "").replace(AVATAR, "")]
            if a.get("aid"):
                k["flags"][str(a["aid"])] = [a.get("flag_url"), a.get("count"), a.get("leader_name")]
        k["m"] = list(rows.values())
        write_json(path, k)


def due(ts, c, hours):
    t, full = ts.get(c) or (0, 1)
    return time.time() - t > (hours if full else min(hours, 22)) * 3600


def fetch_members(kid, tags):
    """다른 왕국의 상위 연맹 명단 전체 (사진·용광로·처치 포함)."""
    path = DATA / "k" / f"{kid}.json"
    k = read_json(path, None)
    if not k:
        return
    new = {}
    for aid, abbr, *_ in k["al"][:tags]:
        try:
            resp = call(f"/alliances/{kid}/{urllib.parse.quote(str(abbr), safe='')}?include=info,roster")
        except ApiError:
            continue
        al = resp.get("alliance") or {}
        if not al.get("aid"):
            continue
        k["flags"][str(al["aid"])] = [al.get("flag_url"), al.get("count"), al.get("leader_name")]
        for m in resp.get("members") or []:
            new[str(m.get("chief_id"))] = [
                m.get("chief_id"), m.get("uid"), m.get("nick_name"), m.get("power"), m.get("furnace_level"),
                m.get("kills"), m.get("alliance_rank_label"), al["aid"], (m.get("avatar_url") or "").replace(AVATAR, "")]
    if not new:
        return
    k["m"] = list(new.values()) + [m for m in k["m"] if str(m[0]) not in new and str(m[0]) in k["p"]]
    k["full"] = int(time.time())
    write_json(path, k)


def bulk_reserve():
    """오늘 남은 시간 동안 매시간 갱신할 몫은 남겨 둔다."""
    return 100 + HOURLY_CALLS * (23 - datetime.now(timezone.utc).hour)


def fetch_bulk(tracked):
    """하루 한도를 중요한 순서로 쓴다.
    1) 전체 순위 100명 영웅  2) 상위 왕국 순위  3) 첫 화면 왕국 명단  4) 추적 왕국 전원
    5) 첫 화면 왕국 영웅  6) 나머지 왕국을 전투력 순서대로"""
    budget = min(RUN_CALLS, max(0, (quota["day"] or 0) - bulk_reserve()))
    print(f"  대량 수집에 {budget}회 사용")
    ts_path, kt_path = DATA / "detail_ts.json", DATA / "k50_ts.json"
    ts, kt = read_json(ts_path, {}), read_json(kt_path, {})
    s = read_json(DATA / "summary.json", {"fields": ["kid", "power"], "rows": []})
    ki, pi = s["fields"].index("kid"), s["fields"].index("power")
    order = [str(r[ki]) for r in sorted(s["rows"], key=lambda r: -(r[pi] or 0))]
    order = [k for k in order if k not in tracked]
    front = order[:FRONT]
    used = 0

    def room(cost, limit):
        return used + cost <= limit and time.time() - STARTED < 1800

    def details(pairs, limit):
        nonlocal used
        while pairs and room(len(pairs[:50]), limit):
            chunk, pairs = pairs[:50], pairs[50:]
            used += len(chunk)
            yield fetch_details(chunk, ts)

    def members(kid, tags, hours, limit, grow=True):
        nonlocal used
        k = read_json(DATA / "k" / f"{kid}.json", {})
        if not grow and not k.get("full"):
            return
        cost = len(k.get("al", [])[:tags])
        if cost and time.time() - k.get("full", 0) > hours * 3600 and room(cost, limit):
            used += cost
            try:
                fetch_members(kid, tags)
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                print(f"  왕국 {kid} 명단 건너뜀: {e}")

    def heroes(kid, n, hours, limit, grow=True):
        top = read_json(DATA / "k" / f"{kid}.json", {}).get("b", {}).get("personal_power", [])[:n]
        for _ in details([(kid, str(c)) for c, _ in top if due(ts, str(c), hours) and (grow or str(c) in ts)], limit):
            pass

    try:
        # 전체 순위 페이지의 100명은 오늘 몫이 모자라도 먼저 받는다
        best100 = [(str(p[0]), str(p[1])) for p in read_json(DATA / "top.json", {}).get("players", [])]
        todo = [(k, c) for k, c in best100 if k not in tracked and due(ts, c, 70)]
        if (quota["day"] or 0) >= COMFORT + len(todo):
            for _ in details(todo, max(budget, len(todo))):
                pass
        for kid in order[:DAILY]:
            if time.time() - kt.get(kid, 0) > 22 * 3600 and room(1, budget):
                used += 1
                try:
                    fetch_one_other(kid, False)
                    kt[kid] = int(time.time())
                except (ApiError, ValueError, urllib.error.URLError, TimeoutError, ConnectionError) as e:
                    print(f"  왕국 {kid} 건너뜀: {e}")
        for kid in front:
            members(kid, FRONT_TAGS, 22, budget)
        for kid in tracked:
            roster = read_json(DATA / "roster" / f"{kid}.json", {}).get("members") or []
            path = DATA / "cities" / f"{kid}.json"
            cities = {str(r["c"]): r for r in read_json(path, {}).get("rows", [])}
            best = sorted((m["p"] or 0 for m in roster), reverse=True)[:300]
            line = best[-1] if best else 0  # 상위 300명은 매일, 나머지는 3일마다
            todo = [m for m in roster if m.get("c") and due(ts, str(m["c"]), 22 if (m["p"] or 0) >= line else 70)]
            # 오래된 순, 처음이면 전투력 순
            todo.sort(key=lambda m: ((ts.get(str(m["c"])) or [0])[0], -(m["p"] or 0)))
            # 첫 화면 왕국이 밀리지 않게 한 번에 절반까지만
            for got in details([(kid, str(m["c"])) for m in todo], used + (budget - used) // 2):
                for c, w in got.items():
                    p = w.get("player") or {}
                    if str(p.get("kid")) != str(kid) or not p.get("x"):
                        cities.pop(c, None)
                    else:
                        cities[c] = {"c": p.get("chief_id"), "x": p["x"], "y": p["y"], "t": now_iso()}
                write_json(path, {"fetched_at": now_iso(), "rows": list(cities.values())})
        for kid in front:
            heroes(kid, HEROES, 70, budget)
        size = data_mb()
        grow = size < DETAIL_MB
        print(f"  데이터 {size:.0f}MB" if grow else f"::warning::데이터가 {size:.0f}MB 라 영웅·장비와 명단은 이미 받은 것만 새로 고침")
        # 아직 순위가 없는 왕국이 남았으면 반만 쓰고, 나머지는 그 왕국들에 쓴다
        share = used + int((budget - used) * (0.8 if len(kt) >= len(order) * 0.98 else 0.5))
        for i, kid in enumerate(order[FRONT:], FRONT):
            if not room(1, share):
                break
            if i < ROSTERS:
                members(kid, OTHER_TAGS, 24 * 14, share, grow)
            heroes(kid, OTHER_HEROES, 24 * 45, share, grow)
        print(f"  영웅·장비 누적 {len(ts)}명")
    finally:
        write_json(ts_path, ts)
        write_json(kt_path, kt)
    fetch_others(tracked, budget - used)


def prune_details():
    """더는 새로 받지 않는 유저의 영웅·장비를 지운다. 계속 받는 유저는 45일 안에 새로 받으므로 남는다."""
    old = time.time() - DETAIL_DAYS * 86400
    limit, n = datetime.fromtimestamp(old, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), 0
    for f in (DATA / "d").rglob("*.json"):
        with f.open("rb") as h:
            m = re.match(rb'\{"fetched_at":"([^"]+)"', h.read(60))
        if m and m[1].decode() < limit:
            f.unlink()
            n += 1
    if n:
        ts = read_json(DATA / "detail_ts.json", {})
        write_json(DATA / "detail_ts.json", {c: v for c, v in ts.items() if v[0] >= old})
        print(f"  오래된 영웅·장비 {n}명 지움")


def fetch_summary():
    """전체 서버 목록 (매시간)."""
    path = DATA / "summary.json"
    old = read_json(path, {})
    if time.time() - old.get("ts", 0) < 50 * 60 or (quota["day"] or 0) < DAILY_RESERVE + HOURLY_CALLS:
        return
    size, found, page = 96, {}, 1
    while page <= 400:
        try:
            resp = call(f"/states?page={page}&size={size}")
        except ApiError as e:
            if page == 1 and size == 96 and e.status in (400, 422):
                size = 24
                continue
            raise
        rows = resp.get("states") or find_rows(resp) or []
        fresh = [r for r in rows if r.get("kid") is not None and r["kid"] not in found]
        if not fresh:
            break
        for r in fresh:
            found[r["kid"]] = r
        page += 1
    if len(found) < len(old.get("rows", [])) / 2:
        raise ValueError(f"서버 목록이 너무 적음: {len(found)}")
    fields = [f for f in SUMMARY_FIELDS if any(r.get(f) is not None for r in found.values())]
    write_json(path, {"ts": int(time.time()), "fetched_at": now_iso(), "fields": fields,
                      "rows": [[r.get(f) for f in fields] for r in found.values()]})
    print(f"  전체 서버 {len(found)}개")


AVATAR = "https://gof-formal-avatar.akamaized.net/avatar/"
OTHER_BOARDS = CORE_BOARDS + ["furnace", "building_power", "research_power", "master_power",
                              "migrant_score", "labyrinth", "island_prosperity", "rebel_conquest"]


def fetch_one_other(kid, rosters):
    """다른 왕국: 랭킹 상위 50명 (호출 1회) + 상위 2개 연맹 명단과 사진 (호출 2회)."""
    old = read_json(DATA / "k" / f"{kid}.json", {})
    rosters = rosters and time.time() - old.get("full", 0) > 30 * 86400  # 전체 명단을 2주마다 받는 왕국은 그대로 둔다
    boards = parse_boards(call(f"/states/{kid}?include=boards&limit=50"))
    if not boards:
        raise ValueError("순위가 비어 있음")
    people, out = {}, {}
    for b in OTHER_BOARDS:
        if b == "alliance_power":
            continue
        for r in boards.get(b, []):
            if r.get("chief_id"):
                people[r["chief_id"]] = [r.get("nick_name"), r.get("uid"), r.get("aid")]
                out.setdefault(b, []).append([r["chief_id"], r["score"]])
    top = boards.get("alliance_power", [])
    flags, rows = {}, []
    ranked = {str(c) for c in people}
    flags = dict(old.get("flags", {}))
    if not rosters:
        rows = old.get("m", [])
    for r in top[:2] if rosters else []:
        try:
            resp = call(f"/alliances/{kid}/{urllib.parse.quote(str(r.get('abbr')), safe='')}?include=info,roster")
        except ApiError:
            continue
        al = resp.get("alliance") or {}
        if not al.get("aid"):
            continue
        flags[str(al["aid"])] = [al.get("flag_url"), al.get("count"), al.get("leader_name")]
        for m in resp.get("members") or []:
            rows.append([m.get("chief_id"), m.get("uid"), m.get("nick_name"), m.get("power"),
                         m.get("furnace_level"), m.get("kills"), m.get("alliance_rank_label"), al["aid"],
                         (m.get("avatar_url") or "").replace(AVATAR, "")])
    have = {str(m[0]) for m in rows}
    rows = rows + [m for m in old.get("m", []) if str(m[0]) in ranked and str(m[0]) not in have]
    write_json(DATA / "k" / f"{kid}.json", {
        "fetched_at": now_iso(), "b": out, "p": people, "m": rows, "flags": flags, "full": old.get("full", 0),
        "al": [[r.get("aid"), r.get("abbr"), r.get("name"), r["score"]] for r in top[:50]]})


def fetch_others(tracked, n):
    """전체 왕국을 전투력 순서로, 오래된 것부터 돌아가며 수집한다."""
    s = read_json(DATA / "summary.json", {})
    if not s:
        return
    ts_path = DATA / "k50_ts.json"
    ts = read_json(ts_path, {})
    ki, pi = s["fields"].index("kid"), s["fields"].index("power")
    rows = sorted(s["rows"], key=lambda r: -(r[pi] or 0))
    kids = [str(r[ki]) for r in rows if str(r[ki]) not in tracked]
    kids.sort(key=lambda k: ts.get(k, 0))  # 정렬이 안정적이라 안 받은 왕국은 전투력순
    fails = 0
    try:
        for kid in kids:
            cost = 3 if kid in ts else 1
            if n < cost:
                break
            n -= cost
            if time.time() - STARTED > 2100:
                break
            try:
                fetch_one_other(kid, cost == 3)
                fails = 0
            except (ApiError, ValueError) as e:
                print(f"  왕국 {kid} 건너뜀: {e}")
            except (urllib.error.URLError, TimeoutError, ConnectionError):
                fails += 1
                if fails >= 3:
                    raise
                continue
            ts[kid] = int(time.time())
    finally:
        write_json(ts_path, ts)
    print(f"  다른 왕국 누적 {len(ts)}개")


def build_top(tracked):
    """수집한 왕국 전체에서 상위 100명, 상위 100개 연맹을 뽑는다."""
    players, alliances = [], []
    for f in (DATA / "k").glob("*.json"):
        k, kid = read_json(f, {}), f.stem
        if kid in tracked:
            continue
        pic = {m[0]: m[8] for m in k["m"]}
        tags = {a[0]: a[1] for a in k["al"]}
        for c, score in k["b"].get("personal_power", []):
            n, _, aid = k["p"][str(c)]
            players.append([kid, c, n, tags.get(aid), score, pic.get(c) or ""])
        for aid, abbr, name, score in k["al"][:5]:
            alliances.append([kid, aid, abbr, name, score, (k["flags"].get(str(aid)) or [None])[0]])
    for kid in tracked:
        b = read_json(DATA / "states" / f"{kid}.json", {}).get("boards", {})
        ro = read_json(DATA / "roster" / f"{kid}.json", {})
        pic = {m["c"]: (m["v"] or "").replace(AVATAR, "") for m in ro.get("members", [])}
        flag = {a["aid"]: a["flag_url"] for a in ro.get("alliances", [])}
        al = b.get("alliance_power", [])
        tags = {a.get("aid"): a.get("abbr") for a in al}
        for r in b.get("personal_power", []):
            players.append([kid, r.get("chief_id"), r.get("nick_name"), tags.get(r.get("aid")),
                            r["score"], pic.get(r.get("chief_id")) or ""])
        for r in al[:5]:
            alliances.append([kid, r.get("aid"), r.get("abbr"), r.get("name"), r["score"], flag.get(r.get("aid"))])
    players.sort(key=lambda r: -r[4])
    alliances.sort(key=lambda r: -r[4])
    write_json(DATA / "top.json", {"fetched_at": now_iso(), "count": len(list((DATA / "k").glob("*.json"))),
                                   "players": players[:100], "alliances": alliances[:100]})


def name_words(name):
    """닉네임에서 글자와 숫자 덩어리만 뽑는다. app.js 의 nameWords 와 같아야 한다."""
    s = unicodedata.normalize("NFKC", name).lower()
    s = "".join(ch if unicodedata.category(ch)[0] in "LN" else " " for ch in s)
    return s.split() or ["".join(unicodedata.normalize("NFKC", name).lower().split())]


def name_shards(name):
    """앞 두 글자로 정한 색인 번호들. 단어 중간부터 찾아도 나오게 단어마다 하나씩 (4개까지)."""
    words, out = name_words(name), set()
    for i in range(min(4, len(words))):
        key = "".join(words[i:])[:2]
        if key:
            out.add((ord(key[0]) * 31 + (ord(key[1]) if len(key) > 1 else 0)) % 256)
    return out


def build_search(tracked):
    """유저 찾기 색인: n/ 은 닉네임, i/ 는 영주 ID."""
    people = {}
    files = [(read_json(f, {}), f.stem) for f in (DATA / "k").glob("*.json") if f.stem not in tracked]
    files.sort(key=lambda x: x[0].get("fetched_at") or "")  # 이전한 사람은 최근에 본 왕국이 남는다
    for k, kid in files:
        tags = {a[0]: a[1] for a in k["al"]}
        power = dict(map(tuple, k["b"].get("personal_power", [])))
        for c, p in k["p"].items():
            people[int(c)] = [int(kid), int(c), p[0], tags.get(p[2]), power.get(int(c)), ""]
        for m in k["m"]:
            if m[0]:
                people[m[0]] = [int(kid), m[0], m[2], tags.get(m[7]), power.get(m[0], m[3]), m[8] or ""]
    for kid in tracked:
        for rows in read_json(DATA / "states" / f"{kid}.json", {}).get("boards", {}).values():
            for r in rows:
                if r.get("chief_id"):
                    people[r["chief_id"]] = [int(kid), r["chief_id"], r.get("nick_name"), None, None, ""]
        ro = read_json(DATA / "roster" / f"{kid}.json", {})
        tags = {a["aid"]: a["abbr"] for a in ro.get("alliances", [])}
        for m in ro.get("members", []):
            if m.get("c"):
                people[m["c"]] = [int(kid), m["c"], m["n"], tags.get(m["a"]), m["p"], (m["v"] or "").replace(AVATAR, "")]
    names, ids = [[] for _ in range(256)], [{} for _ in range(256)]
    for c, row in people.items():
        ids[c % 256][c] = row[0]
        for i in name_shards(row[2] or ""):
            names[i].append(row)
    for i in range(256):
        write_json(SEARCH / "n" / f"{i}.json", names[i])
        write_json(SEARCH / "i" / f"{i}.json", ids[i])
    write_json(SEARCH / "info.json", {"count": len(people)})
    print(f"  유저 찾기 {len(people)}명")


def build_ally():
    """'연맹 현황' 화면의 목록과 연맹 찾기 색인."""
    print(f"  연맹 현황 {ally.build(DATA, SEARCH, now_iso()[:10], name_shards)}개")


def build_emperor():
    """'엠페러 예측' 화면: 경기 구역마다 우승 후보 연맹과 가장 센 영주."""
    print(f"  엠페러 예측 {emperor.build(DATA, now_iso()[:10])}개 구역")


def fetch_names():
    """게임 속 공식 이름(스킨, 관직, 장비, 영웅)을 언어마다. 사이트의 공개 번역 파일에서 하루 1번 받는다."""
    for code in ["ko", "es", "pt", "fr", "de", "ru", "tr", "zh_cn", "zh_tw", "ja", "it", "pl", "th", "id"]:
        path = DATA / "ko.json" if code == "ko" else DATA / "names" / f"{code}.json"
        if path.exists() and time.time() - path.stat().st_mtime < 20 * 3600:
            continue
        try:
            req = urllib.request.Request(f"https://whiteoutstats.com/static/i18n-names/{code}.js", headers={"User-Agent": "wos-server-compare/1.0"})
            with urllib.request.urlopen(req, timeout=30) as res:
                t = res.read().decode("utf-8")
            names = json.loads(re.search(r'pack\.names\["[^"]+"\] = (\{.*?\});\s*\n', t, re.S)[1])
        except Exception as e:
            print(f"  {code} 이름 받기 실패: {e}")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        write_json(path, names)
        print(f"  {code} 이름 {len(names)}개")


def fetch_icons():
    """영웅, 깃발, 장비 그림을 한 번만 받아 사이트에 같이 올린다."""
    urls = {f"/assets/icons/alliance_badge_{i:03d}.png" for i in range(1, 7)}

    urls |= {f"/assets/icons/skin_icon_{i}.png" for i in range(6000010, 6000019)}
    for f in (DATA / "skins").glob("*.json"):
        j = read_json(f, {})
        ids = {r[8] for r in j.get("rows", [])} | {r[3] for r in j.get("c", [])}
        urls |= {f"/assets/icons/skin_icon_{i}.png" for i in ids if i}

    def walk(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ("icon", "flag_url", "avatar_url", "v") and isinstance(v, str):
                    urls.add(v)
                else:
                    walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    for d in ("players", "roster", "facilities"):
        for f in (DATA / d).glob("*.json"):
            walk(read_json(f, {}))
    for f in (DATA / "d").rglob("*.json"):
        walk(read_json(f, {}))
    for f in (DATA / "k").glob("*.json"):
        k = read_json(f, {})
        urls.update(v[0] for v in k.get("flags", {}).values() if v[0])
        urls.update(m[8] for m in k.get("m", []) if m[8].startswith("/"))
    done = 0
    for u in sorted(urls):
        u = u.replace("https://whiteoutstats.com/", "/")
        m = re.fullmatch(r"/(?:assets/icons|static/troops)/([\w-]+\.png)", u)
        if not m or done >= 200:
            continue
        path = DATA / "img" / m[1]
        if path.exists():
            continue
        req = urllib.request.Request("https://whiteoutstats.com" + u, headers={"User-Agent": "wos-server-compare/1.0"})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                body = res.read(2_000_000)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                continue
            raise
        if body[:4] == b"\x89PNG":
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(body)
            done += 1
        time.sleep(0.3)
    print(f"  그림 {done}개 새로 저장")


def read_servers():
    servers = []
    for line in SERVERS_FILE.read_text(encoding="utf-8-sig").splitlines():
        m = re.match(r"\s*(\d+)\s*([^#]*)", line)
        if m and m[1] not in [s["kid"] for s in servers]:
            servers.append({"kid": m[1], "label": m[2].strip()})
    return servers


def main():
    if not KEY:
        sys.exit("WOS_KEY 가 없습니다. 저장소 Settings > Secrets and variables > Actions 에 추가하세요.")
    servers = read_servers()
    if not servers:
        sys.exit("servers.txt 에 서버 번호가 없습니다. 한 줄에 하나씩 적으세요.")

    usage = call("/usage", cost=0)
    quota["day"] = (usage.get("daily") or {}).get("remaining")
    quota["frosty"] = bool(usage.get("frosty"))
    begin = quota["day"]
    print(f"서버 {len(servers)}개, 오늘 남은 호출 {quota['day']}회")

    ok, results = 0, {}
    try:
        for s in servers:
            try:
                results[s["kid"]] = fetch_state(s["kid"], s["label"])
                ok += 1
                print(f"  {s['kid']} 완료")
            except OutOfQuota:
                raise
            except Exception as e:
                print(f"::warning::{s['kid']} 실패: {e}")
        jobs = []
        for kid, r in results.items():
            jobs += [(fetch_facilities, kid), (fetch_svs, kid), (fetch_players, kid, r["boards"])]
        for kid, r in results.items():
            jobs += [(fetch_skins, kid), (fetch_roster, kid, r["boards"])]
        tracked = [s["kid"] for s in servers]
        jobs += [(fetch_summary,), (fetch_bulk, tracked), (prune_details,), (fetch_all_skins, tracked), (fetch_march, tracked), (save_lost,), (fetch_names,), (fetch_icons,), (build_top, tracked), (build_search, tracked), (build_ally,), (build_emperor,)]
        stop = False
        for fn, *args in jobs:
            if stop and fn not in (prune_details, fetch_skins, fetch_all_skins, fetch_march, save_lost, fetch_names, fetch_icons, build_top, build_search, build_ally, build_emperor):  # 이들은 호출 한도를 쓰지 않는다
                continue
            try:
                fn(*args)
            except OutOfQuota as e:
                print(f"::warning::호출 한도 때문에 수집을 멈춤: {e}")
                stop = True
            except Exception as e:
                print(f"::warning::{fn.__name__} {args[0] if args else ''} 실패: {type(e).__name__} {e}")
    except OutOfQuota as e:
        print(f"::warning::호출 한도 때문에 이번 회차는 여기서 멈춤: {e}")
        ok = ok or -1  # 한도 부족은 오류로 보지 않는다

    index = []
    for s in servers:
        path = DATA / "states" / f"{s['kid']}.json"
        if path.exists():
            index.append({**s, "fetched_at": read_json(path, {}).get("fetched_at")})
    write_json(DATA / "index.json", {"updated_at": now_iso(), "calls_left": quota["day"], "servers": index})
    print(f"끝. 오늘 남은 호출 {quota['day']}회")
    # 충분히 일했고 한도도 남았으면 바로 이어서 한 번 더 돌린다 (헛도는 반복은 막는다)
    spent, left = (begin or 0) - (quota["day"] or 0), quota["day"] or 0
    if os.environ.get("GITHUB_OUTPUT") and spent >= 200 and left >= bulk_reserve() + 150:
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as f:
            f.write("more=1\n")
    if ok == 0:
        sys.exit("모든 서버 수집에 실패했습니다. 위 경고를 확인하세요.")


if __name__ == "__main__":
    main()
