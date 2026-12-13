-- DB tests on a disposable Postgres (CI service container). Everything is rolled back.
\set ON_ERROR_STOP 1
BEGIN;
CREATE TEMP TABLE t(name text PRIMARY KEY, id uuid);
GRANT SELECT ON t TO app_api;
CREATE FUNCTION pg_temp.expect_fail(sql text, code text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE sql; EXCEPTION WHEN raise_exception THEN
    IF SQLERRM = code THEN RETURN; END IF; RAISE EXCEPTION 'expected %, got %', code, SQLERRM;
  END;
  RAISE EXCEPTION 'expected % for: %', code, sql;
END $$;

INSERT INTO t VALUES ('a', api.provision('neon-auth','sub-a','A@Example.com','Aki'));
DO $$ BEGIN
  IF api.provision('neon-auth','sub-a','A@Example.com','Aki') <> (SELECT id FROM t WHERE name='a') THEN RAISE EXCEPTION 'provision must be idempotent'; END IF;
  IF (SELECT email FROM identity.users u JOIN t ON t.id=u.id WHERE t.name='a') <> 'a@example.com' THEN RAISE EXCEPTION 'email must be lowercased'; END IF;
END $$;

-- per-user cap: 2 turns allowed, the third fails with limit
DO $$ DECLARE a uuid := (SELECT id FROM t WHERE name='a'); BEGIN
  IF (api.ai_take(a, 2, 100)->>'left')::int <> 1 THEN RAISE EXCEPTION 'left after 1st'; END IF;
  PERFORM api.ai_take(a, 2, 100);
  PERFORM pg_temp.expect_fail(format('SELECT api.ai_take(%L::uuid, 2, 100)', a), 'limit');
  IF (api.ai_quota(a, 2, 100)->>'left')::int <> 0 THEN RAISE EXCEPTION 'quota left'; END IF;
END $$;

-- global budget: another user is stopped once today's total (2) reaches the budget (2)
INSERT INTO t VALUES ('b', api.provision('neon-auth','sub-b','','Ben'));
DO $$ DECLARE b uuid := (SELECT id FROM t WHERE name='b'); BEGIN
  PERFORM pg_temp.expect_fail(format('SELECT api.ai_take(%L::uuid, 5, 2)', b), 'budget');
  IF (api.ai_quota(b, 5, 2)->>'freePoolOpen')::boolean THEN RAISE EXCEPTION 'pool should be closed'; END IF;
END $$;

-- profile validation and suspended users
DO $$ DECLARE b uuid := (SELECT id FROM t WHERE name='b'); BEGIN
  PERFORM pg_temp.expect_fail(format('SELECT api.set_profile(%L::uuid, %L, NULL)', b, repeat('x',101)), 'invalid');
  UPDATE identity.users SET status = 'suspended' WHERE id = b;
  PERFORM pg_temp.expect_fail(format('SELECT api.me(%L::uuid)', b), 'forbidden');
END $$;

-- the runtime role can call api.* but cannot read tables or call helpers
SET LOCAL ROLE app_api;
DO $$ BEGIN
  BEGIN PERFORM 1 FROM identity.users; RAISE EXCEPTION 'app_api must not read tables';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM api.active(gen_random_uuid()); RAISE EXCEPTION 'app_api must not call helpers';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF api.me((SELECT id FROM t WHERE name='a')) IS NULL THEN RAISE EXCEPTION 'me'; END IF;
END $$;
RESET ROLE;

-- delete cascades
DO $$ DECLARE a uuid := (SELECT id FROM t WHERE name='a'); BEGIN
  PERFORM api.delete_me(a);
  IF EXISTS (SELECT 1 FROM usage.ai_user_days WHERE user_id = a) THEN RAISE EXCEPTION 'cascade'; END IF;
END $$;
ROLLBACK;
\echo 'core.sql ok'
