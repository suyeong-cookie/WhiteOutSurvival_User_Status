-- 순위가 비슷한 유저끼리 비교한 묶음별 전용장비 평균 레벨
SELECT CASE WHEN c.pos <= 10 THEN 1 WHEN c.pos <= 30 THEN 2 ELSE 3 END AS band,
       c.grp, COUNT(*) AS people,
       AVG(d.exclusive) AS exclusive,
       1.0 * SUM(d.red) / SUM(d.gears) AS red_share
FROM city c
JOIN detail d ON d.kid = c.kid AND d.fid = c.fid
WHERE c.pos <= 50 AND d.gears > 0
GROUP BY 1, 2
ORDER BY 1, 4 DESC;
