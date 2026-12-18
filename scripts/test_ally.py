"""python3 -m unittest discover scripts"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ally

FLAG = "/assets/icons/alliance_badge_005.png"


def game_map(*alliances):
    """alliances: (연맹 ID, 태그, 인원, 한 사람 전투력)"""
    cities = [{"fid": aid * 1000 + i, "kid": 5, "x": 1, "aid": aid, "power": p} for aid, _, n, p in alliances for i in range(n)]
    return {"cities": cities, "alliances": [{"aid": a, "abbr": t, "name": t + " team", "flag_url": FLAG} for a, t, _, _ in alliances]}


class AllyTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data, self.out = Path(tmp.name) / "data", Path(tmp.name) / "search"
        (self.data / "skins").mkdir(parents=True)

    def read(self, kid=5):
        return json.loads((self.data / "ally" / f"{kid}.json").read_text())

    def test_day_by_day(self):
        ally.record(self.data, "5", "2026-12-14", game_map((1, "AAA", 10, 5e8), (2, "BBB", 2, 9e9)))
        ally.record(self.data, "5", "2026-12-15", game_map((1, "AAA", 11, 5e8)))
        ally.record(self.data, "5", "2026-12-15", game_map((1, "AAA", 12, 5e8)))  # 같은 날은 덮어쓴다
        t = self.read()
        self.assertEqual(t["days"], ["2026-12-14", "2026-12-15"])
        self.assertEqual(t["a"], {"1": ["AAA", "AAA team", "005", [5000, 6000], [10, 12]]})  # 두 명뿐인 연맹은 뺀다

    def test_visitors_are_not_counted(self):
        j = game_map((1, "AAA", 5, 1e9))
        j["cities"] += [{"fid": 9, "kid": 6, "x": 1, "aid": 1, "power": 1e9}] * 3  # 다른 왕국에서 온 사람
        ally.record(self.data, "5", "2026-12-15", j)
        self.assertEqual(self.read()["a"]["1"][4], [5])

    def test_gone_and_old_days(self):
        for d in range(1, 29):
            ally.record(self.data, "5", f"2026-11-{d:02}", game_map((1, "AAA", 5, 1e9), *([(2, "BBB", 5, 1e9)] if d == 1 else [])))
        for d in range(1, 6):
            ally.record(self.data, "5", f"2026-12-{d:02}", game_map((1, "AAA", 5, 1e9)))
        t = self.read()
        self.assertEqual((len(t["days"]), t["days"][0]), (30, "2026-11-04"))
        self.assertEqual(list(t["a"]), ["1"])  # 30일 동안 안 보인 연맹은 지운다
        self.assertEqual(len(t["a"]["1"][3]), 30)

    def test_first_day_uses_last_map(self):
        (self.data / "skins" / "5.json").write_text(json.dumps({
            "fetched_at": "2026-12-14T01:00:00Z", "al": [[1, "AAA", "AAA team", FLAG]],
            "rows": [[i, 0, "n", 1e9, 80, 1, 1, 1, 0, 0] for i in range(4)]}))
        ally.start(self.data, "5")
        ally.record(self.data, "5", "2026-12-15", game_map((1, "AAA", 5, 1e9)))
        self.assertEqual(self.read()["a"]["1"][3:], [[4000, 5000], [4, 5]])

    def test_list_and_search(self):
        ally.record(self.data, "5", "2026-12-12", game_map((1, "AAA", 5, 1e9), (2, "BBB", 5, 2e9)))
        ally.record(self.data, "5", "2026-12-15", game_map((1, "AAA", 10, 1e9)))  # BBB 는 사라졌다
        (self.data / "k").mkdir()
        (self.data / "k" / "7.json").write_text(json.dumps({"al": [[70, "CCC", "C", 3e9], [71, "DDD", "D", 1e9]], "flags": {"70": [FLAG, 40, "x"]}}))
        ally.build(self.data, self.out, "2026-12-15", lambda s: {0})
        t = json.loads((self.data / "ally.json").read_text())
        self.assertEqual((t["count"], t["kingdoms"], t["days"][-1], len(t["days"])), (3, 2, "2026-12-15", 8))
        self.assertEqual(t["rows"], [[5, 1, "AAA", "AAA team", "005", 10, [5000, None, None, 10000]],
                                     [7, 70, "CCC", "C", "005", 40, [3000]], [7, 71, "DDD", "D", "", None, [1000]]])
        self.assertEqual(len(json.loads((self.out / "a" / "0.json").read_text())), 3)

    def test_merged_kingdom(self):
        ally.record(self.data, "5", "2026-12-13", game_map((1, "AAA", 5, 1e9)))
        j = game_map((1, "AAA", 8, 1e9))
        for c in j["cities"]:
            c["kid"] = 4
        ally.record(self.data, "4", "2026-12-15", j)
        ally.build(self.data, self.out, "2026-12-15", lambda s: {0})
        self.assertEqual([r[:2] for r in json.loads((self.data / "ally.json").read_text())["rows"]], [[4, 1]])


    def test_full_list_parts(self):
        ally.record(self.data, "5", "2026-12-15", game_map(*[(a, f"A{a}", 5, a * 1e9) for a in range(1, 6)]))
        old = ally.PART
        self.addCleanup(setattr, ally, "PART", old)
        ally.PART = 2
        ally.build(self.data, self.out, "2026-12-15", lambda s: {0})
        part = lambda i: json.loads((self.data / "ally" / "list" / f"{i}.json").read_text())
        self.assertEqual(json.loads((self.data / "ally.json").read_text())["parts"], 3)
        self.assertEqual([[r[1] for r in part(i)] for i in range(3)], [[5, 4], [3, 2], [1]])  # 전투력 순서대로 나눈다
        ally.PART = 5  # 나눈 파일 수가 줄면 남은 뒤쪽 파일을 지운다
        ally.build(self.data, self.out, "2026-12-15", lambda s: {0})
        self.assertEqual(sorted(f.name for f in (self.data / "ally" / "list").iterdir()), ["0.json"])
        self.assertEqual(self.read()["a"]["1"][0], "A1")  # 왕국 기록 파일은 그대로다


if __name__ == "__main__":
    unittest.main()
