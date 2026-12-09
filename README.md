# Crystal People (Lite)

An internal monthly performance check-in workspace for a 20-person team across **Engineering**, **Design**, **Product**, and **Operations**. Managers can track review completion, score team members across Output Quality, Attendance, and Teamwork, run AI consistency checks on draft feedback, and ask plain-English HR questions. Employees can view their dimension averages, an AI 3-month growth summary with concrete coaching tips, and their chronological monthly check-in timeline.

---

## 1. Setup & Environment Variables

### Prerequisites
- **Node.js** `20+` (or `22+`)
- An AI API key: either **Groq (`GROQ_API_KEY`)** using `openai/gpt-oss-120b` or **Google Gemini (`GEMINI_API_KEY`)** using `gemini-4-hydrogen`
- *(Optional)* A **Supabase** project (`NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`). When Supabase credentials are omitted, the Express backend runs out of the box with a persistent local JSON data store (`data/crystal-people.json`) pre-seeded with all 20 employees and 3 months of historical check-ins.

### Environment Variables
Create a `.env` file (or configure secrets in your hosting environment) based on `.env.example`:

```env
# Required for server-side AI features (provide GROQ_API_KEY or GEMINI_API_KEY)
GROQ_API_KEY="your-groq-api-key"
GEMINI_API_KEY="your-gemini-api-key"

# Optional: Connect to Supabase PostgreSQL
NEXT_PUBLIC_SUPABASE_URL="https://your-project-ref.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-anon-key"

# Runtime URL
APP_URL="http://localhost:3000"
```

### Database Setup (Supabase PostgreSQL)
1. Open the **SQL Editor** in your Supabase dashboard.
2. Copy and execute the full script in [`supabase/schema.sql`](./supabase/schema.sql).
3. This creates the `employees` and `reviews` tables with constraints and pre-populates:
   - **20 realistic employees** across Engineering, Design, Product, and Operations.
   - **34 historical reviews** spanning `2026-10`, `2026-11`, and `2026-12` (11 reviewed and 9 pending for the current `2026-12` cycle, with 3-month timelines for 8+ team members).

### Running Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

For production builds:
```bash
npm run build
NODE_ENV=production npm start
```

---

## 2. Architecture Overview & Database Schema

### Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React icons.
- **Backend API**: Express (`server.ts`) mounting Vite in development and serving static assets in production, with all AI and data mutations routed through `/api/*` so `GEMINI_API_KEY` stays strictly server-side.
- **Database**: Supabase PostgreSQL (`@supabase/supabase-js`) when configured, with automatic persistent local storage fallback (`src/server/store.ts`).
- **AI Engine**: Google Gemini (`@google/genai` SDK using `gemini-4-hydrogen` with structured JSON `responseSchema`).

### API Endpoints
- `GET /api/employees` — Lists all 20 team members and the active check-in cycle (`2026-12`).
- `GET /api/reviews?employeeId=...` — Retrieves monthly reviews (all or scoped to an employee).
- `POST /api/reviews` — Validates (`1–5` integers, `YYYY-MM` month, comment length) and upserts a monthly check-in.
- `POST /api/ai/check-review` — Evaluates score–comment consistency and returns structured reasoning, an optional `ai_flag`, and a one-click constructive comment rewrite.
- `POST /api/ai/hr-assistant` — Grounds manager natural-language questions against the live employee & review dataset.
- `POST /api/ai/employee-summary` — Generates an employee's 3-month trajectory summary and 2 actionable improvement tips.

### Database Schema (`supabase/schema.sql`)
- **`employees`**
  - `id` (`uuid`, primary key)
  - `name` (`text`, not null)
  - `role_title` (`text`, not null)
  - `department` (`text`, `Engineering | Design | Product | Operations`)
  - `avatar_initials` (`text`, not null)
- **`reviews`**
  - `id` (`uuid`, primary key)
  - `employee_id` (`uuid`, foreign key -> `employees.id` ON DELETE CASCADE)
  - `review_month` (`text`, `YYYY-MM` format, unique per `(employee_id, review_month)`)
  - `output_quality` (`int`, `1..5`)
  - `attendance` (`int`, `1..5`)
  - `teamwork` (`int`, `1..5`)
  - `comment` (`text`, not null)
  - `ai_flag` (`text`, nullable)
  - `created_at` (`timestamptz`, default `now()`)

---

## 3. Technical Reflection Note

### Why These AI Features Were Chosen
Most HR tools add superficial "AI magic" buttons that rewrite generic praise without addressing real performance management pain points. Crystal People (Lite) focuses on two high-leverage friction points:

1. **Score–Comment Consistency Checking at Authoring Time (`AI Check & Polish`)**:
   Managers often rush monthly reviews—entering a `2/5` score in Attendance or Teamwork while writing *"Great job this month!"* or a two-word note. That creates painful surprises for employees during compensation or promotion cycles and leaves no actionable path forward. By validating numeric scores against written sentiment *before* submission and offering a one-click constructive rewrite, AI acts as a calibration guardrail rather than a vanity writer.
2. **Grounded Team Q&A & Multi-Month Trajectory Coaching (`Ask HR AI` & `3-Month Growth Summary`)**:
   Instead of requiring managers to export CSVs to answer operational questions (*"Who hasn't been reviewed this month?"* or *"Who needs teamwork coaching?"*), the HR Assistant queries the structured review state directly with strict JSON schema output. On the employee side, synthesizing 3 months of manager notes into 2 concrete habits turns static historical ratings into forward-looking development guidance.

### What Would Be Added With More Time
- **Supabase Auth + Row-Level Security (RLS)**: Replace the 1-click evaluator persona switcher with authenticated sessions and PostgreSQL RLS policies so employees can only `SELECT` their own `reviews` rows while managers can `INSERT/UPDATE` only their direct reports.
- **Automated Monthly Reminders**: A scheduled cron/Edge Function on the 25th of each month that posts pending review digests to Slack or email for managers with incomplete check-ins.
- **Goal / OKR Linking & Self-Reflections**: Allow employees to log a 2-bullet self-reflection and quarterly OKRs alongside each check-in so manager reviews stay anchored to agreed milestones.
- **Calibration & Audit History**: Track edit history on updated reviews and surface department-level rating distributions to catch score drift across managers.
