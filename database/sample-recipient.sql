-- Test data. Change the name and token (32+ letters or digits), run in the SQL editor,
-- then open https://your-site/#t=YOUR_TOKEN. Delete the record afterwards.
with m as (insert into mentees (full_name, is_published) values ('Test Recipient', true) returning id)
insert into access_tokens (mentee_id, token_hash)
select id, encode(sha256(convert_to('ChangeThisTestToken1234567890abcd', 'UTF8')), 'hex') from m;
