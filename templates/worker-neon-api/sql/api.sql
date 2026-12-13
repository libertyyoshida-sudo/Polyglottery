-- api.* functions: the only thing the Worker may call. Re-applied on every deploy (idempotent).
-- $1 is always the actor id that the Worker derived from a verified token. Errors are fixed codes:
-- invalid(400) forbidden(403) not_found(404) conflict(409) limit(429) budget(503).
BEGIN;
CREATE OR REPLACE FUNCTION api.fail(code text) RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN RAISE EXCEPTION USING MESSAGE = code, ERRCODE = 'P0001'; END $$;

CREATE OR REPLACE FUNCTION api.active(actor uuid) RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF actor IS NULL OR NOT EXISTS (SELECT 1 FROM identity.users WHERE id = actor AND status = 'active') THEN PERFORM api.fail('forbidden'); END IF;
END $$;

CREATE OR REPLACE FUNCTION api.provision(p_provider text, p_subject text, p_email text, p_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE uid uuid;
BEGIN
  SELECT id INTO uid FROM identity.users WHERE provider = p_provider AND subject = p_subject;
  IF uid IS NULL THEN
    INSERT INTO identity.users(provider, subject, email, display_name)
    VALUES (p_provider, p_subject, nullif(lower(btrim(p_email)), ''), left(coalesce(p_name, ''), 100))
    ON CONFLICT (provider, subject) DO NOTHING RETURNING id INTO uid;
    IF uid IS NULL THEN SELECT id INTO uid FROM identity.users WHERE provider = p_provider AND subject = p_subject; END IF;
  END IF;
  RETURN uid;
END $$;

CREATE OR REPLACE FUNCTION api.me(actor uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE r jsonb;
BEGIN
  PERFORM api.active(actor);
  SELECT jsonb_build_object('id', u.id, 'displayName', u.display_name, 'locale', u.locale,
    'roles', coalesce((SELECT jsonb_agg(role ORDER BY role) FROM identity.roles WHERE user_id = u.id), '[]'::jsonb))
  INTO r FROM identity.users u WHERE u.id = actor;
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION api.set_profile(actor uuid, p_name text, p_locale text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM api.active(actor);
  IF p_name IS NOT NULL AND (length(btrim(p_name)) NOT BETWEEN 1 AND 100) THEN PERFORM api.fail('invalid'); END IF;
  IF p_locale IS NOT NULL AND p_locale !~ '^[a-z]{2,3}(-[A-Z]{2})?$' THEN PERFORM api.fail('invalid'); END IF;
  UPDATE identity.users SET display_name = coalesce(btrim(p_name), display_name), locale = coalesce(p_locale, locale) WHERE id = actor;
  RETURN api.me(actor);
END $$;

-- Everything we hold about the actor. Apps extend this with their own tables.
CREATE OR REPLACE FUNCTION api.export_me(actor uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM api.active(actor);
  RETURN jsonb_build_object(
    'user', (SELECT jsonb_build_object('email', email, 'displayName', display_name, 'locale', locale, 'createdAt', created_at) FROM identity.users WHERE id = actor),
    'aiDays', coalesce((SELECT jsonb_agg(jsonb_build_object('day', day, 'turns', turns) ORDER BY day) FROM usage.ai_user_days WHERE user_id = actor), '[]'::jsonb));
END $$;

-- Deletes the account; ON DELETE CASCADE removes the rest. The Neon Auth account is removed from the frontend separately.
CREATE OR REPLACE FUNCTION api.delete_me(actor uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  PERFORM api.active(actor);
  INSERT INTO identity.audit_logs(actor_id, action) VALUES (NULL, 'user_deleted');
  DELETE FROM identity.users WHERE id = actor;
  RETURN jsonb_build_object('deleted', true);
END $$;

-- Reserve one AI turn: per-user cap first, then the global daily budget. Row locks make it exact.
CREATE OR REPLACE FUNCTION api.ai_take(actor uuid, user_limit integer, global_limit integer) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE today date := (now() AT TIME ZONE 'UTC')::date; mine integer; total integer;
BEGIN
  PERFORM api.active(actor);
  INSERT INTO usage.ai_user_days(user_id, day) VALUES (actor, today) ON CONFLICT DO NOTHING;
  SELECT turns INTO mine FROM usage.ai_user_days WHERE user_id = actor AND day = today FOR UPDATE;
  IF mine >= user_limit THEN PERFORM api.fail('limit'); END IF;
  INSERT INTO usage.ai_days(day) VALUES (today) ON CONFLICT DO NOTHING;
  SELECT turns INTO total FROM usage.ai_days WHERE day = today FOR UPDATE;
  IF total >= global_limit THEN PERFORM api.fail('budget'); END IF;
  UPDATE usage.ai_days SET turns = turns + 1 WHERE day = today;
  UPDATE usage.ai_user_days SET turns = turns + 1 WHERE user_id = actor AND day = today;
  RETURN jsonb_build_object('left', user_limit - mine - 1);
END $$;

CREATE OR REPLACE FUNCTION api.ai_quota(actor uuid, user_limit integer, global_limit integer) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE today date := (now() AT TIME ZONE 'UTC')::date; mine integer; total integer;
BEGIN
  PERFORM api.active(actor);
  SELECT coalesce(max(turns), 0) INTO mine FROM usage.ai_user_days WHERE user_id = actor AND day = today;
  SELECT coalesce(max(turns), 0) INTO total FROM usage.ai_days WHERE day = today;
  RETURN jsonb_build_object('limit', user_limit, 'left', greatest(user_limit - mine, 0), 'freePoolOpen', total < global_limit,
    'resetsAt', to_char((today + 1)::timestamp, 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
END $$;
COMMIT;
