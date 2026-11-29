-- Create the account first in Supabase Dashboard > Authentication > Users.
-- This grants administrator access only to the specified Auth account.

do $$
begin
  if not exists (
    select 1
    from auth.users
    where lower(email) = lower('mamanicarlos887@gmail.com')
  ) then
    raise exception 'Create the Supabase Auth user mamanicarlos887@gmail.com before running this script.';
  end if;
end
$$;

insert into public.gallery_admins (user_id, email)
select id, lower(email)
from auth.users
where lower(email) = lower('mamanicarlos887@gmail.com')
on conflict (user_id) do update
set email = excluded.email;
