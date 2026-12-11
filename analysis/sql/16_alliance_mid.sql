-- 4~9위 연맹 유저와 1~3위 연맹 유저의 이탈 비교
-- 같은 왕국에서 전투력 차이가 10% 이내인 유저 가운데 가장 가까운 3명과 비교한다. 1 = 떠남, 0 = 남음
WITH near AS (
  SELECT a.kid, a.fid, a.gone AS mid, b.gone AS top,
         ROW_NUMBER() OVER (PARTITION BY a.kid, a.fid ORDER BY ABS(b.power - a.power), b.fid) AS k
  FROM roster a
  JOIN roster b ON b.kid = a.kid AND b.power BETWEEN a.power * 0.9 AND a.power * 1.1 AND b.apos <= 3
  WHERE a.apos BETWEEN 4 AND 9
)
SELECT kid, fid, MAX(mid) AS mid, AVG(top) AS top
FROM near
WHERE k <= 3
GROUP BY kid, fid;
