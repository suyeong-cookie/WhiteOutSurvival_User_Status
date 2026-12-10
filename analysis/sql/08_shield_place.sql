-- 왕국 11~100위 유저의 보호막 사용 비율과 지도 중앙까지의 거리
SELECT grp, COUNT(*) AS people, AVG(shield) AS shield, median(dist) AS dist
FROM city
WHERE pos BETWEEN 11 AND 100
GROUP BY grp;
