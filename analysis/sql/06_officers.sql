-- 같은 왕국에서 순위가 가장 가까운 과금 유저 3명과 비교한 연맹 간부(맹주, R4) 비율
WITH u AS (
  SELECT c.kid, c.fid, c.grp, c.pos, m.role IN ('Leader', 'R4') AS v
  FROM city c
  JOIN member m ON m.kid = c.kid AND m.fid = c.fid
  WHERE c.pos <= 260
), near AS (
  SELECT w.kid, w.fid, w.v AS whale, p.v AS payer,
         ROW_NUMBER() OVER (PARTITION BY w.kid, w.fid ORDER BY ABS(p.pos - w.pos), p.pos) AS k
  FROM u w
  JOIN u p ON p.kid = w.kid AND p.grp = 'payer' AND ABS(p.pos - w.pos) <= MAX(5, w.pos * 0.3)
  WHERE w.grp = 'whale' AND w.pos <= 200
)
SELECT kid, fid, MAX(whale) AS whale, AVG(payer) AS payer
FROM near
WHERE k <= 3
GROUP BY kid, fid;
