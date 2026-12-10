-- 다른 왕국에서 옮겨 온 유저와 처음부터 있던 유저의 이탈 비교 (출신은 영주 ID 로 추정)
-- 같은 왕국에서 전투력 차이가 10% 이내인 유저 가운데 가장 가까운 3명과 비교한다. 1 = 떠남, 0 = 남음
WITH near AS (
  SELECT a.kid, a.fid, a.gone AS moved, b.gone AS native,
         ROW_NUMBER() OVER (PARTITION BY a.kid, a.fid ORDER BY ABS(b.power - a.power), b.fid) AS k
  FROM roster a
  JOIN roster b ON b.kid = a.kid AND b.power BETWEEN a.power * 0.9 AND a.power * 1.1 AND ABS(b.home - b.kid) <= 100
  WHERE ABS(a.home - a.kid) > 100
)
SELECT kid, fid, MAX(moved) AS moved, AVG(native) AS native
FROM near
WHERE k <= 3
GROUP BY kid, fid;
