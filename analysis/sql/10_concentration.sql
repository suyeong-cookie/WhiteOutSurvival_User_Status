-- 상위 50명 전투력 중 상위 5명의 몫이 큰 왕국과 작은 왕국의 인원 비교 (나이가 비슷한 왕국끼리)
WITH k AS (
  SELECT t.kid, s.age, s.people, SUM(CASE WHEN pos <= 5 THEN t.power END) / SUM(t.power) AS top5,
         CASE WHEN s.age < 365 THEN 1 WHEN s.age < 540 THEN 2 WHEN s.age < 730 THEN 3
              WHEN s.age < 900 THEN 4 WHEN s.age < 1095 THEN 5 ELSE 6 END AS age_band
  FROM top50 t JOIN server s ON s.kid = t.kid
  WHERE s.age >= 180
  GROUP BY t.kid HAVING COUNT(*) = 50
), q AS (
  SELECT *, NTILE(4) OVER (PARTITION BY age_band ORDER BY top5) AS quart FROM k
)
SELECT age_band, quart, COUNT(*) AS servers, median(top5) AS top5, median(people) AS people_mid
FROM q
GROUP BY 1, 2
ORDER BY 1, 2;
