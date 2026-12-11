-- 기본 사진 유저와 직접 올린 사진 유저의 이탈 비교
-- 같은 왕국에서 전투력 차이가 10% 이내인 유저 가운데 가장 가까운 3명과 비교한다. 1 = 떠남, 0 = 남음
WITH near AS (
  SELECT a.kid, a.fid, a.gone AS plain, b.gone AS custom,
         ROW_NUMBER() OVER (PARTITION BY a.kid, a.fid ORDER BY ABS(b.power - a.power), b.fid) AS k
  FROM roster a
  JOIN roster b ON b.kid = a.kid AND b.power BETWEEN a.power * 0.9 AND a.power * 1.1 AND b.plain = 0
  WHERE a.plain = 1
)
SELECT kid, fid, MAX(plain) AS plain, AVG(custom) AS custom
FROM near
WHERE k <= 3
GROUP BY kid, fid;
