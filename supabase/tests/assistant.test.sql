begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select is(public.assistant_take_quota('user:a', 2), true, 'first message of the day is allowed');
select is(public.assistant_take_quota('user:a', 2), true, 'second message is allowed');
select is(public.assistant_take_quota('user:a', 2), false, 'the daily limit stops the third');
select is(public.assistant_take_quota('user:b', 2), true, 'each person has their own limit');
select is(public.assistant_take_quota('user:d', 2, 5), true, 'under the shop-wide cap a message is allowed');
select is((select messages from public.assistant_usage where subject = '*'), 1, 'and it counts towards the cap');
select is(public.assistant_take_quota('user:a', 2, 5), false, 'a person over their own limit is refused');
select is((select messages from public.assistant_usage where subject = '*'), 1, 'and does not use up the shop-wide cap');
update public.assistant_usage set messages = 5 where subject = '*';
select is(public.assistant_take_quota('user:c', 2, 5), false, 'the shop-wide daily cap stops everyone once reached');
select is((select messages from public.assistant_usage where subject = 'user:c'), null, 'a message refused by the cap is not counted against the person');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select public.assistant_take_quota('user:a', 1000, null)$$, '42501', null, 'customers cannot reset their own limit');
select is((select count(*)::int from public.assistant_usage), 0, 'customers cannot read usage');

select * from finish();
rollback;
