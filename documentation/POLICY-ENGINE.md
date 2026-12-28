# POLICY ENGINE
See `src/modules/policy/extractor.ts` and `src/app/api/policies/`. Supports paste, `.txt`, `.md`, unlocked text `.pdf` (≤25 pages), and `.docx` (≤5 MB). Extracts candidate clauses with source spans, detects prompt-injection phrases, isolates content as untrusted data, requires explicit human publication, and preserves historical versions for completed attempts.
