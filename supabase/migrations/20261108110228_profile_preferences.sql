-- Edit profile (design canvas): city or town, and optional age groups of the customer's children
-- for ride suggestions. docs/security.md allows "an optional age range"; never names or birthdays.
-- Nullable/defaulted so older app builds keep working.

alter table public.profiles
  add column city text check (char_length(city) between 1 and 80),
  add column child_age_groups text[] not null default '{}'
    check (child_age_groups <@ array['1-2', '3-5', '6-8', '9+']::text[] and cardinality(child_age_groups) <= 4);

grant update (city, child_age_groups) on public.profiles to authenticated;
