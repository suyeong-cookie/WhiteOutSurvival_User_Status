-- 왕국 나이별, 전투력 상위 50명 가운데 100개 왕국 넘게 떨어진 더 오래된 왕국 출신으로 추정되는 비율
WITH k AS (
  SELECT t.kid, s.age, AVG(t.home < t.kid - 100) AS moved
  FROM top50 t JOIN server s ON s.kid = t.kid
  GROUP BY t.kid
)
SELECT MIN(age / 90, 14) AS quarter, COUNT(*) AS servers, median(moved) AS moved, AVG(moved) AS moved_avg
FROM k
WHERE age IS NOT NULL
GROUP BY 1
ORDER BY 1;
