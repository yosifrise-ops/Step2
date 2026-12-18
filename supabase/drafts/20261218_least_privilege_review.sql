-- DRAFT ONLY — DO NOT APPLY TO PRODUCTION WITHOUT REVIEW AND APPROVAL.
-- Read-only discovery on 2026-12-18 found unnecessary TRUNCATE/REFERENCES/
-- TRIGGER/MAINTAIN grants on public tables and overly broad default ACLs.
-- This script does not delete or modify customer/order/product rows.
--
-- Prerequisites:
-- 1) Reconcile the four live migration records with Git (three migrations
--    are not represented as versioned files in this repository).
-- 2) Capture current table/function/default ACLs and confirm object owners.
-- 3) Test in an isolated Supabase project before any production execution.
--
-- Intentionally preserved:
-- - Existing SELECT/INSERT/UPDATE/DELETE grants needed by PostgREST + RLS.
-- - public.is_staff() EXECUTE for anon: current public catalog RLS policies
--   call this helper; it returns false for auth.uid() IS NULL.
-- - service_role privileges.
--
begin;

-- Remove non-application table privileges while preserving normal DML grants.
revoke truncate, references, trigger, maintain
on all tables in schema public
from anon, authenticated;

-- Prevent future public-schema objects from inheriting broad API privileges.
-- Supabase currently has default ACLs for both roles observed below; apply to
-- both creators so future migrations do not silently reintroduce the grants.
alter default privileges for role supabase_admin in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;

alter default privileges for role supabase_admin in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;

alter default privileges for role supabase_admin in schema public
  revoke all on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from public, anon, authenticated;

-- Newsletter RPC is not called by the current storefront. It accepts arbitrary
-- email addresses without a consent record; marketing signup is disabled until
-- consent capture and unsubscribe handling are implemented.
revoke all on function public.subscribe_newsletter(text)
from public, anon, authenticated;

commit;

-- ROLLBACK NOTES:
-- Do not restore broad grants with GRANT ALL. If rollback is required, restore
-- only the exact ACL entries captured in the pre-change ACL snapshot, object by
-- object, after confirming the application contract. Default ACL rollback must
-- likewise restore the recorded per-owner default ACLs, not blanket access.
