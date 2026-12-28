"""영웅 도감 데이터: 상위 플레이어의 경기장 영웅을 세어 사용률을 만든다.

쓰는 법: python scripts/heroes.py <data 폴더> <저장할 파일>
세대와 병종은 scripts/heroes.json 에 적는다. {"이름": [세대, 병종]} (세대 R 희귀, E 에픽 / 병종 1 방패병, 2 창병, 3 궁병)
"""
import json
import sys
from collections import Counter, defaultdict
from itertools import combinations
from pathlib import Path


def main():
    data, out = Path(sys.argv[1]), Path(sys.argv[2])
    info = json.loads(Path(__file__).with_name("heroes.json").read_text(encoding="utf-8"))
    names = list(info)
    idx = {n: i for i, n in enumerate(names)}
    icon, stars, exg, pairs, unknown = {}, defaultdict(list), defaultdict(list), Counter(), Counter()
    total, all_n, gens, latest = Counter(), 0, defaultdict(lambda: [0, Counter()]), ""
    for folder in (data / "d").iterdir():
        teams = []
        for f in folder.glob("*.json"):
            try:
                d = json.loads(f.read_text(encoding="utf-8"))
            except ValueError:
                continue
            heroes = {h["name"]: h for h in d.get("heroes") or [] if h.get("name")}
            unknown.update(n for n in heroes if n not in idx)
            team = sorted(idx[n] for n in heroes if n in idx)
            if not team:
                continue
            teams.append(team)
            latest = max(latest, d.get("fetched_at") or "")
            for i in team:
                h = heroes[names[i]]
                icon[i] = h.get("icon") or icon.get(i)
                if h.get("stars") is not None:
                    stars[i].append(h["stars"])
                if h.get("exclusive_gear_level"):
                    exg[i].append(h["exclusive_gear_level"])
            pairs.update(combinations(team, 2))
        if not teams:
            continue
        # 왕국 세대: 두 명 이상이 쓰는 가장 최신 세대 (다른 왕국에서 온 한 사람 때문에 틀리지 않게)
        seen = Counter(g for t in teams for g in {info[names[i]][0] for i in t} if isinstance(g, int))
        gen = max((g for g, c in seen.items() if c >= 2), default=0)
        count = Counter(i for t in teams for i in t)
        total.update(count)
        all_n += len(teams)
        gens[gen][0] += len(teams)
        gens[gen][1].update(count)
    mates = defaultdict(list)
    for (a, b), c in pairs.most_common():
        for x, y in ((a, b), (b, a)):
            if len(mates[x]) < 5:
                mates[x].append([y, c])
    avg = lambda v: round(sum(v) / len(v), 1) if v else None
    res = {
        "at": latest, "n": all_n,
        "h": [[n, *info[n], icon.get(i), total[i], avg(stars[i]), avg(exg[i])] for n, i in idx.items()],
        "g": {str(g): [n, dict(c)] for g, (n, c) in sorted(gens.items()) if g},
        "m": mates,
    }
    out.write_text(json.dumps(res, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("  영웅 도감", all_n, "명", out.stat().st_size, "바이트", "모르는 영웅:" if unknown else "", *unknown)


if __name__ == "__main__":
    main()
