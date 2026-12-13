-- Core schema shared by every app built from this template.
-- identity: who (users, audit), usage: AI turn counters. App tables go in their own schema (e.g. app).
-- Tables are never exposed to the Worker; it can only EXECUTE api.* functions (sql/roles.sql).
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS usage;
CREATE SCHEMA IF NOT EXISTS app;
CREATE SCHEMA IF NOT EXISTS api;
REVOKE ALL ON SCHEMA identity, usage, app, api FROM PUBLIC;

CREATE TABLE identity.users(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (length(provider) BETWEEN 1 AND 40),
  subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 512),
  email text CHECK (email IS NULL OR length(email) <= 254),
  display_name text NOT NULL DEFAULT '' CHECK (length(display_name) <= 100),
  locale text NOT NULL DEFAULT 'ja' CHECK (locale ~ '^[a-z]{2,3}(-[A-Z]{2})?$'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, subject));

-- Operator roles (us). Granted by hand as the owner role; never from a token or request.
CREATE TABLE identity.roles(
  user_id uuid NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin','support')),
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role));

CREATE TABLE identity.audit_logs(
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid,
  action text NOT NULL CHECK (length(action) <= 60),
  detail text CHECK (detail IS NULL OR length(detail) <= 500),
  created_at timestamptz NOT NULL DEFAULT now());

-- AI usage per UTC day (Workers AI's free allocation resets at 00:00 UTC).
CREATE TABLE usage.ai_user_days(
  user_id uuid NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  day date NOT NULL,
  turns integer NOT NULL DEFAULT 0 CHECK (turns >= 0),
  PRIMARY KEY (user_id, day));
CREATE TABLE usage.ai_days(
  day date PRIMARY KEY,
  turns integer NOT NULL DEFAULT 0 CHECK (turns >= 0));
COMMIT;
