-- 왕국 상위 50위 유저의 언어별 묶음 비율 (200명 이상인 언어)
SELECT d.lang, COUNT(*) AS people,
       COUNT(DISTINCT CASE WHEN c.grp = 'whale' THEN c.kid END) AS whale_servers,
       AVG(c.grp = 'whale')   AS whale,
       AVG(c.grp = 'payer')   AS payer,
       AVG(c.grp = 'light')   AS light,
       AVG(c.grp = 'unknown') AS unknown
FROM city c
JOIN detail d ON d.kid = c.kid AND d.fid = c.fid
WHERE c.pos <= 50
GROUP BY d.lang
HAVING COUNT(*) >= 200
ORDER BY whale DESC;
