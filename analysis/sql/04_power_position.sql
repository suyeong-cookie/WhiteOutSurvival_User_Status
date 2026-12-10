-- 왕국 안 전투력 위치별 유저 묶음 비율
WITH t AS (
  SELECT grp, 100.0 * pos / n AS pct FROM city
), b AS (
  SELECT grp, CASE WHEN pct <= 1 THEN 1 WHEN pct <= 5 THEN 5 WHEN pct <= 10 THEN 10
                   WHEN pct <= 20 THEN 20 WHEN pct <= 30 THEN 30 WHEN pct <= 50 THEN 50 ELSE 100 END AS upto
  FROM t
)
SELECT upto, COUNT(*) AS people,
       AVG(grp = 'whale')   AS whale,
       AVG(grp = 'payer')   AS payer,
       AVG(grp = 'light')   AS light,
       AVG(grp = 'unknown') AS unknown
FROM b
GROUP BY upto
ORDER BY upto;
