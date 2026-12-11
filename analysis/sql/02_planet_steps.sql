-- 행성 스킨 단계별 인원, 그 단계 이상 인원, 전투력과 왕국 안 순위
SELECT p.tier,
       COUNT(*)                                          AS people,
       SUM(COUNT(*)) OVER (ORDER BY p.tier DESC)         AS at_least,
       COUNT(c.fid)                                      AS known,
       median(c.power)                                   AS power_mid,
       median(c.pos)                                     AS pos_mid
FROM planet p
LEFT JOIN city c ON c.kid = p.kid AND c.fid = p.fid
GROUP BY p.tier
ORDER BY p.tier;
