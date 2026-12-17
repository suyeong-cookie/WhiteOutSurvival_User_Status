"""전체 왕국 지도(#/map)에 쓰는 왕국별 축소판을 만든다.

왕국 지도를 N×N 칸으로 나눠 칸마다 도시가 얼마나 있는지를 0~3 으로 적는다. 사이트를 올릴 때마다 새로 만든다.
  {"n": N, "k": [왕국 번호...], "d": "base64"}   칸 하나 = 2비트, 왕국 하나 = N*N/4 바이트, 순서는 k 와 같다

쓰는 법: python scripts/atlas.py <data 폴더> <만들 파일>
"""
import base64
import json
import sys
from pathlib import Path

N, SIZE = 24, 1200


def level(n):
    return 0 if n == 0 else 1 if n == 1 else 2 if n <= 4 else 3


def tile(spots):
    """[(x, y)...] → N*N/4 바이트. (x, y) 칸은 y*N+x 번째."""
    count = [0] * (N * N)
    for x, y in spots:
        if x and y and 0 <= x < SIZE and 0 <= y < SIZE:
            count[y * N // SIZE * N + x * N // SIZE] += 1
    out = bytearray(N * N // 4)
    for i, c in enumerate(count):
        out[i >> 2] |= level(c) << (i & 3) * 2
    return bytes(out)


def spots(j):
    return [(r[6], r[7]) for r in j.get("rows") or []] or [(r[1], r[2]) for r in j.get("c") or []]


def build(data):
    tiles = {}
    for f in (Path(data) / "skins").glob("*.json"):
        s = spots(json.loads(f.read_text(encoding="utf-8")))
        if f.stem.isdigit() and s:
            tiles[int(f.stem)] = tile(s)
    kids = sorted(tiles)
    return {"n": N, "k": kids, "d": base64.b64encode(b"".join(tiles[k] for k in kids)).decode()}


if __name__ == "__main__":
    out = build(sys.argv[1])
    Path(sys.argv[2]).write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"  전체 지도 축소판 {len(out['k'])} 왕국")
