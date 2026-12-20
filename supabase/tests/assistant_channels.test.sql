begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into public.assistant_conversations (channel, conversation_key, turns, updated_at)
values ('telegram', 'fresh', '[{"role":"user","content":"Hi"}]', now() - interval '6 days'),
       ('telegram', 'stale', '[{"role":"user","content":"Hi"}]', now() - interval '8 days');
select is(public.assistant_forget_old_conversations(), 1, 'forgetting removes conversations older than 7 days');
select results_eq($$select conversation_key from public.assistant_conversations$$, $$values ('fresh')$$, 'and keeps recent ones');

select throws_ok($$insert into public.assistant_conversations (channel, conversation_key, turns)
  values ('telegram', 'big', (select jsonb_agg(jsonb_build_object('role','user','content','x')) from generate_series(1, 21)))$$,
  '23514', null, 'a conversation holds at most 20 messages');

select lives_ok($$insert into public.webhook_events (provider, event_id, payload) values ('telegram', '901', '{}')$$, 'telegram deliveries are recorded for idempotency');
select throws_ok($$insert into public.webhook_events (provider, event_id, payload) values ('telegram', '901', '{}')$$, '23505', null, 'a repeated delivery is refused');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000c001", "role": "authenticated"}';
select is((select count(*)::int from public.assistant_conversations), 0, 'customers cannot read conversations');
select throws_ok($$select public.assistant_forget_old_conversations()$$, '42501', null, 'customers cannot run the clean-up');

select * from finish();
rollback;
