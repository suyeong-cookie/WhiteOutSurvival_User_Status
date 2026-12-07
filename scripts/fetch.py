"""servers.txt 의 서버 데이터를 받아 data/ 에 JSON 으로 저장한다. (표준 라이브러리만 사용)

환경변수
  WOS_KEY      whiteoutstats.com API 키 (필수)
  TOP_PLAYERS  서버마다 상세 조회할 상위 플레이어 수 (기본 10, 최대 50, 하루 1번)
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("WOS_DATA_DIR") or ROOT / "data")
SERVERS_FILE = Path(os.environ.get("WOS_SERVERS_FILE") or ROOT / "servers.txt")
API = os.environ.get("WOS_API") or "https://api.whiteoutstats.com/v1"
KEY = os.environ.get("WOS_KEY", "").strip()
TOP_PLAYERS = max(0, min(50, int(os.environ.get("TOP_PLAYERS") or 10)))

DAILY_RESERVE = 300        # 이만큼은 남겨 두고 멈춘다 (직접 조회용)
PLAYER_REFRESH_HOURS = 20  # 플레이어 상세는 하루 1번 정도만
ROWS = 50                  # 랭킹 보드마다 저장할 줄 수

BOARDS = ["personal_power", "hero_total", "chief_gear", "chief_charm",
          "troop_power", "pet_power", "kills", "alliance_power"]
BOARD_ALIASES = {"lord_equip": "chief_gear", "chief_gear_power": "chief_gear",
                 "lord_gem": "chief_charm", "chief_charm_power": "chief_charm"}
ROW_FIELDS = ["rank", "chief_id", "uid", "nick_name", "aid", "abbr", "name", "score"]
HISTORY_FIELDS = ["power", "hero_total", "troop_power", "chief_gear_power",
                  "chief_charm_power", "active_players", "player_count"]


class ApiError(Exception):
    def __init__(self, status, text):
        super().__init__(f"HTTP {status}: {text}")
        self.status = status


class OutOfQuota(Exception):
    pass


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
              "boards": dict(old.get("boards") or {})}

    boards = parse_boards(resp)
    missing = [b for b in BOARDS if b not in boards]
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


def fetch_players(kid, boards):
    path = DATA / "players" / f"{kid}.json"
    old = read_json(path, {})
    recent = time.time() - old.get("ts", 0) < PLAYER_REFRESH_HOURS * 3600
    # 영웅 정보가 빈 사람이 있으면 다음 회차에 다시 받는다 (하루 3번까지)
    missing = any(not p.get("heroes") for p in old.get("players", []))
    tries = old.get("tries", 1) if recent else 0
    ids = [str(r["chief_id"]) for r in boards.get("personal_power", []) if r.get("chief_id")][:TOP_PLAYERS]
    short = len(old.get("players", [])) < len(ids) * 0.8
    if not ids or (recent and (not (missing or short) or tries >= 3)):
        return
    resp = call(f"/players?ids={','.join(ids)}&include=base,heroes,chief_gear,troops&wait=60", cost=len(ids))
    players = resp.get("players")
    if isinstance(players, dict):
        players = list(players.values())
    if not players:
        print(f"  {kid} 플레이어 상세가 비어 있음")
        return
    order = {pid: i for i, pid in enumerate(ids)}
    players.sort(key=lambda p: order.get(str(p.get("chief_id")), 999))
    write_json(path, {"ts": old["ts"] if recent else int(time.time()), "tries": tries + 1, "fetched_at": now_iso(), "players": players})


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
        for kid, r in results.items():
            try:
                fetch_facilities(kid)
            except OutOfQuota:
                raise
            except Exception as e:
                print(f"::warning::{kid} 시설 실패: {e}")
        if TOP_PLAYERS:
            for kid, r in results.items():
                try:
                    fetch_players(kid, r["boards"])
                except OutOfQuota:
                    raise
                except Exception as e:
                    print(f"::warning::{kid} 플레이어 상세 실패: {e}")
    except OutOfQuota as e:
        print(f"::warning::호출 한도 때문에 이번 회차는 여기서 멈춤: {e}")
        ok = ok or -1  # 한도 부족은 오류로 보지 않는다

    index = []
    for s in servers:
        path = DATA / "states" / f"{s['kid']}.json"
        if path.exists():
            index.append({**s, "fetched_at": read_json(path, {}).get("fetched_at")})
    write_json(DATA / "index.json", {"updated_at": now_iso(), "servers": index})
    print(f"끝. 오늘 남은 호출 {quota['day']}회")
    if ok == 0:
        sys.exit("모든 서버 수집에 실패했습니다. 위 경고를 확인하세요.")


if __name__ == "__main__":
    main()
