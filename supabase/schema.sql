-- Run this entire file in Supabase: SQL Editor → New query → Run.
create table if not exists public.inventory_items (
  item_key text primary key,
  name text not null,
  category text not null check (category in ('Pins', 'Shirts', 'Guidebooks')),
  variant text not null,
  stock integer not null default 0 check (stock >= 0),
  sort_order integer not null,
  updated_at timestamptz not null default now()
);

alter table public.inventory_items enable row level security;

-- Browser clients receive no direct table access. The Next.js server uses the
-- Supabase service-role key after validating the app password.
revoke all on table public.inventory_items from anon, authenticated;

insert into public.inventory_items (item_key, name, category, variant, stock, sort_order)
values
  ('pin-black', 'Black pins', 'Pins', 'Black', 0, 10),
  ('pin-yellow', 'Yellow pins', 'Pins', 'Yellow', 0, 20),
  ('pin-red', 'Red pins', 'Pins', 'Red', 0, 30),
  ('shirt-m', 'Shirt M', 'Shirts', 'M', 0, 40),
  ('shirt-l', 'Shirt L', 'Shirts', 'L', 0, 50),
  ('shirt-xl', 'Shirt XL', 'Shirts', 'XL', 0, 60),
  ('shirt-xxl', 'Shirt XXL', 'Shirts', 'XXL', 0, 70),
  ('shirt-xxxl', 'Shirt XXXL', 'Shirts', 'XXXL', 0, 80),
  ('guidebook', 'Guidebook / module', 'Guidebooks', 'Standard', 0, 90)
on conflict (item_key) do nothing;

create or replace function public.adjust_inventory(p_item_key text, p_delta integer)
returns setof public.inventory_items
language sql
security definer
set search_path = public
as $$
  update public.inventory_items
  set stock = greatest(0, stock + p_delta), updated_at = now()
  where item_key = p_item_key
  returning *;
$$;

revoke all on function public.adjust_inventory(text, integer) from public, anon, authenticated;
grant select, update on table public.inventory_items to service_role;
grant execute on function public.adjust_inventory(text, integer) to service_role;
