-- my_invitees(): the people who joined with the signed-in member's invite
-- link (profiles.referred_by = me), for the Invitations tab on the website
-- account page (local redesign, 3 Dec 2026).
--
-- NOT APPLIED. Written for review only: the page works without it (it
-- falls back to the counts from my_referral_stats and the hand-offs from
-- my_connections when this function doesn't exist).
--
-- Privacy: profiles has owner-only RLS, so this is SECURITY DEFINER and
-- returns only what an inviter needs to say thank you:
--   display_name  the name the person shows publicly: their custom display
--                 name if they chose one, otherwise first name + last
--                 initial ("Ana R."). NULL when there is no first name
--                 (the page then says "A new member"). Never the email,
--                 the full last name or the account id.
--   country       as they entered it, or NULL
--   joined_at     when their account was created
-- Only the caller's own invitees, newest first, at most 500 rows.

CREATE OR REPLACE FUNCTION public.my_invitees()
RETURNS TABLE(display_name text, country text, joined_at timestamptz)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT
    CASE
      WHEN p.public_name_mode = 'custom' AND NULLIF(btrim(p.custom_display_name), '') IS NOT NULL
        THEN btrim(p.custom_display_name)
      WHEN NULLIF(btrim(p.first_name), '') IS NOT NULL
        THEN btrim(p.first_name)
             || COALESCE(' ' || upper(left(NULLIF(btrim(p.last_name), ''), 1)) || '.', '')
      ELSE NULL
    END AS display_name,
    NULLIF(btrim(p.country), '') AS country,
    p.created_at AS joined_at
  FROM public.profiles p
  WHERE auth.uid() IS NOT NULL
    AND p.referred_by = auth.uid()
    AND p.user_id <> auth.uid()
  ORDER BY p.created_at DESC
  LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.my_invitees() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.my_invitees() FROM anon;
GRANT EXECUTE ON FUNCTION public.my_invitees() TO authenticated, service_role;
