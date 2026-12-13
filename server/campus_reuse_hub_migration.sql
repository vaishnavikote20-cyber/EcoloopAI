-- ============================================================================
-- CAMPUS REUSE HUB: InsForge Final Hardened Database Migration
-- ============================================================================
-- BEFORE RUNNING:
-- Replace 'REPLACE_WITH_YOUR_CAMPUS_DOMAIN.edu' in Section 0 ([CAMPUS_DOMAIN_CONFIG])
-- with your actual institutional domain (e.g., 'college.edu', without '@').
--
-- NOTE: Wrapped in BEGIN; ... COMMIT; for atomic execution.
-- Verify that your SQL editor executes the script as a single batch.
-- ============================================================================

BEGIN;

-- ============================================================================
-- 0. PREFLIGHT VALIDATION (Non-destructive; aborts on schema drift)
-- ============================================================================
DO $$
DECLARE
  _rec RECORD;
  _col RECORD;
  _bucket RECORD;
  _i INT;
  -- [CAMPUS_DOMAIN_CONFIG] SINGLE SOURCE OF TRUTH — edit ONLY this line:
  _campus_domain CONSTANT TEXT := 'REPLACE_WITH_YOUR_CAMPUS_DOMAIN.edu';
  _req_profiles CONSTANT TEXT[][] := ARRAY[
    ARRAY['id',             'uuid',                     'NO'],
    ARRAY['email',          'character varying',        'NO'],
    ARRAY['name',           'character varying',        'NO'],
    ARRAY['role',           'character varying',        'NO'],
    ARRAY['avatar_url',     'text',                     'YES'],
    ARRAY['is_active',      'boolean',                  'NO'],
    ARRAY['email_verified', 'boolean',                  'NO'],
    ARRAY['created_at',     'timestamp with time zone', 'NO'],
    ARRAY['updated_at',     'timestamp with time zone', 'NO']
  ];
  _req_items CONSTANT TEXT[][] := ARRAY[
    ARRAY['id',                 'uuid',                     'NO'],
    ARRAY['seller_id',          'uuid',                     'NO'],
    ARRAY['seller_name',        'character varying',        'NO'],
    ARRAY['contact_email',      'character varying',        'YES'],
    ARRAY['show_contact_email', 'boolean',                  'NO'],
    ARRAY['title',              'character varying',        'NO'],
    ARRAY['description',        'text',                     'NO'],
    ARRAY['category',           'character varying',        'NO'],
    ARRAY['condition',          'character varying',        'NO'],
    ARRAY['listing_type',       'character varying',        'NO'],
    ARRAY['price',              'numeric',                  'NO'],
    ARRAY['image_url',          'text',                     'YES'],
    ARRAY['status',             'character varying',        'NO'],
    ARRAY['created_at',         'timestamp with time zone', 'NO'],
    ARRAY['updated_at',         'timestamp with time zone', 'NO']
  ];
  _req_reports CONSTANT TEXT[][] := ARRAY[
    ARRAY['id',                  'uuid',                     'NO'],
    ARRAY['item_id',             'uuid',                     'YES'],
    ARRAY['item_title_snapshot', 'character varying',        'NO'],
    ARRAY['reported_seller_id',  'uuid',                     'YES'],
    ARRAY['reporter_id',         'uuid',                     'YES'],
    ARRAY['reason',              'character varying',        'NO'],
    ARRAY['details',             'text',                     'NO'],
    ARRAY['status',              'character varying',        'NO'],
    ARRAY['admin_notes',         'text',                     'NO'],
    ARRAY['created_at',          'timestamp with time zone', 'NO'],
    ARRAY['updated_at',          'timestamp with time zone', 'NO']
  ];
BEGIN
  -- 0. Strict domain format validation (single source of truth)
  -- Rejects placeholder, '@', spaces, paths, single-label names (e.g. 'mycollege'),
  -- consecutive/leading/trailing dots, and invalid characters.
  IF lower(trim(_campus_domain)) = 'replace_with_your_campus_domain.edu'
     OR trim(_campus_domain) !~* '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?([.][a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' THEN
    RAISE EXCEPTION 'Preflight Failed: _campus_domain ("%") is invalid or unconfigured. Use a valid domain like ''college.edu''.', _campus_domain;
  END IF;

  -- 1. Required extensions and schemas
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pgcrypto') THEN
    RAISE EXCEPTION 'Preflight Failed: pgcrypto extension is not available.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'users') THEN
    RAISE EXCEPTION 'Preflight Failed: auth.users table not found.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'objects') THEN
    RAISE EXCEPTION 'Preflight Failed: storage.objects table not found.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
    RAISE EXCEPTION 'Preflight Failed: storage.buckets table not found.';
  END IF;

  -- 2. Validate existing 'profiles'
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    FOR _i IN 1 .. array_length(_req_profiles, 1) LOOP
      SELECT data_type, is_nullable INTO _col
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = _req_profiles[_i][1];

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Preflight Failed: Missing required column public.profiles.%', _req_profiles[_i][1];
      ELSIF _col.data_type != _req_profiles[_i][2] THEN
        RAISE EXCEPTION 'Preflight Failed: public.profiles.% type is %, expected %.', _req_profiles[_i][1], _col.data_type, _req_profiles[_i][2];
      ELSIF _col.is_nullable != _req_profiles[_i][3] THEN
        RAISE EXCEPTION 'Preflight Failed: public.profiles.% is_nullable is %, expected %.', _req_profiles[_i][1], _col.is_nullable, _req_profiles[_i][3];
      END IF;
    END LOOP;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'profiles' AND tc.constraint_type = 'PRIMARY KEY' AND kcu.column_name = 'id'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.profiles(id) single-column PRIMARY KEY missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'profiles' AND tc.constraint_type = 'UNIQUE' AND kcu.column_name = 'email'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.profiles(email) single-column UNIQUE constraint missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name
      JOIN information_schema.referential_constraints rc ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'profiles' AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'id' AND ccu.table_schema = 'auth' AND ccu.table_name = 'users' AND ccu.column_name = 'id'
        AND rc.delete_rule = 'CASCADE'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.profiles(id) -> auth.users(id) single-column ON DELETE CASCADE FK missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'role'
        AND column_default ILIKE '''student''%'
    ) OR NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'is_active'
        AND lower(column_default) = 'true'
    ) OR NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'email_verified'
        AND lower(column_default) = 'false'
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.profiles has unexpected column default(s) on role/is_active/email_verified.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint con
      JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
      WHERE con.conrelid = 'public.profiles'::regclass AND con.contype = 'c' AND att.attname = 'role'
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.profiles.role is missing a CHECK constraint.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t
      JOIN pg_class c ON c.oid = t.tgrelid
      JOIN pg_namespace n ON n.oid = c.relnamespace
      JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'profiles'
        AND t.tgname = 'trg_protect_profile_security' AND p.proname = 'protect_profile_security' AND NOT t.tgisinternal
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: Required trigger trg_protect_profile_security missing or misbound on existing public.profiles.';
    END IF;
  END IF;

  -- 3. Validate existing 'items'
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'items') THEN
    FOR _i IN 1 .. array_length(_req_items, 1) LOOP
      SELECT data_type, is_nullable INTO _col
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'items' AND column_name = _req_items[_i][1];

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Preflight Failed: Missing required column public.items.%', _req_items[_i][1];
      ELSIF _col.data_type != _req_items[_i][2] THEN
        RAISE EXCEPTION 'Preflight Failed: public.items.% type is %, expected %.', _req_items[_i][1], _col.data_type, _req_items[_i][2];
      ELSIF _col.is_nullable != _req_items[_i][3] THEN
        RAISE EXCEPTION 'Preflight Failed: public.items.% is_nullable is %, expected %.', _req_items[_i][1], _col.is_nullable, _req_items[_i][3];
      END IF;
    END LOOP;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'items' AND tc.constraint_type = 'PRIMARY KEY' AND kcu.column_name = 'id'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.items(id) single-column PRIMARY KEY missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.constraint_schema
      JOIN information_schema.referential_constraints rc ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'items' AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'seller_id' AND ccu.table_schema = 'public' AND ccu.table_name = 'profiles' AND ccu.column_name = 'id'
        AND rc.delete_rule = 'CASCADE'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.items(seller_id) -> public.profiles(id) single-column ON DELETE CASCADE FK missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'items' AND column_name = 'status'
        AND column_default ILIKE '''available''%'
    ) OR NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'items' AND column_name = 'show_contact_email'
        AND lower(column_default) = 'true'
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.items has unexpected column default(s) on status/show_contact_email.';
    END IF;

    FOR _rec IN
      SELECT unnest(ARRAY['title', 'description', 'category', 'condition', 'listing_type', 'price', 'status']) AS col
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint con
        JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
        WHERE con.conrelid = 'public.items'::regclass AND con.contype = 'c' AND att.attname = _rec.col
      ) THEN
        RAISE EXCEPTION 'Preflight Failed: public.items.% is missing a CHECK constraint.', _rec.col;
      END IF;
    END LOOP;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'items' AND t.tgname = 'trg_derive_and_protect_seller_identity' AND p.proname = 'derive_and_protect_seller_identity' AND NOT t.tgisinternal
    ) OR NOT EXISTS (
      SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'items' AND t.tgname = 'trg_enforce_item_status_transitions' AND p.proname = 'enforce_item_status_transitions' AND NOT t.tgisinternal
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: Required triggers missing or misbound on existing public.items.';
    END IF;
  END IF;

  -- 4. Validate existing 'reports'
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'reports') THEN
    FOR _i IN 1 .. array_length(_req_reports, 1) LOOP
      SELECT data_type, is_nullable INTO _col
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = _req_reports[_i][1];

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Preflight Failed: Missing required column public.reports.%', _req_reports[_i][1];
      ELSIF _col.data_type != _req_reports[_i][2] THEN
        RAISE EXCEPTION 'Preflight Failed: public.reports.% type is %, expected %.', _req_reports[_i][1], _col.data_type, _req_reports[_i][2];
      ELSIF _col.is_nullable != _req_reports[_i][3] THEN
        RAISE EXCEPTION 'Preflight Failed: public.reports.% is_nullable is %, expected %.', _req_reports[_i][1], _col.is_nullable, _req_reports[_i][3];
      END IF;
    END LOOP;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'reports' AND tc.constraint_type = 'PRIMARY KEY' AND kcu.column_name = 'id'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.reports(id) single-column PRIMARY KEY missing.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.constraint_schema
      JOIN information_schema.referential_constraints rc ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'reports' AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'item_id' AND ccu.table_schema = 'public' AND ccu.table_name = 'items' AND ccu.column_name = 'id' AND rc.delete_rule = 'SET NULL'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) OR NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.constraint_schema
      JOIN information_schema.referential_constraints rc ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'reports' AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'reported_seller_id' AND ccu.table_schema = 'public' AND ccu.table_name = 'profiles' AND ccu.column_name = 'id' AND rc.delete_rule = 'SET NULL'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) OR NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage ccu ON tc.constraint_name = ccu.constraint_name AND tc.table_schema = ccu.constraint_schema
      JOIN information_schema.referential_constraints rc ON tc.constraint_name = rc.constraint_name AND tc.table_schema = rc.constraint_schema
      WHERE tc.table_schema = 'public' AND tc.table_name = 'reports' AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'reporter_id' AND ccu.table_schema = 'public' AND ccu.table_name = 'profiles' AND ccu.column_name = 'id' AND rc.delete_rule = 'SET NULL'
        AND (SELECT count(*) FROM information_schema.key_column_usage k2 WHERE k2.constraint_name = tc.constraint_name AND k2.table_schema = tc.table_schema) = 1
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.reports is missing expected single-column ON DELETE SET NULL foreign keys.';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'status'
        AND column_default ILIKE '''pending''%'
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: public.reports.status has an unexpected default.';
    END IF;

    FOR _rec IN
      SELECT unnest(ARRAY['reason', 'details', 'status']) AS col
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint con
        JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = ANY(con.conkey)
        WHERE con.conrelid = 'public.reports'::regclass AND con.contype = 'c' AND att.attname = _rec.col
      ) THEN
        RAISE EXCEPTION 'Preflight Failed: public.reports.% is missing a CHECK constraint.', _rec.col;
      END IF;
    END LOOP;

    IF NOT EXISTS (
      SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'reports' AND t.tgname = 'trg_validate_and_snapshot_report' AND p.proname = 'validate_and_snapshot_report' AND NOT t.tgisinternal
    ) OR NOT EXISTS (
      SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'reports' AND t.tgname = 'trg_protect_report_integrity' AND p.proname = 'protect_report_integrity' AND NOT t.tgisinternal
    ) OR NOT EXISTS (
      SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace JOIN pg_proc p ON p.oid = t.tgfoid
      WHERE n.nspname = 'public' AND c.relname = 'reports' AND t.tgname = 'trg_prevent_report_deletion' AND p.proname = 'prevent_report_deletion' AND NOT t.tgisinternal
    ) THEN
      RAISE EXCEPTION 'Preflight Failed: Required triggers missing or misbound on existing public.reports.';
    END IF;
  END IF;

  -- 5. Detect unexpected triggers on target tables
  FOR _rec IN
    SELECT c.relname AS tbl, t.tgname AS trg, p.proname AS fn
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE n.nspname = 'public' AND c.relname IN ('profiles', 'items', 'reports') AND NOT t.tgisinternal
      AND t.tgname NOT IN (
        'trg_protect_profile_security', 'trg_derive_and_protect_seller_identity',
        'trg_enforce_item_status_transitions', 'trg_validate_and_snapshot_report',
        'trg_protect_report_integrity', 'trg_prevent_report_deletion'
      )
  LOOP
    RAISE EXCEPTION 'Preflight Failed: Unexpected trigger "%" -> %() on public.%. Review manually.', _rec.trg, _rec.fn, _rec.tbl;
  END LOOP;

  -- 6. Verify RLS is enabled on existing target tables & detect unexpected policies
  -- NOTE: Policy preflight validates policy NAMES and RLS enablement only;
  -- it does NOT parse or compare SQL AST expressions of existing policies.
  FOR _rec IN
    SELECT n.nspname AS schemaname, c.relname AS tablename, c.relrowsecurity
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE (n.nspname = 'public' AND c.relname IN ('profiles', 'items', 'reports'))
       OR (n.nspname = 'storage' AND c.relname = 'objects')
  LOOP
    IF NOT _rec.relrowsecurity THEN
      RAISE EXCEPTION 'Preflight Failed: RLS is disabled on %.%. Review before migrating.',
        _rec.schemaname, _rec.tablename;
    END IF;
  END LOOP;

  FOR _rec IN
    SELECT schemaname, tablename, policyname, permissive FROM pg_policies
    WHERE (
      schemaname = 'public' AND tablename IN ('profiles', 'items', 'reports')
      AND policyname NOT IN (
        'profiles_select_self_or_admin', 'profiles_update_self_or_admin',
        'items_insert_owner', 'items_update_owner_or_admin', 'items_delete_owner_or_admin',
        'reports_select_admin_or_reporter', 'reports_insert_authenticated', 'reports_update_admin_only'
      )
    ) OR (
      schemaname = 'storage' AND tablename = 'objects'
      AND policyname NOT IN (
        'item_images_public_read', 'item_images_user_upload',
        'item_images_user_update', 'item_images_delete'
      )
    )
  LOOP
    RAISE EXCEPTION 'Preflight Failed: Unexpected % policy "%" on %.%. Review manually before migrating.',
      _rec.permissive, _rec.policyname, _rec.schemaname, _rec.tablename;
  END LOOP;

  -- 7. Check existing storage bucket 'item-images'
  SELECT public, file_size_limit, allowed_mime_types INTO _bucket
  FROM storage.buckets WHERE id = 'item-images';

  IF FOUND THEN
    IF _bucket.public IS DISTINCT FROM TRUE
       OR _bucket.file_size_limit IS DISTINCT FROM 5242880
       OR _bucket.allowed_mime_types IS DISTINCT FROM ARRAY['image/jpeg', 'image/png', 'image/webp'] THEN
      RAISE EXCEPTION 'Preflight Failed: Existing bucket "item-images" has unexpected settings (public=%, limit=%, mimes=%).',
        _bucket.public, _bucket.file_size_limit, _bucket.allowed_mime_types;
    END IF;
  END IF;

  -- 8. Explicit notice if target tables already exist
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN ('profiles', 'items', 'reports')
  ) THEN
    RAISE NOTICE 'Preflight Notice: Existing table(s) detected. Preflight verified structure, keys, defaults, and CHECK presence, NOT exact CHECK allowed-value lists or RLS policy AST expressions. Confirm existing definitions match before relying on them.';
  END IF;

  -- 9. Publish single-source-of-truth domain function with minimum privileges
  EXECUTE format(
    'CREATE OR REPLACE FUNCTION public.campus_domain() RETURNS TEXT LANGUAGE sql IMMUTABLE SET search_path = public, pg_temp AS $fn$ SELECT %L::text; $fn$;',
    lower(trim(_campus_domain))
  );
  REVOKE ALL ON FUNCTION public.campus_domain() FROM PUBLIC, anon, authenticated;

  RAISE NOTICE 'Preflight Validation Passed.';
END $$;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ============================================================================
-- 1. TABLES & INDEXES
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           VARCHAR(255) NOT NULL UNIQUE,
  name            VARCHAR(100) NOT NULL,
  role            VARCHAR(20)  NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  avatar_url      TEXT,
  is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
  email_verified  BOOLEAN      NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.items (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id           UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  seller_name         VARCHAR(100) NOT NULL,
  contact_email       VARCHAR(255),
  show_contact_email  BOOLEAN NOT NULL DEFAULT TRUE,
  title               VARCHAR(120) NOT NULL CHECK (char_length(title) >= 3),
  description         TEXT NOT NULL CHECK (char_length(description) >= 10),
  category            VARCHAR(50) NOT NULL CHECK (
                        category IN (
                          'Books', 'Electronics', 'Lab Equipment',
                          'Stationery', 'Clothing', 'Instruments',
                          'Sports', 'Other'
                        )
                      ),
  condition           VARCHAR(20) NOT NULL CHECK (condition IN ('New', 'Like New', 'Good', 'Fair')),
  listing_type        VARCHAR(20) NOT NULL CHECK (listing_type IN ('sell', 'donate', 'exchange')),
  price               NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
  image_url           TEXT,
  status              VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (
                        status IN ('available', 'sold', 'donated', 'exchanged', 'removed')
                      ),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reports (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id               UUID REFERENCES public.items(id) ON DELETE SET NULL,
  item_title_snapshot   VARCHAR(120) NOT NULL,
  reported_seller_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_id           UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason                VARCHAR(50) NOT NULL CHECK (
                          reason IN (
                            'Inappropriate content', 'Wrong category',
                            'Spam or duplicate', 'Misleading information',
                            'Prohibited item', 'Other'
                          )
                        ),
  details               TEXT NOT NULL DEFAULT '' CHECK (char_length(details) <= 500),
  status                VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (
                          status IN ('pending', 'resolved', 'dismissed')
                        ),
  admin_notes           TEXT NOT NULL DEFAULT '',
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_items_seller ON public.items(seller_id);
CREATE INDEX IF NOT EXISTS idx_items_status ON public.items(status);
CREATE INDEX IF NOT EXISTS idx_items_category_status ON public.items(category, status);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_item ON public.reports(item_id);


-- ============================================================================
-- 2. SECURITY DEFINER HELPER FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _role VARCHAR(20);
  _active BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT role, is_active INTO _role, _active
  FROM public.profiles
  WHERE id = auth.uid();

  RETURN COALESCE(_role = 'admin' AND _active = TRUE, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_active = TRUE
  );
$$;

REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated, anon;

CREATE OR REPLACE FUNCTION public.is_verified_campus_member()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _email VARCHAR(255);
  _active BOOLEAN;
  _verified BOOLEAN;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;

  IF public.is_admin() THEN
    RETURN TRUE;
  END IF;

  SELECT email, is_active, email_verified
  INTO _email, _active, _verified
  FROM public.profiles
  WHERE id = auth.uid();

  IF COALESCE(_active, FALSE) = FALSE OR COALESCE(_verified, FALSE) = FALSE THEN
    RETURN FALSE;
  END IF;

  RETURN split_part(lower(COALESCE(_email, '')), '@', 2) = public.campus_domain();
END;
$$;

REVOKE ALL ON FUNCTION public.is_verified_campus_member() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_verified_campus_member() TO authenticated, anon;


-- ============================================================================
-- 3. SECURITY-BARRIER VIEWS (Campus-Only Access)
-- ============================================================================

CREATE OR REPLACE VIEW public.public_profiles
WITH (security_barrier = true) AS
SELECT id, name, avatar_url, role, created_at
FROM public.profiles
WHERE is_active = TRUE
  AND public.is_verified_campus_member();

CREATE OR REPLACE VIEW public.items_marketplace
WITH (security_barrier = true) AS
SELECT
  id,
  seller_id,
  seller_name,
  seller_name AS "sellerName",
  CASE
    WHEN show_contact_email = TRUE AND public.is_verified_campus_member()
    THEN contact_email
    ELSE NULL
  END AS contact_email,
  CASE
    WHEN show_contact_email = TRUE AND public.is_verified_campus_member()
    THEN contact_email
    ELSE NULL
  END AS "sellerEmail",
  show_contact_email,
  title,
  description,
  category,
  condition,
  listing_type,
  listing_type AS "listingType",
  price,
  image_url,
  image_url AS "imageURL",
  status,
  created_at,
  created_at AS "createdAt",
  updated_at,
  updated_at AS "updatedAt"
FROM public.items
WHERE
  (status != 'removed' AND public.is_verified_campus_member())
  OR (auth.uid() IS NOT NULL AND seller_id = auth.uid() AND public.is_verified_campus_member())
  OR public.is_admin();


-- ============================================================================
-- 4. EXACT GRANT / REVOKE STRATEGY
-- ============================================================================

REVOKE ALL ON TABLE public.items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.reports FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.public_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.items_marketplace FROM PUBLIC, anon, authenticated;

-- Campus-only view access (authenticated only; no anon)
GRANT SELECT ON public.public_profiles TO authenticated;
GRANT SELECT ON public.items_marketplace TO authenticated;

-- Items: column-scoped SELECT (excluding contact_email) so UPDATE/DELETE WHERE clauses work
GRANT SELECT (
  id, seller_id, seller_name, show_contact_email, title, description,
  category, condition, listing_type, price, image_url, status, created_at, updated_at
) ON TABLE public.items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.items TO authenticated;

-- Profiles: NO direct INSERT or DELETE for authenticated
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;

-- Reports: NO DELETE for authenticated or anon
GRANT SELECT, INSERT, UPDATE ON TABLE public.reports TO authenticated;


-- ============================================================================
-- 5. PROFILE PROVISIONING, DEACTIVATION & SECURITY TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.initialize_profile(student_name TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _uid UUID := auth.uid();
  _email TEXT;
  _verified BOOLEAN := FALSE;
  _profile public.profiles;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to initialize profile.';
  END IF;

  SELECT email, (email_confirmed_at IS NOT NULL)
  INTO _email, _verified
  FROM auth.users
  WHERE id = _uid;

  _email := COALESCE(_email, auth.jwt() ->> 'email');
  IF _email IS NULL THEN
    RAISE EXCEPTION 'Unable to resolve verified email for user %.', _uid;
  END IF;

  PERFORM set_config('app.internal_op', 'initialize_profile', true);

  INSERT INTO public.profiles (id, email, name, role, email_verified, is_active)
  VALUES (
    _uid,
    lower(_email),
    COALESCE(NULLIF(TRIM(student_name), ''), split_part(_email, '@', 1)),
    'student',
    COALESCE(_verified, FALSE),
    TRUE
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      email_verified = EXCLUDED.email_verified,
      name = COALESCE(NULLIF(TRIM(student_name), ''), public.profiles.name),
      updated_at = now()
  RETURNING * INTO _profile;

  PERFORM set_config('app.internal_op', '', true);
  RETURN to_jsonb(_profile);
END;
$$;

REVOKE ALL ON FUNCTION public.initialize_profile(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.initialize_profile(TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.deactivate_own_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _uid UUID := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  PERFORM set_config('app.internal_op', 'deactivate_own_account', true);

  UPDATE public.profiles
  SET is_active = FALSE,
      avatar_url = NULL,
      updated_at = now()
  WHERE id = _uid AND is_active = TRUE;

  UPDATE public.items
  SET status = 'removed',
      show_contact_email = FALSE,
      updated_at = now()
  WHERE seller_id = _uid AND status != 'removed';

  PERFORM set_config('app.internal_op', '', true);
END;
$$;

REVOKE ALL ON FUNCTION public.deactivate_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deactivate_own_account() TO authenticated;

-- SECURITY INVOKER trigger: enforces scoped internal operations and console-owner bootstrap
CREATE OR REPLACE FUNCTION public.protect_profile_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  _is_privileged_role BOOLEAN := (current_user NOT IN ('authenticated', 'anon', 'public'));
  _op TEXT := COALESCE(current_setting('app.internal_op', true), '');
  _is_console_owner BOOLEAN := (
    auth.uid() IS NULL
    AND session_user = current_user
    AND current_user = (SELECT pg_get_userbyid(relowner)::text FROM pg_class WHERE oid = 'public.profiles'::regclass)
    AND pg_trigger_depth() = 1
  );
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT public.is_admin() AND NOT _is_console_owner THEN
      RAISE EXCEPTION 'Access Denied: Only administrators or the direct console owner can modify roles.';
    END IF;
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    IF NOT public.is_admin()
       AND NOT _is_console_owner
       AND NOT (_is_privileged_role AND _op = 'deactivate_own_account' AND NEW.id = auth.uid() AND OLD.is_active = TRUE AND NEW.is_active = FALSE) THEN
      RAISE EXCEPTION 'Access Denied: Students cannot directly modify is_active.';
    END IF;
  END IF;

  IF NEW.email IS DISTINCT FROM OLD.email OR NEW.email_verified IS DISTINCT FROM OLD.email_verified THEN
    IF NOT public.is_admin()
       AND NOT _is_console_owner
       AND NOT (_is_privileged_role AND _op = 'initialize_profile' AND NEW.id = auth.uid()) THEN
      RAISE EXCEPTION 'Access Denied: Email and verification status are managed by authentication.';
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_security ON public.profiles;
CREATE TRIGGER trg_protect_profile_security
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.protect_profile_security();


-- ============================================================================
-- 6. ITEM TRIGGERS (Identity, Timestamps & Explicit State Machine)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.derive_and_protect_seller_identity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _profile_name VARCHAR(100);
  _profile_email VARCHAR(255);
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_verified_campus_member() THEN
      RAISE EXCEPTION 'Forbidden: Active, verified campus profile required before creating listings.';
    END IF;

    SELECT name, email INTO _profile_name, _profile_email
    FROM public.profiles
    WHERE id = auth.uid();

    NEW.seller_id := auth.uid();
    NEW.seller_name := _profile_name;
    NEW.contact_email := _profile_email;
    NEW.status := 'available';
    NEW.created_at := now();
    NEW.updated_at := now();
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.seller_id IS DISTINCT FROM OLD.seller_id THEN
      RAISE EXCEPTION 'Forbidden: Item ownership (seller_id) cannot be transferred.';
    END IF;
    IF NEW.seller_name IS DISTINCT FROM OLD.seller_name THEN
      RAISE EXCEPTION 'Forbidden: Seller name cannot be altered.';
    END IF;

    SELECT email INTO _profile_email FROM public.profiles WHERE id = OLD.seller_id;
    NEW.contact_email := _profile_email;
    NEW.created_at := OLD.created_at;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_derive_and_protect_seller_identity ON public.items;
CREATE TRIGGER trg_derive_and_protect_seller_identity
BEFORE INSERT OR UPDATE ON public.items
FOR EACH ROW
EXECUTE FUNCTION public.derive_and_protect_seller_identity();

-- SECURITY INVOKER trigger: scoped deactivation + explicit state machine
CREATE OR REPLACE FUNCTION public.enforce_item_status_transitions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public, pg_temp
AS $$
DECLARE
  _is_privileged_role BOOLEAN := (current_user NOT IN ('authenticated', 'anon', 'public'));
  _op TEXT := COALESCE(current_setting('app.internal_op', true), '');
BEGIN
  IF NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    NEW.created_at := OLD.created_at;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'removed' THEN
      IF NOT public.is_admin()
         AND NOT (_is_privileged_role AND _op = 'deactivate_own_account' AND NEW.seller_id = auth.uid()) THEN
        RAISE EXCEPTION 'Forbidden: Only administrators can mark an item as removed.';
      END IF;
    ELSIF OLD.status = 'removed' THEN
      IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Forbidden: Students cannot restore an item removed by administrators.';
      END IF;
      IF NEW.status != 'available' THEN
        RAISE EXCEPTION 'Invalid Admin Transition: Removed items can only be restored to available status.';
      END IF;
    ELSE
      IF OLD.status = 'available' AND NEW.status NOT IN ('sold', 'donated', 'exchanged') THEN
        RAISE EXCEPTION 'Invalid Transition: Available items can only transition to sold, donated, or exchanged.';
      END IF;
      IF OLD.status IN ('sold', 'donated', 'exchanged') AND NEW.status != 'available' THEN
        RAISE EXCEPTION 'Invalid Transition: A % item must return to available before switching status.', OLD.status;
      END IF;
    END IF;
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_item_status_transitions ON public.items;
CREATE TRIGGER trg_enforce_item_status_transitions
BEFORE UPDATE ON public.items
FOR EACH ROW
EXECUTE FUNCTION public.enforce_item_status_transitions();


-- ============================================================================
-- 7. REPORT INTEGRITY & NON-DELETABILITY TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.validate_and_snapshot_report()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _item_title VARCHAR(120);
  _seller_id UUID;
BEGIN
  IF NOT public.is_verified_campus_member() THEN
    RAISE EXCEPTION 'Forbidden: Active, verified campus profile required to submit a report.';
  END IF;

  SELECT title, seller_id INTO _item_title, _seller_id
  FROM public.items
  WHERE id = NEW.item_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid report: Target item does not exist.';
  END IF;

  IF _seller_id = auth.uid() THEN
    RAISE EXCEPTION 'Invalid operation: You cannot report your own listing.';
  END IF;

  NEW.details := COALESCE(TRIM(NEW.details), '');
  IF char_length(NEW.details) > 500 THEN
    RAISE EXCEPTION 'Invalid report: Details must be 500 characters or fewer.';
  END IF;

  NEW.item_title_snapshot := _item_title;
  NEW.reported_seller_id  := _seller_id;
  NEW.reporter_id         := auth.uid();
  NEW.status              := 'pending';
  NEW.admin_notes         := '';
  NEW.created_at          := now();
  NEW.updated_at          := now();

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_and_snapshot_report ON public.reports;
CREATE TRIGGER trg_validate_and_snapshot_report
BEFORE INSERT ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.validate_and_snapshot_report();

CREATE OR REPLACE FUNCTION public.protect_report_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Only administrators can update reports.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id OR
     NEW.item_id IS DISTINCT FROM OLD.item_id OR
     NEW.item_title_snapshot IS DISTINCT FROM OLD.item_title_snapshot OR
     NEW.reported_seller_id IS DISTINCT FROM OLD.reported_seller_id OR
     NEW.reporter_id IS DISTINCT FROM OLD.reporter_id OR
     NEW.reason IS DISTINCT FROM OLD.reason OR
     NEW.details IS DISTINCT FROM OLD.details OR
     NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Forbidden: Original report submission data is immutable.';
  END IF;

  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_report_integrity ON public.reports;
CREATE TRIGGER trg_protect_report_integrity
BEFORE UPDATE ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.protect_report_integrity();

CREATE OR REPLACE FUNCTION public.prevent_report_deletion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  RAISE EXCEPTION 'Immutable Audit Trail: Reports cannot be deleted through the application.';
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_report_deletion ON public.reports;
CREATE TRIGGER trg_prevent_report_deletion
BEFORE DELETE ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.prevent_report_deletion();


-- ============================================================================
-- 8. ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Profiles (No direct INSERT or DELETE policies)
DROP POLICY IF EXISTS "profiles_insert_self" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_self_or_admin"
ON public.profiles FOR SELECT
USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin"
ON public.profiles FOR UPDATE
USING ((auth.uid() = id AND public.is_active_user()) OR public.is_admin());

-- Items (Writes require verified campus member or admin)
DROP POLICY IF EXISTS "items_insert_owner" ON public.items;
CREATE POLICY "items_insert_owner"
ON public.items FOR INSERT
WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = seller_id AND public.is_verified_campus_member());

DROP POLICY IF EXISTS "items_update_owner_or_admin" ON public.items;
CREATE POLICY "items_update_owner_or_admin"
ON public.items FOR UPDATE
USING ((auth.uid() = seller_id AND public.is_verified_campus_member()) OR public.is_admin());

DROP POLICY IF EXISTS "items_delete_owner_or_admin" ON public.items;
CREATE POLICY "items_delete_owner_or_admin"
ON public.items FOR DELETE
USING ((auth.uid() = seller_id AND public.is_verified_campus_member()) OR public.is_admin());

-- Reports (Writes & reporter reads require verified campus member; no DELETE policy)
DROP POLICY IF EXISTS "reports_select_admin_or_reporter" ON public.reports;
CREATE POLICY "reports_select_admin_or_reporter"
ON public.reports FOR SELECT
USING (public.is_admin() OR (auth.uid() = reporter_id AND public.is_verified_campus_member()));

DROP POLICY IF EXISTS "reports_insert_authenticated" ON public.reports;
CREATE POLICY "reports_insert_authenticated"
ON public.reports FOR INSERT
WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = reporter_id AND public.is_verified_campus_member());

DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
CREATE POLICY "reports_update_admin_only"
ON public.reports FOR UPDATE
USING (public.is_admin());


-- ============================================================================
-- 9. STORAGE POLICIES (item-images — Non-Overwriting Bucket Creation)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'item-images',
  'item-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "item_images_public_read" ON storage.objects;
CREATE POLICY "item_images_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'item-images');

DROP POLICY IF EXISTS "item_images_user_upload" ON storage.objects;
CREATE POLICY "item_images_user_upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'item-images'
  AND auth.role() = 'authenticated'
  AND public.is_verified_campus_member()
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND LOWER(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
);

DROP POLICY IF EXISTS "item_images_user_update" ON storage.objects;
CREATE POLICY "item_images_user_update"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'item-images'
  AND (((storage.foldername(name))[1] = auth.uid()::text AND public.is_verified_campus_member()) OR public.is_admin())
)
WITH CHECK (
  bucket_id = 'item-images'
  AND (((storage.foldername(name))[1] = auth.uid()::text AND public.is_verified_campus_member()) OR public.is_admin())
  AND LOWER(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'webp')
);

DROP POLICY IF EXISTS "item_images_delete" ON storage.objects;
CREATE POLICY "item_images_delete"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'item-images'
  AND (((storage.foldername(name))[1] = auth.uid()::text AND public.is_verified_campus_member()) OR public.is_admin())
);

COMMIT;