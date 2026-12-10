-- 왕국이 열린 무렵 시작한 연맹원 가운데 N일 뒤에도 접속한 유저의 비율
WITH days(day) AS (VALUES (7), (14), (30), (60), (90), (180), (360))
SELECT day, COUNT(*) AS people, AVG(idle < 7 OR lived >= day) AS stay, AVG(idle >= 7) AS gone,
       AVG(CASE WHEN kid = 3730 THEN idle < 7 OR lived >= day END) AS stay_3730,
       AVG(CASE WHEN kid = 3713 THEN idle < 7 OR lived >= day END) AS stay_3713
FROM visit
JOIN days
WHERE tracked = 1 AND ABS(home - kid) <= 30
GROUP BY day
ORDER BY day;
