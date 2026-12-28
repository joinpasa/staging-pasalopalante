-- Column-level access for pledges and acts of kindness, and service-role
-- access for the internal mail and rate-limit functions.
--
-- Pages name the columns they show. A new column that a page needs is granted
-- here by name in its own migration; the whole table is never granted.

-- Pledges: totals and the map for everyone, a member's own pledge for members.
REVOKE ALL ON public.commitments FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, created_at, type, pledge_count, status, country)
  ON public.commitments TO anon;
GRANT SELECT (id, created_at, type, pledge_count, status, country,
              org_name, org_type, org_website, help_role, language, user_id)
  ON public.commitments TO authenticated;
GRANT UPDATE (pledge_count) ON public.commitments TO authenticated;
GRANT DELETE ON public.commitments TO authenticated;
GRANT ALL ON public.commitments TO service_role;

-- Acts of kindness: what the Wall shows. Members can delete their own.
REVOKE ALL ON public.acts_of_kindness FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, created_at, mode, act_type, description, first_name, video_url,
              link_preview_image, photo_paths, type_tag, category, language,
              status, share_on_wall, user_id)
  ON public.acts_of_kindness TO anon, authenticated;
GRANT SELECT (to_user_id) ON public.acts_of_kindness TO authenticated;
GRANT DELETE ON public.acts_of_kindness TO authenticated;
GRANT ALL ON public.acts_of_kindness TO service_role;
DROP POLICY IF EXISTS "Users can update their own acts" ON public.acts_of_kindness;

-- Internal functions, called by edge functions with the service role.
DO $$
DECLARE
  fn text;
BEGIN
  FOREACH fn IN ARRAY ARRAY[
    'public.enqueue_email(text, jsonb)',
    'public.read_email_batch(text, integer, integer)',
    'public.delete_email(text, bigint)',
    'public.move_to_dlq(text, text, bigint, jsonb)',
    'public.check_and_log_rate_limit(text, text, integer, integer)',
    'public.check_and_log_photo_upload(text, integer, integer)'
  ] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END $$;
