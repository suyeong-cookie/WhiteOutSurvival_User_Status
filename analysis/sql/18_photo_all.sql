-- 전투력을 맞추지 않고 그대로 비교한 이탈 비율
SELECT plain, COUNT(*) AS people, AVG(gone) AS gone
FROM roster
GROUP BY plain;
