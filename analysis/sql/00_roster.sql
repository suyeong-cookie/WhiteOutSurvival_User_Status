-- 이탈 비교에 쓴 연맹 명단의 크기
SELECT COUNT(DISTINCT kid) AS servers, COUNT(*) AS people, AVG(gone) AS gone
FROM roster;
