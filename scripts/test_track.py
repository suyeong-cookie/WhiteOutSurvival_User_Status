"""python3 -m unittest discover scripts"""
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from track import Tracker


def city(c, power=1_000_000, name=None):
    return {"fid": c, "nick_name": name or f"u{c}", "power": power, "alliance_abbr": "AAA"}


class TrackTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name)
        (self.data / "skins").mkdir()

    def skins(self, kid, cities, day, full=False):
        j = {"v": 2, "ts": 1, "fetched_at": day + "T01:00:00Z", "at": day + "T00:30:00Z"}
        if full:
            j["al"] = [[7, "AAA", "Alli", None]]
            j["rows"] = [[c["fid"], 0, c["nick_name"], c["power"], 80, 7, 1, 1, 0, 0] for c in cities]
        else:
            j["c"] = [[c["fid"], 1, 1, 0] for c in cities]
        (self.data / "skins" / f"{kid}.json").write_text(json.dumps(j))

    def run_day(self, day, *fetched):
        """한 번의 실행: 왕국들을 순서대로 받아 비교하고 저장한다."""
        tr, ok = Tracker(self.data, day), []
        for kid, cities in fetched:
            path = self.data / "skins" / f"{kid}.json"
            old = json.loads(path.read_text()) if path.exists() else {}
            ok.append(tr.compare(kid, old, cities))
            if ok[-1]:
                self.skins(kid, cities, day)
        tr.save()
        return ok

    def track(self, kid):
        return json.loads((self.data / "track" / f"{kid}.json").read_text())

    def test_first_time_only_records_power(self):
        self.run_day("2026-12-11", ("1", [city(1, 5_000_000), city(2)]))
        t = self.track(1)
        self.assertEqual(t["p"], {"1": [5000], "2": [1000]})
        self.assertEqual((t["in"], t["out"], t["new"], t["gone"]), ([], [], [None], [None]))

    def test_first_time_uses_old_power_when_named(self):
        self.skins(1, [city(1, 4_000_000)], "2026-12-10", full=True)
        self.run_day("2026-12-11", ("1", [city(1, 5_000_000)]))
        t = self.track(1)
        self.assertEqual((t["days"], t["p"]["1"]), (["2026-12-10", "2026-12-11"], [4000, 5000]))
        self.assertEqual(t["n"]["1"], ["u1", "AAA"])

    def test_move_found_before_source_is_refreshed(self):
        a, b = [city(c) for c in range(1, 11)], [city(c) for c in range(11, 21)]
        self.skins(1, a, "2026-12-10"), self.skins(2, b, "2026-12-10")
        self.run_day("2026-12-11", ("2", b + [city(1, 9_000_000, "big")]), ("1", a[1:]))
        self.assertEqual(self.track(2)["in"], [["2026-12-11", 1, "big", 9_000_000, 1]])
        self.assertEqual(self.track(1)["out"], [["2026-12-11", 1, "big", 9_000_000, 2]])
        self.assertEqual((self.track(1)["gone"], self.track(2)["new"]), ([0], [0]))

    def test_move_found_next_day_after_vanishing(self):
        a, b = [city(c) for c in range(1, 11)], [city(c) for c in range(11, 21)]
        self.run_day("2026-12-10", ("1", a), ("2", b))
        self.run_day("2026-12-11", ("2", b), ("1", a[1:]))
        self.assertEqual(self.track(1)["out"], [["2026-12-11", 1, "u1", 1_000_000, None]])
        self.assertEqual(self.track(1)["gone"], [None, 1])
        self.run_day("2026-12-12", ("2", b + [city(1)]), ("1", a[1:]))
        self.assertEqual(self.track(1)["out"], [["2026-12-12", 1, "u1", 1_000_000, 2]])
        self.assertEqual(self.track(1)["gone"], [None, 0, 0])
        self.assertEqual(self.track(2)["in"], [["2026-12-12", 1, "u1", 1_000_000, 1]])

    def test_return_to_same_kingdom_is_not_a_change(self):
        a = [city(c) for c in range(1, 11)]
        self.run_day("2026-12-10", ("1", a))
        self.run_day("2026-12-11", ("1", a[1:]))
        self.run_day("2026-12-12", ("1", a))
        t = self.track(1)
        self.assertEqual((t["in"], t["out"], t["new"], t["gone"]), ([], [], [None, 0, 0], [None, 0, 0]))

    def test_short_list_is_skipped_once(self):
        a = [city(c) for c in range(1, 11)]
        self.run_day("2026-12-10", ("1", a))
        self.assertEqual(self.run_day("2026-12-11", ("1", a[:3])), [False])
        self.assertEqual(self.track(1)["days"], ["2026-12-10"])
        path = self.data / "skins" / "1.json"
        path.write_text(json.dumps({**json.loads(path.read_text()), "short": 1}))
        self.assertEqual(self.run_day("2026-12-12", ("1", a[:3])), [True])
        self.assertEqual(self.track(1)["gone"], [None, 7])

    def test_low_power_stranger_is_only_counted(self):
        a = [city(c, 10_000_000 - c) for c in range(1, 151)]
        self.run_day("2026-12-10", ("1", a))
        self.run_day("2026-12-11", ("1", a[:149] + [city(900, 5), city(901, 99_000_000)]))
        t = self.track(1)
        self.assertEqual((t["new"], t["gone"]), ([None, 2], [None, 1]))
        self.assertEqual([e[1] for e in t["in"]], [901])
        self.assertEqual(t["out"], [])

    def test_stale_map_does_not_repeat_the_move(self):
        a, b = [city(c) for c in range(1, 11)], [city(c) for c in range(11, 21)]
        self.run_day("2026-12-10", ("1", a), ("2", b))
        self.run_day("2026-12-11", ("2", b + [city(1)]), ("1", a))  # 1번 왕국 지도는 아직 옛것
        self.run_day("2026-12-12", ("1", a[1:]), ("2", b + [city(1)]))
        self.assertEqual((len(self.track(1)["out"]), len(self.track(2)["in"])), (1, 1))
        self.assertEqual(self.track(1)["gone"], [None, 0, 0])

    def test_stranger_found_in_rankings(self):
        (self.data / "k").mkdir()
        for kid, at in ((5, "2026-12-09"), (1, "2026-12-11"), (6, "2026-11-01")):  # 1번 순위에는 이미 옮긴 뒤로 나온다
            ids = {5: [77], 1: [77], 6: [88]}[kid]
            (self.data / "k" / f"{kid}.json").write_text(json.dumps(
                {"fetched_at": at + "T00:00:00Z", "p": {str(c): [f"u{c}", 0, 7] for c in ids}, "m": []}, separators=(",", ":")))
        a = [city(c) for c in range(1, 11)]
        self.run_day("2026-12-10", ("1", a))
        self.run_day("2026-12-11", ("1", a + [city(77), city(88)]))  # 88 은 순위 자료가 오래돼 쓰지 않는다
        self.assertEqual(sorted((e[1], e[4]) for e in self.track(1)["in"]), [(77, 5), (88, None)])
        self.assertEqual(self.track(5)["out"], [["2026-12-11", 77, "u77", 1_000_000, 1]])

    def test_old_moves_become_monthly_counts(self):
        a, b = [city(c) for c in range(1, 11)], [city(c) for c in range(11, 21)]
        self.run_day("2026-12-09", ("1", a), ("2", b))
        self.run_day("2026-12-10", ("1", a[2:]), ("2", b + a[:2]))
        self.run_day("2027-01-13", ("1", a[2:]), ("2", b + a[:2]))
        self.assertEqual((len(self.track(2)["in"]), self.track(2).get("past")), (2, None))
        self.run_day("2027-01-14", ("1", a[2:]), ("2", b + a[:2]))
        self.run_day("2027-01-15", ("1", a[2:]), ("2", b + a[:2]))  # 두 번 세지 않는다
        self.assertEqual((self.track(2)["in"], self.track(2)["past"]), ([], {"2026-12": [2, 0]}))
        self.assertEqual((self.track(1)["out"], self.track(1)["past"]), ([], {"2026-12": [0, 2]}))

    def test_keeps_thirty_days(self):
        a = [city(c) for c in range(1, 10)]
        for d in range(1, 32):
            self.run_day(f"2026-12-{d:02}", ("1", a + ([city(99)] if d == 1 else [])))
        self.run_day("2027-01-01", ("1", a))
        t = self.track(1)
        self.assertEqual((len(t["days"]), t["days"][0], len(t["p"]["1"]), len(t["gone"])), (30, "2026-12-03", 30, 30))
        self.assertNotIn("99", t["p"])


if __name__ == "__main__":
    unittest.main()
