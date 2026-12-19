# LearnNova V10 checkpoint

Branch learnnova-v10 starts at verified V9 a55b087. Run git log -1 --oneline on this branch for the latest local checkpoint. Leave the unrelated untracked tatus untouched.

## Phase 1 update after fa8f435

Kasturi College, Nepal, BIT first semester. See V10-MISSING.md and V10-REGISTRY.json. Run node tests/registry.mjs --check. Project source scan found four operational manuals and one distinct academic PDF with an identical ignored copy. Compiled outputs and dependencies excluded. All five course pages now include an optional draft syllabus and ungraded checks. 33 tests, build, visual, browser and portal suites passed locally. No hosted writes.

## Phase 0 and initial phase 1

React/Vite supplies the student and staff routes. src/curriculum.js generates positional IDs used by progress, practice and the labs. Never reorder those arrays. src/learningResources.js associates 14 labs with lessons. The five subjects have 39 introductions plus four separate foundation lessons. The lesson record supplies one keyed question and one paper exercise, not a validated question bank. Two past-paper links are indexes. backend/suk.js uses authenticated Supabase requests, database reservations and an external provider. See STAGING.md for open security gates.

V10-MATRIX.md maps 37 candidate units from pages 12–23 to the local catalog. Six mapping tests passed. Rebuild with node tests/academic-audit.mjs, verify with node tests/academic-audit.mjs --check and run node --test tests/coverage-v10.test.js. No database changes.

### Evidence still required

- Verify the edition and adoption date of the supplied Purbanchal BIT scan. OCR is noisy. Obtain approved texts, teacher materials with permission, assessment weights, rubrics and marked past papers. No private uploads accessed.
- C pages 21–23 list 11 units and exercises numbered through 50. The lab heading appears to say BCA104CO. Treat these exercises as supplementary only per user direction. Tracing loops, arrays and pointers cannot assess arbitrary programs. Keep simulations explicit until an isolated runner is approved.
- Mathematics page 15 puts matrices first. Multiple integrals is a retained extra. The local 28-page paper collection has substantive extracted text on pages 17–18 only. Verify scans, dates, worked solutions and question families manually. Formula rendering does not validate answers.
- IT pages 12–14 describe nine units and seven lab areas. Audit Windows, DOS, documents, spreadsheets, presentations, communication and hardware separately. Storage overlaps it-2. The trends lesson title is misleading for this edition. No direct hardware unit.
- Society and ethics pages 19–20 need comparative theory and case rubrics beyond one privacy scenario. Communication pages 17–18 need observed speaking, reading and genre-specific writing rubrics beyond a rewriting activity.
- Project I on page 24 is a separate course outside the five requested subjects. Confirm scope before adding it.
