-- Runtime role for the Worker. Run as the database owner (migrate.sh does it on every deploy).
-- Set its password in the Neon console (Roles) once; never commit it.
-- One Neon project per app, so the fixed name app_api never collides.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_api') THEN CREATE ROLE app_api LOGIN; END IF;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA identity, usage, app FROM app_api;
GRANT USAGE ON SCHEMA api TO app_api;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA api FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA api TO app_api;
-- Helpers that must not be called directly:
REVOKE EXECUTE ON FUNCTION api.fail(text), api.active(uuid) FROM app_api;
