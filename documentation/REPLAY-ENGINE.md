# REPLAY ENGINE
See `src/modules/replay/service.ts` and `src/components/replay/EvidenceComparison.tsx`. Every fork copies strictly `seq < targetSeq`, restores exact pre-decision `state_snapshot_json`, keeps `parent_attempt_id` intact, prevents future data leakage, and pins `scenario_version_id` and `policy_version_id`.
