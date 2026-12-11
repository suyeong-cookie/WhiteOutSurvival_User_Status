-- 왕국 상위 10% 유저의 이동 추정 비율. 세는 방법 두 가지를 비교한다
SELECT grp, COUNT(*) AS people,
       AVG(home < kid - 100)          AS older_only,
       AVG(ABS(home - kid) > 100)     AS both_ways
FROM city
WHERE pos <= n * 0.1
GROUP BY grp;
