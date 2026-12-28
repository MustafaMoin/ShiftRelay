-- ShiftRelay AI v1.0 — Relational Schema (SQLite / libSQL)
-- Enables foreign keys and enforces tenant isolation & immutable event history.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  industry TEXT NOT NULL DEFAULT 'hospitality',
  default_locale TEXT NOT NULL DEFAULT 'en' CHECK (default_locale IN ('en', 'vi')),
  plan_tier TEXT NOT NULL DEFAULT 'pilot' CHECK (plan_tier IN ('starter', 'professional', 'enterprise', 'pilot')),
  data_retention_days INTEGER NOT NULL DEFAULT 90,
  allow_external_ai INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  address TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_locations_org ON locations(org_id);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  display_alias TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'vi')),
  is_platform_admin INTEGER NOT NULL DEFAULT 0,
  email_verified_at TEXT,
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_secret_enc TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled', 'deleted')),
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS memberships (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'trainer', 'trainee')),
  department TEXT NOT NULL DEFAULT 'Front Desk',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'invited')),
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  UNIQUE(org_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_user ON memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_memberships_org ON memberships(org_id);

CREATE TABLE IF NOT EXISTS invitations (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  location_id TEXT REFERENCES locations(id) ON DELETE SET NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'trainer', 'trainee')),
  department TEXT NOT NULL DEFAULT 'Front Desk',
  token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  accepted_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_invitations_org ON invitations(org_id);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  org_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
  token_hash TEXT NOT NULL UNIQUE,
  ip_hash TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_user ON auth_sessions(user_id);

CREATE TABLE IF NOT EXISTS auth_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('email_verify', 'password_reset')),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Front Desk',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(org_id, code)
);
CREATE INDEX IF NOT EXISTS idx_policies_org ON policies(org_id);

CREATE TABLE IF NOT EXISTS policy_versions (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'review', 'published', 'archived')),
  source_type TEXT NOT NULL CHECK (source_type IN ('manual', 'paste', 'txt', 'md', 'pdf', 'docx')),
  source_filename TEXT,
  raw_text TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  locale_review_status TEXT NOT NULL DEFAULT 'draft_vi' CHECK (locale_review_status IN ('reviewed', 'draft_vi')),
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  UNIQUE(policy_id, version_number)
);
CREATE INDEX IF NOT EXISTS idx_policy_versions_policy ON policy_versions(policy_id);
CREATE INDEX IF NOT EXISTS idx_policy_versions_org ON policy_versions(org_id);

CREATE TABLE IF NOT EXISTS policy_sections (
  id TEXT PRIMARY KEY,
  policy_version_id TEXT NOT NULL REFERENCES policy_versions(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  rule_code TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_vi TEXT NOT NULL,
  source_span_start INTEGER NOT NULL DEFAULT 0,
  source_span_end INTEGER NOT NULL DEFAULT 0,
  required_check TEXT,
  severity TEXT NOT NULL DEFAULT 'standard' CHECK (severity IN ('critical', 'standard', 'guidance')),
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_policy_sections_version ON policy_sections(policy_version_id);

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  industry TEXT NOT NULL DEFAULT 'hospitality',
  difficulty TEXT NOT NULL DEFAULT 'standard' CHECK (difficulty IN ('intro', 'standard', 'advanced')),
  guest_name TEXT NOT NULL,
  location_label TEXT NOT NULL,
  scene_image TEXT NOT NULL DEFAULT '/images/lobby.png',
  simulated_time TEXT NOT NULL DEFAULT '22:14',
  is_flagship INTEGER NOT NULL DEFAULT 0,
  is_system_template INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft', 'archived')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(org_id, slug)
);
CREATE INDEX IF NOT EXISTS idx_scenarios_org ON scenarios(org_id);

CREATE TABLE IF NOT EXISTS scenario_versions (
  id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_vi TEXT NOT NULL,
  stakes_en TEXT NOT NULL,
  stakes_vi TEXT NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 3,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  graph_json TEXT NOT NULL,
  guest_persona_json TEXT NOT NULL,
  rubric_json TEXT NOT NULL,
  booking_fixtures_json TEXT NOT NULL DEFAULT '[]',
  hidden_facts_json TEXT NOT NULL DEFAULT '[]',
  learning_objectives_json TEXT NOT NULL DEFAULT '[]',
  published_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  published_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(scenario_id, version_number)
);
CREATE INDEX IF NOT EXISTS idx_scenario_versions_scenario ON scenario_versions(scenario_id);

CREATE TABLE IF NOT EXISTS training_programs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  description_en TEXT NOT NULL DEFAULT '',
  description_vi TEXT NOT NULL DEFAULT '',
  scenario_ids_json TEXT NOT NULL DEFAULT '[]',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  scenario_id TEXT NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  scenario_version_id TEXT NOT NULL REFERENCES scenario_versions(id) ON DELETE CASCADE,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  assigned_to_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_by_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  program_id TEXT REFERENCES training_programs(id) ON DELETE SET NULL,
  due_at TEXT,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'in_progress', 'completed', 'overdue')),
  is_transfer_case INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_assignments_org ON assignments(org_id);
CREATE INDEX IF NOT EXISTS idx_assignments_user ON assignments(assigned_to_user_id);

CREATE TABLE IF NOT EXISTS simulation_sessions (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assignment_id TEXT REFERENCES assignments(id) ON DELETE SET NULL,
  scenario_id TEXT NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  scenario_version_id TEXT NOT NULL REFERENCES scenario_versions(id) ON DELETE CASCADE,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  variant_key TEXT NOT NULL DEFAULT 'standard',
  locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'vi')),
  service_mode TEXT NOT NULL DEFAULT 'scripted' CHECK (service_mode IN ('live_ai', 'scripted', 'degraded', 'unavailable')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
  active_attempt_id TEXT,
  is_demo_session INTEGER NOT NULL DEFAULT 0,
  is_synthetic INTEGER NOT NULL DEFAULT 1,
  current_owner_role TEXT NOT NULL DEFAULT 'trainee' CHECK (current_owner_role IN ('trainee', 'supervisor')),
  active_handoff_id TEXT,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  last_activity_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_org ON simulation_sessions(org_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON simulation_sessions(user_id);

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  take_number INTEGER NOT NULL,
  parent_attempt_id TEXT REFERENCES attempts(id) ON DELETE SET NULL,
  fork_event_id TEXT,
  fork_decision_index INTEGER,
  scenario_version_id TEXT NOT NULL REFERENCES scenario_versions(id) ON DELETE CASCADE,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  rubric_json TEXT NOT NULL,
  initial_state_json TEXT NOT NULL,
  current_state_json TEXT NOT NULL,
  current_node_id TEXT NOT NULL,
  checkpoint_number INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'abandoned')),
  outcome_code TEXT,
  outcome_label_en TEXT,
  outcome_label_vi TEXT,
  total_score INTEGER,
  max_score INTEGER NOT NULL DEFAULT 100,
  review_required INTEGER NOT NULL DEFAULT 0,
  review_flag_reason TEXT,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL,
  completed_at TEXT,
  UNIQUE(session_id, take_number)
);
CREATE INDEX IF NOT EXISTS idx_attempts_session ON attempts(session_id);
CREATE INDEX IF NOT EXISTS idx_attempts_org ON attempts(org_id);

CREATE TABLE IF NOT EXISTS attempt_events (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  client_action_id TEXT,
  actor_role TEXT NOT NULL CHECK (actor_role IN ('guest', 'trainee', 'supervisor', 'system')),
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  node_id TEXT NOT NULL,
  checkpoint_number INTEGER NOT NULL,
  action_key TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  text_en TEXT NOT NULL,
  text_vi TEXT NOT NULL,
  speaker_label TEXT NOT NULL DEFAULT '',
  evidence_json TEXT NOT NULL DEFAULT '{}',
  policy_rule_ref TEXT,
  ai_provider TEXT NOT NULL DEFAULT 'scripted',
  ai_confidence REAL,
  state_snapshot_json TEXT NOT NULL,
  score_delta INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(attempt_id, seq)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_attempt_events_idempotency
  ON attempt_events(attempt_id, client_action_id)
  WHERE client_action_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_attempt_events_attempt ON attempt_events(attempt_id);

CREATE TABLE IF NOT EXISTS booking_fixtures (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  scenario_version_id TEXT REFERENCES scenario_versions(id) ON DELETE CASCADE,
  reference_code TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  check_in_label TEXT NOT NULL,
  check_out_label TEXT NOT NULL,
  nights INTEGER NOT NULL,
  channel TEXT NOT NULL,
  payment_status TEXT NOT NULL,
  available_room TEXT,
  room_rate_note TEXT NOT NULL DEFAULT '',
  is_matchable INTEGER NOT NULL DEFAULT 1,
  extra_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_booking_fixtures_org ON booking_fixtures(org_id);

CREATE TABLE IF NOT EXISTS evaluations (
  id TEXT PRIMARY KEY,
  attempt_id TEXT NOT NULL UNIQUE REFERENCES attempts(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  policy_version_id TEXT REFERENCES policy_versions(id) ON DELETE SET NULL,
  total_score INTEGER NOT NULL,
  max_score INTEGER NOT NULL,
  review_required INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'auto' CHECK (status IN ('auto', 'approved', 'overridden')),
  approved_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  approved_at TEXT,
  summary_en TEXT NOT NULL,
  summary_vi TEXT NOT NULL,
  override_reason TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evaluation_categories (
  id TEXT PRIMARY KEY,
  evaluation_id TEXT NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  category_key TEXT NOT NULL,
  label_en TEXT NOT NULL,
  label_vi TEXT NOT NULL,
  earned_points INTEGER NOT NULL,
  max_points INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('met', 'partial', 'missed', 'flagged')),
  rule_code TEXT,
  evidence_event_seq INTEGER,
  evidence_quote TEXT,
  explanation_en TEXT NOT NULL,
  explanation_vi TEXT NOT NULL,
  recommended_response_en TEXT NOT NULL,
  recommended_response_vi TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_eval_categories_eval ON evaluation_categories(evaluation_id);

CREATE TABLE IF NOT EXISTS supervisor_handoffs (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL REFERENCES simulation_sessions(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  requested_by_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  assigned_supervisor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'coaching', 'returned', 'declined', 'closed')),
  mode TEXT NOT NULL DEFAULT 'scripted_solo' CHECK (mode IN ('live_human', 'scripted_solo')),
  known_facts_json TEXT NOT NULL DEFAULT '[]',
  missing_checks_json TEXT NOT NULL DEFAULT '[]',
  applicable_rule_code TEXT NOT NULL DEFAULT '§4.2',
  trainee_request_note TEXT NOT NULL DEFAULT '',
  next_update_time TEXT,
  supervisor_guidance TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  requested_at TEXT NOT NULL,
  accepted_at TEXT,
  returned_at TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_handoffs_org ON supervisor_handoffs(org_id);
CREATE INDEX IF NOT EXISTS idx_handoffs_session ON supervisor_handoffs(session_id);

CREATE TABLE IF NOT EXISTS handoff_messages (
  id TEXT PRIMARY KEY,
  handoff_id TEXT NOT NULL REFERENCES supervisor_handoffs(id) ON DELETE CASCADE,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  sender_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('trainee', 'supervisor', 'system')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(handoff_id, seq)
);

CREATE TABLE IF NOT EXISTS coaching_notes (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  evaluation_id TEXT REFERENCES evaluations(id) ON DELETE SET NULL,
  author_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  note_type TEXT NOT NULL CHECK (note_type IN ('feedback', 'override', 'approval', 'reassignment')),
  body TEXT NOT NULL,
  previous_score INTEGER,
  new_score INTEGER,
  reason TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_coaching_notes_attempt ON coaching_notes(attempt_id);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_vi TEXT NOT NULL,
  link_href TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

CREATE TABLE IF NOT EXISTS consent_records (
  id TEXT PRIMARY KEY,
  org_id TEXT REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES simulation_sessions(id) ON DELETE CASCADE,
  consent_type TEXT NOT NULL CHECK (consent_type IN ('microphone', 'recording', 'external_ai', 'transcript_storage', 'pilot_contact')),
  granted INTEGER NOT NULL,
  policy_version TEXT NOT NULL DEFAULT '1.0',
  recorded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS usage_records (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  session_id TEXT REFERENCES simulation_sessions(id) ON DELETE SET NULL,
  provider TEXT NOT NULL,
  service_type TEXT NOT NULL CHECK (service_type IN ('ai_turn', 'stt_min', 'tts_char', 'storage', 'rtc_min')),
  units REAL NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0,
  idempotency_key TEXT UNIQUE,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_usage_org ON usage_records(org_id);

CREATE TABLE IF NOT EXISTS pilot_requests (
  id TEXT PRIMARY KEY,
  organization_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  property_count INTEGER NOT NULL DEFAULT 1,
  employee_count INTEGER NOT NULL DEFAULT 10,
  city TEXT NOT NULL DEFAULT 'Ho Chi Minh City',
  plan_interest TEXT NOT NULL DEFAULT 'starter',
  notes TEXT NOT NULL DEFAULT '',
  consent_given INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL UNIQUE REFERENCES organizations(id) ON DELETE CASCADE,
  plan_tier TEXT NOT NULL CHECK (plan_tier IN ('starter', 'professional', 'enterprise', 'pilot')),
  status TEXT NOT NULL CHECK (status IN ('trialing', 'active', 'past_due', 'sandbox')),
  seat_limit INTEGER NOT NULL,
  session_limit INTEGER NOT NULL,
  monthly_price_usd INTEGER NOT NULL,
  current_period_end TEXT NOT NULL,
  sandbox_mode INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  org_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  request_id TEXT NOT NULL DEFAULT '',
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_logs(org_id);

CREATE TABLE IF NOT EXISTS deletion_requests (
  id TEXT PRIMARY KEY,
  org_id TEXT REFERENCES organizations(id) ON DELETE SET NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL CHECK (scope IN ('account', 'transcripts', 'all_personal')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  note TEXT NOT NULL DEFAULT '',
  requested_at TEXT NOT NULL,
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS email_outbox (
  id TEXT PRIMARY KEY,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_preview TEXT NOT NULL,
  action_url TEXT,
  created_at TEXT NOT NULL
);
