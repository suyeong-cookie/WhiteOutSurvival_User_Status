-- 왕국 11~30위끼리 비교한 스킨별 전용장비 평균 레벨
SELECT CASE WHEN c.grp = 'whale' THEN 'planet'
            WHEN c.grp = 'payer' THEN 'other'
            WHEN c.skin = 6000200 THEN 'mushroom'
            WHEN c.skin = 6000390 THEN 'snowman'
            WHEN c.skin = 6000120 THEN 'ship'
            WHEN c.skin = 6000420 THEN 'volcano'
            WHEN c.skin IN (6000020, 6000030) THEN 'dark'
            ELSE 'default' END          AS skin,
       c.grp,
       COUNT(*)                         AS people,
       AVG(d.exclusive)                 AS exclusive,
       1.0 * SUM(d.red) / SUM(d.gears)  AS red_share
FROM city c
JOIN detail d ON d.kid = c.kid AND d.fid = c.fid
WHERE c.pos BETWEEN 11 AND 30 AND d.gears > 0
GROUP BY 1, 2
ORDER BY exclusive DESC;
