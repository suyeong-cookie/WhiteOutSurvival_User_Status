-- 분석에 쓴 데이터의 크기
SELECT (SELECT COUNT(*) FROM server)                     AS servers,
       (SELECT SUM(people) FROM server)                  AS people,
       (SELECT COUNT(DISTINCT kid) FROM city)            AS full_servers,
       (SELECT COUNT(*) FROM city)                       AS full_people,
       (SELECT MIN(s.age) FROM server s WHERE s.kid IN (SELECT kid FROM city)) AS full_min_age,
       (SELECT COUNT(*) FROM planet)                     AS whales,
       (SELECT COUNT(DISTINCT kid) FROM planet)          AS whale_servers;
