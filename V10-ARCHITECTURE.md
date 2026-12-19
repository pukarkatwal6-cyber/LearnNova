# V10 architecture and release gates

## Current local implementation

The review below records the earlier baseline. See V10-PROGRESS.md for verification. The two optional SQL files are separate from the staging installer. No flag is enabled by default.

- database/v10-curriculum.sql uses immutable per-group subject documents. The group supplies institution, program and semester. Each revision embeds one ordered list of lesson paths from unit through concept. The subject name identifies the stream, the integer revision identifies successive snapshots, and the editorial version is a label. The group lock serializes transitions. Staff open a revision, edit a copy and save a new draft. The author submits it. A different scoped administrator records approval evidence. Publishing retires the active snapshot within the same transaction. Republishing a retired revision restores it. Students request a filtered projection from Courses. Review remains human, including checking visible text for inadvertent answers. The curriculum migration now also derives normalized hierarchy, lesson and assessment records on insert. Extension to shared program editions and prerequisite graphs remains open.
- src/questions.js registers four supplementary families per subject. src/attempts.js and database/v10-practice.sql reconstruct personal practice state by subject, generator revision, family, level and seed. An attempt UUID deduplicates replays. Latest client time wins per seed, so clock skew can affect scheduling. Unresolved mistakes suggest review after one day, three solved seeds extend the interval to seven days, otherwise three days. Reflections carry no score. These intervals are provisional heuristics. Account-scoped local storage is plaintext and subject to browser limits. Only signed-in personal practice can sync. The V9 progress path and IDs are unchanged.

## Capability and workflow review

This is a code and synthetic-browser assessment. No human usability or academic approval is implied.

| Perspective | Observed behavior and gap | Required evidence |
|---|---|---|
| Beginner | Course guide links existing lessons, including several lessons per source unit. One keyed check cannot identify prerequisite gaps. | Reviewed dependency graph, diagnostic routing, bypass and return tests for each subject |
| Independent learner | Paper practice and revision exist. Five supplementary families generate finite variations. A wrong numeric answer offers a hint and a session retry. | Unseen transfer problems, independent validation and delayed review before any mastery claim |
| Examination candidate | Existing timed practice draws from the lesson bank. Reference links are discovery aids. | Verified paper provenance, blueprint, duration, weighting, rubrics and accommodations |
| Mobile and intermittent access | Four viewport widths tested. Draft and practice state can disappear on navigation. | Keyboard, screen reader, interrupted edits, offline recovery and account-switch tests on low-cost devices |
| Teacher | Existing Materials manages subjects, chapters and private resources. Local studio supports structured lessons with stable IDs, validation and file exchange. | Scoped review queue, change comparison, corrections, feedback and bulk workflows without duplicate entry |
| Institution administrator | Existing academic setup uses institution, program, semester and group. | Bind approved versions to batches, resolve conflicts and verify tenant boundaries |
| Super Admin | Existing platform settings, audit and usage controls. | Audited exceptional actions, retention controls, restore evidence and independent authorization tests |

## Working interfaces

Courses → subject → Syllabus guide opens source-linked checks. Supplementary practice routes by subject to a task factory in src/practiceEngine.js. A numeric task supplies prompt, value, hint and solution. A reflective task supplies prompt, criteria and an example. No arbitrary code execution, essay score or mastery write. Tests cover generated operands and parsing, not all valid equivalent expressions. The present family selection is static. Replace it with reviewed problem-family bindings before broader rollout.

Staff → Materials → select one authorized group → Curriculum draft studio. Enter level, version, academic year, language, subject, source and rights, add lessons, validate and download before switching screens. Import the same format in the same group, correct fields and validate again. Only structural review is automated. IDs are preserved on correction. JSON files are plaintext, so exclude personal data. Local group checks prevent accidental mismatch and cannot authorize publication. A draft is limited to 100 lessons and 256 KB. A PDF is reference material, never executable input.

Keep the subject editor data-driven. The proposed lesson runtime resolves a versioned node to an ordered set of registered engines. Each engine validates a typed payload, renders an accessible activity, accepts a bounded response and returns evidence including family, revision, attempt and feedback. Separate objective grading from rubric review. Unsupported engines block publication. A new standard course should only need data. A new simulator requires reviewed code and isolation tests.

## Additive migration proposal, no SQL applied

1. Reuse ln_institutions, ln_programs, ln_semesters, ln_groups, ln_subjects, ln_chapters and ln_resources. V9 campus already removes the BIT-only program check. Preserve auth.users, student_progress, roles, Storage paths and historical lesson keys.
2. Add curriculum_versions keyed by UUID with institution and program composite reference, level, edition, academic year, language, grading and exam scheme. Make institution, program and edition identity unique within level and year. Add group_versions with composite tenant and program foreign keys, semester and effective range. Reject overlapping active assignments.
3. Add revision-scoped subject definitions with compulsory or elective status and theory and practical weights. Model unit, topic, subtopic, concept and lesson as typed nodes with parent, sibling order, stable logical ID and immutable revision ID. Constrain parent and child to the same tenant and version. Reject cycles and invalid parent types. Map old lesson IDs explicitly. Never infer history from display order.
4. Separate resource provenance, licenses, review events, prerequisite edges, engine bindings, families, generated instances, assessments, rubric criteria and revision records. Require checksums and explicit rights review before publication. Maintain draft, in-review, approved, published and retired states. Corrections fork a revision. Publication must atomically pin a cohort to a reviewed revision.
5. Store attempts and mistake events separately from derived mastery. Use unique student submission IDs for retry safety. Keep answer keys outside student-readable relations. Index tenant, version and parent for navigation, group and active version for assignments, learner and revision by attempt time for history.
6. Enable RLS before grants. Test default denial for anonymous and unrelated tenants. Students read assigned published content and their own evidence only. Teachers edit drafts within assigned groups. Institution administrators can approve in scope. Audit privileged Super Admin changes. Enforce scope in database policies and restricted functions independent of JSON fields. Test direct requests, suspended membership, stale assignments, forged tenant IDs and Storage paths.
7. Rehearse in an isolated synthetic database. Compare identities, membership, row counts, progress digests, Storage manifest and policy behavior. Before a remote migration require approval, a restorable backup and a separate restore target. Roll back by disabling new readers and switching the active cohort pointer to the prior revision. Preserve attempts and revisions. No destructive rollback.

## Roadmap and acceptance

- P0, phases 0–2. Confirm sources and rights, map every verified family to a source page and reviewer, close all unclassified gaps, rehearse version coexistence and restore. Security gates apply before hosted use.
- P1, phases 3–6. Extend the five initial tasks into independently reviewed families. Test reference answers, edge cases, random variants, accessibility and error classification. Require rubric calibration for subjective work and an isolated runner before compiling submissions. Verify missed-item recovery, deduplication after reconnect, no progress loss and cross-account isolation.
- P1, phases 7–9. Keep live AI disabled pending eligibility. Review multilingual terminology. Verify draft import, correction, two-person approval, publish, withdrawal and a synthetic new subject from end to end without source edits. Align mocks to approved blueprints.
- P2, phases 10–12. Rerun all automated suites, both themes and all four roles on a fresh staging build. Require zero unexpected authorization successes and no page overflow. Verify backup age and restoration against approved objectives, including private files. Conduct consented human testing for each role. Replace manuals with verified screenshots and review all limitations before release.

No hosted password rotation, cloud restore, new services, production deployment or remote migration is authorized by this proposal. Follow STAGING.md for incident response. Current open risks include exposed staging credentials, outstanding session revocation, provider eligibility, shared burst controls, hosted backup coverage and distribution rights for the existing public paper PDF.
