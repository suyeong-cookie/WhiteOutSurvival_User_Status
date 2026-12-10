-- 그 용광로 구간에 도달한 유저 가운데 구간을 넘기지 못하고 떠난(7일 넘게 미접속) 유저의 비율
WITH band(lo, hi) AS (VALUES (1, 10), (10, 15), (15, 20), (20, 25), (25, 30), (30, 40), (40, 50), (50, 60), (60, 81))
SELECT lo, hi, COUNT(*) AS reached, SUM(furnace < hi AND idle > 7) AS stopped, AVG(furnace < hi AND idle > 7) AS stop_rate,
       AVG(CASE WHEN kid = 3730 THEN furnace < hi AND idle > 7 END) AS rate_3730,
       AVG(CASE WHEN kid = 3713 THEN furnace < hi AND idle > 7 END) AS rate_3713
FROM visit
JOIN band ON furnace >= lo
WHERE tracked = 1 AND ABS(home - kid) <= 30
GROUP BY lo
ORDER BY lo;
