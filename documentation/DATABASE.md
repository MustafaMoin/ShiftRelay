# DATABASE SCHEMA & ERD

Local development and default Docker runtime use **libSQL / SQLite** (`database/migrations/0001_init.sql`) with `PRAGMA foreign_keys = ON`. A production-ready **PostgreSQL 16** migration with Row-Level Security policies is provided in `database/migrations/postgres/0001_init.pg.sql`.

```mermaid
erDiagram
  organizations ||--o{ locations : has
  organizations ||--o{ memberships : scopes
  users ||--o{ memberships : holds
  organizations ||--o{ policies : owns
  policies ||--o{ policy_versions : versions
  policy_versions ||--o{ policy_sections : defines
  organizations ||--o{ scenarios : owns
  scenarios ||--o{ scenario_versions : versions
  policy_versions ||--o{ scenario_versions : pins
  organizations ||--o{ simulation_sessions : isolates
  simulation_sessions ||--o{ attempts : tracks
  attempts ||--o{ attempts : forks_from
  attempts ||--o{ attempt_events : records_immutably
  attempts ||--|| evaluations : produces
  evaluations ||--o{ evaluation_categories : breaks_down
  simulation_sessions ||--o{ supervisor_handoffs : escalates
  supervisor_handoffs ||--o{ handoff_messages : logs
  evaluations ||--o{ coaching_notes : audits
  organizations ||--o{ usage_records : meters
  organizations ||--o{ audit_logs : tracks
```

## Integrity Guarantees
- **Tenant Isolation:** Every business table includes `org_id` with `ON DELETE CASCADE` and every query filters by authenticated `activeOrgId`.
- **Idempotency:** `idx_attempt_events_idempotency` enforces uniqueness on `(attempt_id, client_action_id)`. `usage_records.idempotency_key` prevents double-billing on retries.
- **Immutability:** `attempt_events` append strictly by monotonic `seq`. Forking copies only events with `seq < targetSeq` into a new `attempts` row linked by `parent_attempt_id` and `fork_event_id`.
- **Policy Pinning:** `simulation_sessions.policy_version_id` and `attempts.policy_version_id` remain unchanged when newer policy versions are published.
