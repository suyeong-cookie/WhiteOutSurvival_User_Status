"""python3 -m unittest discover scripts"""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import emperor

M = emperor.METRICS
FLAG = "/assets/icons/alliance_badge_005.png"


class EmperorTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.data = Path(tmp.name)
        self.zones = [(1, 10, 20)]

    def put(self, path, value):
        p = self.data / path
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(value), encoding="utf-8")

    def kingdom(self, kid, people, alliances, skins=()):
        """people: (fid, 이름, 연맹 ID, 전투력, 항목 값). 항목 값은 다섯 항목에 같게 넣는다"""
        b = {m: sorted([[f, v] for f, _, _, _, v in people], key=lambda r: -r[1]) for m in M}
        b["personal_power"] = sorted([[f, p] for f, _, _, p, _ in people], key=lambda r: -r[1])
        self.put(f"k/{kid}.json", {
            "b": b,
            "p": {str(f): [n, f + 1, a] for f, n, a, _, _ in people},
            "m": [[f, f + 1, n, p, 70, 0, "R4", a, f"2026/01/01/{f}.png"] for f, n, a, p, _ in people],
            "al": [[a, t, t + " team", pw] for a, t, pw in alliances],
            "flags": {str(a): [FLAG, 90, "boss"] for a, _, _ in alliances},
        })
        self.put(f"skins/{kid}.json", {"v": 2, "c": [[f, 1, 1, s] for f, s in skins]})

    def build(self, tracked=(), **kw):
        out = emperor.build(self.data, "2026-12-21", zones=self.zones, tracked=set(tracked), **kw)
        return out, json.loads((self.data / "emperor.json").read_text(encoding="utf-8"))

    def test_strong_gear_beats_big_power(self):
        self.kingdom(10, [(1, "a1", 101, 500, 100), (2, "a2", 101, 400, 100), (3, "b1", 102, 300, 100)],
                     [(101, "AAA", 9000), (102, "BBB", 8000)])
        self.kingdom(11, [(4, "c1", 111, 99999, 10)], [(111, "CCC", 99999)])  # 전투력만 큰 사람
        _, j = self.build()
        z = j["zones"][0]
        self.assertEqual([r[2] for r in z["al"]], ["AAA", "BBB", "CCC"])
        self.assertEqual([r[6] for r in z["al"]], [100.0, 50.0, 5.0])
        a = z["al"][0]
        self.assertEqual(a[:6], [10, 101, "AAA", "AAA team", FLAG, 9000])
        self.assertEqual(a[7], [1, 1, 1, 1, 1])  # 항목마다 연맹 순위
        self.assertEqual(a[8], 2)  # 구역 상위에 든 연맹원 수
        self.assertEqual(a[10], ["a1", "a2"])
        self.assertEqual(z["k"], 2)
        self.assertEqual([j["metrics"], j["at"]], [M, "2026-12-21"])

    def test_only_zone_top_counts(self):
        self.kingdom(10, [(1, "a1", 101, 5, 100), (2, "a2", 101, 4, 90), (3, "b1", 102, 3, 80)],
                     [(101, "AAA", 9), (102, "BBB", 8)])
        with mock.patch.object(emperor, "TOP", 2):
            _, j = self.build()
        self.assertEqual([r[2] for r in j["zones"][0]["al"]], ["AAA"])  # 3등은 상위 2명에 못 들어 빠진다

    def test_players_planets_and_outside_kingdoms(self):
        self.kingdom(10, [(1, "a1", 101, 500, 100), (2, "a2", 101, 400, 50)], [(101, "AAA", 9)],
                     skins=[(1, 6000470), (2, 6000200)])
        self.kingdom(30, [(9, "far", 301, 9, 999)], [(301, "FAR", 9)])  # 구역 밖
        _, j = self.build()
        z = j["zones"][0]
        self.assertEqual(z["pl"][0], [10, 1, "a1", "AAA", "2026/01/01/1.png", 500, 100.0, [100] * 5, 3, 6000470])
        self.assertEqual(z["pl"][1][6], 50.0)
        self.assertEqual(z["pl"][1][8:], [0, 6000200])
        self.assertEqual(z["al"][0][9], 1)  # 행성 스킨 연맹원 수
        self.assertNotIn("FAR", json.dumps(z))

    def test_tracked_kingdom_uses_full_boards(self):
        self.kingdom(12, [(7, "old", 121, 1, 1)], [(121, "OLD", 1)])  # 오래된 파일은 안 쓴다
        rows = [{"chief_id": 5, "nick_name": "t1", "aid": 120, "score": 70}, {"chief_id": 6, "nick_name": "t2", "aid": 120, "score": 60}]
        self.put("states/12.json", {"boards": {**{m: rows for m in M}, "personal_power": [{**r, "score": 900} for r in rows]}})
        self.put("roster/12.json", {"members": [{"c": 5, "n": "t1", "p": 900, "a": 120, "v": "https://gof-formal-avatar.akamaized.net/avatar/2026/x.png"}],
                                    "alliances": [{"aid": 120, "abbr": "TRK", "name": "Tracked", "power": 5000, "flag_url": FLAG}]})
        self.put("skins/12.json", {"v": 2, "rows": [[5, 0, "t1", 900, 70, 120, 1, 1, 6000500, None]]})
        with mock.patch.object(emperor, "PER", 1):
            _, j = self.build(tracked={"12"})
        z = j["zones"][0]
        self.assertEqual([r[2] for r in z["al"]], ["TRK"])
        self.assertEqual(z["al"][0][8], 1)  # 왕국마다 PER 명까지만
        self.assertEqual(z["pl"][0][:6], [12, 5, "t1", "TRK", "2026/x.png", 900])
        self.assertEqual(z["pl"][0][8], 6)

    def test_last_emperor_rank_and_ages(self):
        self.kingdom(10, [(1, "a1", 101, 5, 100), (2, "Komah", 102, 4, 60)], [(101, "AAA", 9), (102, "ICY", 8)])
        self.put("summary.json", {"fields": ["kid", "age_days"], "rows": [[10, 390], [11, 381], [99, 5]]})
        _, j = self.build(last={1: (10, "ICY", "Komah")}, guess={1})
        z = j["zones"][0]
        self.assertEqual(z["last"], [10, "ICY", "Komah", 2, 2, 102, 2])
        self.assertEqual(z["age"], [381, 390])
        self.assertTrue(z["guess"])

    def test_zone_of(self):
        self.assertEqual(emperor.zone_of(3778)[0], 45)
        self.assertIsNone(emperor.zone_of(9))
        ns = [z[0] for z in emperor.ZONES]
        self.assertEqual(ns, list(range(1, len(ns) + 1)))
        self.assertTrue(all(a[2] < b[1] for a, b in zip(emperor.ZONES, emperor.ZONES[1:])))


if __name__ == "__main__":
    unittest.main()
