# V9 implementation checklist and route inventory

The original light reference, written midnight theme and follow-up requirements guide the implementation.

- [x] main.jsx Root, RenderBoundary, session restore, access checks, App, hash routes #/study, #/admin and #/super-admin. Replace app-shell, sidebar, topbar, standalone staff wrapper with shared navigation, search, motion, theme, mobile menu, loading, toast and dialog.
- [x] Dashboard.jsx Home, resume, subject cards, progress, institution chooser, profile, announcement shortcut and support. StudyDesk.jsx Study desk, planner, CourseList, stats. Courses → subject → lesson (understand, explore, worked example, try it, on paper) → lab or next lesson.
- [x] LabLibrary.jsx videos and related links, Labs.jsx matrix, polar, vector, curves, loops, arrays, pointers, computer, database, network, ethics and writing. Notebook and PaperQuestion, Exam modes and results, Revision, Planner, StudyResources.jsx past papers/PDF and FormulaLibrary. Keep printing, KaTeX and external resources functional.
- [x] Account.jsx sign-in, signup, confirmation, cloud save/restore, guest import and logout. Settings name, theme, language, export and reset. Tutor.jsx question, scanner via Materials, sources, MathText, errors and waiting.
- [x] Campus.jsx student groups, verification, membership, Notifications, News, Materials, ScanDetails. AcademicSetup programs → semesters → groups. Staff Management overview, Reports, ExportReport, Students, Materials, Announcements, InstitutionDashboard Academics, TeacherDashboard assignments, PlatformDashboard Academics, Directory, Access, System & AI, usage, Audit log. Preserve portalFor, role-specific tabs and database restrictions.
- [x] Private photo upload, preview, replace, remove, fallback and authenticated display. Program and semester filtering based on authorized group rows.
- [x] Consolidate visual rules across style.css, academic.css, account.css, resources.css, campus.css, dashboard.css. Retain exercise layouts and print rules. Validate local build, RLS, browser, mobile, dark mode, portals and recovery.

Data sources include curriculum.js, models.js, learningResources.js, formulas.js, equations.js, cloudProgress.js, campusRows.js and supabase.js. Backend report and AI routes keep their authorization and provider controls.


## Local verification

- npm test covers 27 tests including the incremental migration, program foreign keys, private photo access, old role boundaries and Storage policies.
- npm run test:browser checks the guest study workflow and blocked management routes.
- npm run test:portals uses four synthetic identities and a disposable PostgreSQL fixture. Requests to Auth and Storage are simulated. The photo workflow checks upload, preview, replacement, removal and private row cleanup.
- npm run test:visual uses configured staging browser settings with external requests blocked. It covers 390, 768, 1024 and 1440 pixel widths, both themes, reload, keyboard search, menu and dialog dismissal, image alt attributes, study destinations, lessons and labs.
- npm run test:backup and npm run test:recovery passed locally. npm run build succeeded.
- node tests/gallery.mjs indexes browser captures in .v8-check/v9/index.html. Open the file locally to filter the results. The fixtures contain synthetic data.

## Deployment boundary

The incremental database/v9-campus.sql file depends on database/v9.sql and the existing V8 migrations. It has been applied only to temporary local test databases. It is intentionally separate from the staging installer. It lifts the BIT-only group constraint while keeping the institution/program/semester foreign key and adds the private ln-campus bucket. Until approved and applied, new private uploads and non-BIT group creation are unavailable on existing deployments. Existing HTTPS images and the default photograph remain supported.

The built-in library still contains the existing course content. Campus subjects, chapters and enrollment come from scoped database records. No syllabus or completion data has been fabricated. Live email delivery, hosted Storage, paid AI and screen-reader behavior were not tested.
