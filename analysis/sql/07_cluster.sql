-- 행성 유저 수별 왕국 수. 무작위로 흩어졌을 때의 값은 build.py 의 scatter() 가 계산한다
SELECT CASE WHEN whales = 0 THEN '0' WHEN whales = 1 THEN '1' WHEN whales < 5 THEN '2-4'
            WHEN whales < 10 THEN '5-9' ELSE '10+' END AS whales,
       COUNT(*) AS actual
FROM server
WHERE power > 0
GROUP BY 1
ORDER BY MIN(server.whales);
