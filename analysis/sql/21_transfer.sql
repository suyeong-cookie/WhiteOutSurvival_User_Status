-- 최근 7일 안에 접속한 유저를 왕국 안 전투력 순서로 넷으로 나누고, 다른 왕국으로 옮긴 비율을 구한다
WITH u AS (
  SELECT v.kid, v.fid, v.power, t.to_kid, NTILE(4) OVER (PARTITION BY v.kid ORDER BY v.power DESC) AS quart
  FROM visit v
  LEFT JOIN transfer t ON t.kid = v.kid AND t.fid = v.fid
  WHERE v.tracked = 1 AND v.idle < 7
)
SELECT quart, COUNT(*) AS people, COUNT(to_kid) AS moved, AVG(to_kid IS NOT NULL) AS share,
       SUM(a.age < b.age) AS to_newer, SUM(CASE WHEN to_kid IS NOT NULL THEN u.power END) AS moved_power, SUM(u.power) AS power
FROM u
LEFT JOIN server a ON a.kid = u.to_kid
LEFT JOIN server b ON b.kid = u.kid
GROUP BY quart
ORDER BY quart;
