-- 지도에서 도시가 사라진 유저가 정말 접속하지 않는 유저인지 확인한다
SELECT tracked, onmap, COUNT(*) AS people, AVG(idle > 7) AS idle7, median(idle) AS idle_mid,
       AVG(CASE WHEN idle > 7 THEN grew = 0 END) AS idle_same_power, AVG(CASE WHEN idle <= 7 THEN grew END) AS active_grew
FROM visit
GROUP BY tracked, onmap
ORDER BY tracked DESC, onmap DESC;
