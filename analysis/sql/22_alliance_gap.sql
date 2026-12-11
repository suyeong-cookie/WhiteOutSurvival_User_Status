-- 1위 연맹이 2위 연맹보다 많이 강한 왕국은 사람이 적은가. 두 연맹이 모두 90명 이상인 왕국만 다시 비교한다(full = 1)
WITH k AS (
  SELECT s.kid, s.people, a.power / b.power AS gap, COALESCE(a.members >= 90 AND b.members >= 90, 0) AS full,
         CASE WHEN s.age < 365 THEN 1 WHEN s.age < 540 THEN 2 WHEN s.age < 730 THEN 3
              WHEN s.age < 900 THEN 4 WHEN s.age < 1095 THEN 5 ELSE 6 END AS age_band
  FROM server s
  JOIN alliance a ON a.kid = s.kid AND a.pos = 1
  JOIN alliance b ON b.kid = s.kid AND b.pos = 2 AND b.power > 0
  WHERE s.age >= 180 AND s.people > 0
), q AS (
  SELECT *, 0 AS only_full, NTILE(3) OVER (PARTITION BY age_band ORDER BY gap) AS third FROM k
  UNION ALL
  SELECT *, 1, NTILE(3) OVER (PARTITION BY age_band ORDER BY gap) FROM k WHERE full = 1 AND age_band >= 4
)
SELECT only_full, age_band, third, COUNT(*) AS servers, median(gap) AS gap, median(people) AS people_mid
FROM q
GROUP BY 1, 2, 3
ORDER BY 1, 2, 3;
