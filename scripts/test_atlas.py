"""python3 -m unittest discover scripts"""
import base64
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import atlas


def cells(raw):
    return {i: raw[i >> 2] >> (i & 3) * 2 & 3 for i in range(atlas.N ** 2) if raw[i >> 2] >> (i & 3) * 2 & 3}


class AtlasTest(unittest.TestCase):
    def test_cells_and_levels(self):
        raw = atlas.tile([(1, 1)] + [(60, 1)] * 3 + [(1199, 1199)] * 9)
        self.assertEqual(len(raw), 144)
        self.assertEqual(cells(raw), {0: 1, 1: 2, 575: 3})

    def test_unknown_places_are_skipped(self):
        self.assertEqual(cells(atlas.tile([(None, None), (0, 0), (1200, 5), (5, -1)])), {})

    def test_build_reads_both_shapes(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp) / "skins"
            d.mkdir()
            (d / "30.json").write_text(json.dumps({"c": [[7, 100, 0, 1], [8, 100, 1, 1]]}))
            (d / "4.json").write_text(json.dumps({"rows": [[1, 2, "n", 3, 4, 5, 1, 60, 0, 0]]}))
            (d / "5.json").write_text(json.dumps({"rows": []}))
            out = atlas.build(tmp)
        raw = base64.b64decode(out["d"])
        self.assertEqual((out["n"], out["k"]), (24, [4, 30]))  # 도시가 없는 왕국은 뺀다
        self.assertEqual([cells(raw[:144]), cells(raw[144:])], [{24: 1}, {2: 1}])


if __name__ == "__main__":
    unittest.main()
