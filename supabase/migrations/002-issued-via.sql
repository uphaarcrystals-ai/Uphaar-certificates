-- Migration 002: issued-via fields on batches
-- Run this in the Supabase SQL editor after 001-fix-mint-token.sql.
-- Safe to re-run.

alter table batches
  add column if not exists issued_via_name text,
  add column if not exists issued_via_logo text;
