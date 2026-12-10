-- 유저 묶음별 인원과 전투력
SELECT grp,
       COUNT(*)                                             AS people,
       1.0 * COUNT(*) / SUM(COUNT(*)) OVER ()               AS people_share,
       SUM(power) / SUM(SUM(power)) OVER ()                 AS power_share,
       median(power)                                        AS power_mid
FROM city
GROUP BY grp;
