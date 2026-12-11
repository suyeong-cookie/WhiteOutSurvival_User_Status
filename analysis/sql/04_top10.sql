-- 왕국 상위 10% 안의 묶음 비율과, 왕국마다 있는 무과금~소과금 추정 인원
WITH t AS (
  SELECT kid, grp FROM city WHERE pos <= n * 0.1
), k AS (
  SELECT kid, SUM(grp = 'light') AS light FROM t GROUP BY kid
)
SELECT COUNT(*) AS people,
       AVG(grp = 'whale') AS whale, AVG(grp = 'payer') AS payer, AVG(grp = 'light') AS light, AVG(grp = 'unknown') AS unknown,
       (SELECT median(light) FROM k) AS light_per_server
FROM t;
