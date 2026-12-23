-- The site no longer uses Supabase. The earlier policies let anyone with the
-- public key read or delete every like, follow and push subscription. Dropping
-- all policies leaves row level security on with nothing allowed. Run this once
-- on the old project, or delete the project.
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('likes', 'game_follows', 'push_subscriptions')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
