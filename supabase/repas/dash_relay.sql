-- Vérification de la clé du foyer pour le relais PhoneDash (Edge Function « dash »)
create or replace function public.dash_check_key(p_key text)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  perform repas.check_key(p_key);
  return true;
end $$;
revoke all on function public.dash_check_key(text) from public;
grant execute on function public.dash_check_key(text) to anon, authenticated;
select 'ok' as dash_check_key;
