# LearnNova · Midnight Emerald

A personal interactive learning studio for the five BIT Semester I subjects. The curriculum is based on the student's supplied syllabus outline: 39 official units and four extra mathematics foundation lessons. Each unit currently contains an **introductory** original lesson, a worked example, one knowledge check and an original written exercise; detailed subtopic courses and full solutions for authentic past examinations are future work.

## V8 release guides

Start with [isolated staging](STAGING.md), [portal administration](ADMIN.md), [migration checks](V8.md) and [production, AI and recovery](DEPLOYMENT.md). Use Node 24. Run npm run test:portals to exercise the four roles with simulated network services. The production entry point is npm start, serving dist and the authenticated AI and reporting endpoints on a single origin. The optional local backup API described below is for private development only.

## Run in VS Code on Windows

1. Extract the ZIP into a new folder. Open the folder containing **package.json** in VS Code (File → Open Folder).
2. Install Node.js (recommended current LTS, minimum Node 22) and Git if needed.
3. In VS Code Terminal (PowerShell):
   
   ```powershell
   npm install
   npm run dev
   ```
   
   Open the local URL shown, normally http://localhost:5173.
4. To test and make the production frontend:
   
   ```powershell
   npm test
   npm run build
   npm run preview
   ```

## Local Express backend

The core learning tools work entirely in the browser in guest mode. Optional Supabase sign-in and cloud backups can be configured separately. This source also includes an optional local Express API (health, curriculum and individual lesson reads, local progress backup) and can serve the same built frontend:

```powershell
npm run build
npm run api
```

Open http://127.0.0.1:4000. API endpoints: GET /api/health, GET /api/curriculum, GET /api/lessons/math-8, GET /api/progress, PUT /api/progress. The optional API is bound to loopback, is not authenticated and must not be exposed publicly. The frontend saves locally and optionally backs up directly to Supabase. The Express API is separate and not required.

## GitHub

Create a new empty repository named LearnNova. In the extracted project folder:

```powershell
git init
git add .
git commit -m "Initial LearnNova learning studio"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/LearnNova.git
git push -u origin main
```

Replace YOUR-USERNAME with your actual username. Do not commit secrets or local-data.json. For GitHub Pages, the workflow below builds Vite and deploys the static app. Enable Pages → Build and deployment → Source: GitHub Actions. Express cannot run on GitHub Pages. The Supabase client connects to your hosted Supabase project directly.

For Vercel, select Vite, build command npm run build, output directory dist. The Supabase schema and setup instructions are included below.

## Learning and progress

- Five subject areas, four foundations, and 14 live browser simulations (C labs simulate selected behavior, not arbitrary C execution).
- English explanations and concise Nepali support notes.
- Self-paced lesson steps, printed worksheets (browser Print → Save as PDF), knowledge checks, progress/XP, mistake notebook, revision cards, study planner and user-entered past question bank.
- Question indexes are external: https://bitwebsitee.vercel.app/semester/1 and https://www.chautaritimes.com/p/bachelor-level-exam-question-papers.html. Outside the uploaded maths collection, individual authentic papers have not been imported or verified. Questions created by LearnNova are original practice, not old exam papers.
- Local progress is browser-specific; export JSON through Settings. Optional manual authenticated cloud backup is available; handwritten grading and a full C compiler are not implemented. The supplied maths paper collection is included as a PDF; custom questions can be added locally.
- Tests cover curriculum structure and core math/XP logic. Complete browser testing remains recommended.

### Academic design update

The academic edition replaces the promotional home dashboard with a coursework
list, a study desk, a compact progress summary, and a study plan. Labs and video
tutorials are grouped by subject. Existing lesson IDs, practice data, and local
storage keys are unchanged, so updating the interface does not erase progress.

## V5: Maths resources, streamlined learning

- The original 28-page, user-supplied Mathematics I past-question collection is under Exam Practice. Open, download or print the PDF. Questions are not automatically transcribed or solved.
- Math formulas: 91 reference entries covering the eight syllabus units and foundations. Filter by topic, search, print or copy; examples and conditions accompany the formulas.
- The learning tools run entirely in the browser without model credentials or a chatbot.
- The past papers are the user's supplied material and included for personal study. Keep this repository private or remove the PDF before publicly redistributing it unless you have permission to share it. Do not publicly push any secrets or progress files.

## V6: Optional Supabase login and cloud backup

1. In Supabase, select your project. The `database/schema.sql` file creates the `student_progress` table, restricts it to authenticated users, enables row-level security and lets a student access only their own progress. If you already ran that SQL successfully, do not rerun it.
2. Select Connect → Framework → React → Vite. Copy the project URL and **publishable** key (starts with `sb_publishable_`). Do not use a database password, service_role key or secret key in a browser application.
3. In the same folder as `package.json`, copy `.env.example` to `.env.local` and paste your values. Use the exact variable names `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The template contains your supplied project URL. The actual publishable key is not included in the source. PowerShell: `Copy-Item .env.example .env.local`. Open the new file in VS Code to edit.
4. In Supabase Authentication → URL Configuration, set Site URL to `http://localhost:5173/` for local testing, and add that address to Redirect URLs. When publishing, use the exact published site URL and allow both localhost and the published URL as redirect URLs. Keep email confirmation enabled; after creating an account, check your email.
5. Run `npm install` then `npm run dev`. Open the localhost address and select **Account & backup** in the sidebar. Create an account, confirm the email, and sign in.
6. Complete a lesson, then click Save to cloud under Account & backup. In Supabase Table Editor, the user's row should appear in `student_progress`. Sign in on a second browser/device and select Restore from cloud to retrieve it. Saving replaces the previous cloud snapshot, restoring replaces local account progress; no automatic sync or conflict merging is performed.
7. Guest data remains separate and can be explicitly imported if it belongs to you. Each signed-in user has a separate local store. Guest study is always available. A browser without cloud configuration will show Cloud backup not configured.

### GitHub Pages with Supabase
- In your repository Settings → Secrets and variables → Actions → Variables, create repository variables named `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, with the two same values. The included workflow supplies them at build time.
- Vite environment values for the client are embedded in the browser build. Only use the Supabase publishable key. Row-level security, not secrecy of this key, protects progress.
- Add your exact GitHub Pages address to Supabase Authentication → URL Configuration (for example `https://pukarkatwal6-cyber.github.io/LearnNova/` if your repository is named LearnNova). For production set Site URL to that address.
- Before making a repository or website publicly accessible, remove the provided past-paper PDF unless you have permission to redistribute it.
- If deploying from the source on a different host, configure the same public Vite variables and redirect URLs there.
- Real email confirmation and authenticated database writes must be tested using your own Supabase project and account. The included automated tests cover progress validation, separate local stores and simulated database reads/writes, not the live Supabase service.

## V8 local checks

Use Node 24. Run `npm ci` on a fresh checkout, then `npm test`, `npm run build` and `npm run test:browser` with Chrome installed. The browser smoke test runs on loopback and blocks external browser requests. The PostgreSQL fixture runs in memory with simulated Auth and Storage. See [V8 staging and recovery](V8.md) and [portal access checks](ADMIN.md).

Use `.env.example` as a list of names. Preserve existing `.env.local`. Only the two public Supabase values belong in browser configuration. Supply the provider key and bare model ID separately to the API process using ignored `.env.server` or server environment variables. Restart the API after changes.
