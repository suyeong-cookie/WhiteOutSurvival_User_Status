-- 나이가 비슷한 왕국끼리 비교한, 행성 유저 수에 따른 인원
SELECT CASE WHEN age < 365 THEN 1 WHEN age < 540 THEN 2 WHEN age < 730 THEN 3
            WHEN age < 900 THEN 4 WHEN age < 1095 THEN 5 ELSE 6 END AS age_band,
       MIN(whales, 2)     AS whales,
       COUNT(*)           AS servers,
       median(people)     AS people_mid,
       median(power)      AS power_mid
FROM server
WHERE age >= 180
GROUP BY 1, 2
ORDER BY 1, 2;
