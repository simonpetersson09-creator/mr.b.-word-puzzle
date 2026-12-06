-- Read-only regression checks for the actual database calculation.
SELECT name, public.monthly_hcp_percentile(own, others) IS NOT DISTINCT FROM expected AS passed
FROM (VALUES
 ('lower HCP is better', -2::numeric, ARRAY[-3,-1,0]::numeric[], 67),
 ('equal HCP is not worse', -2::numeric, ARRAY[-2,-2,0]::numeric[], 33),
 ('solo is not 100 percent', -2::numeric, ARRAY[]::numeric[], NULL::integer),
 ('no completed word has no comparison', NULL::numeric, ARRAY[-2]::numeric[], NULL::integer),
 ('worse than every other player', 3::numeric, ARRAY[-3,0,2]::numeric[], 0),
 ('better than every other player', -3::numeric, ARRAY[-2,0,3]::numeric[], 100)
) AS cases(name,own,others,expected);