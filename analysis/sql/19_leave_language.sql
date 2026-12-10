-- 왕국이 열린 무렵 시작한 연맹원의 언어별 이탈 비율 (7일 넘게 미접속)
SELECT lang, COUNT(*) AS people, AVG(idle > 7) AS gone,
       AVG(CASE WHEN kid = 3730 THEN idle > 7 END) AS gone_3730, AVG(CASE WHEN kid = 3713 THEN idle > 7 END) AS gone_3713
FROM visit
WHERE tracked = 1 AND ABS(home - kid) <= 30
GROUP BY lang
HAVING COUNT(*) >= 70
ORDER BY gone DESC;
