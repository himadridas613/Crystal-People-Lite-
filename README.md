# Crystal People (Lite)

An internal monthly performance check-in workspace for a 20-person team across **Engineering**, **Design**, **Product**, and **Operations**. Managers can track review completion, score team members across **Output Quality**, **Attendance**, and **Teamwork**, run AI consistency checks on draft feedback, and ask plain-English HR questions. Employees can view their dimension averages, an AI 3-month growth summary with concrete coaching tips, and their chronological monthly check-in timeline.

### Live Links
- **Live Hosted App:** [https://crystal-people-lite-1.onrender.com/](https://crystal-people-lite-1.onrender.com/) *(Note: Hosted on Render's free tier—please allow ~30–50 seconds for the server to wake up on the first visit).*
- **GitHub Repository:** [https://github.com/himadridas613/Crystal-People-Lite-](https://github.com/himadridas613/Crystal-People-Lite-)

---

## 1. Setup & Environment Variables

### Prerequisites
- **Node.js** `20+` (or `22+`)
- A free AI API key: either **Groq (`GROQ_API_KEY`)** or **Google Gemini (`GEMINI_API_KEY`)**
- *(Optional)* A **Supabase** project (`NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`). When Supabase credentials are omitted, the Express backend runs out of the box with a persistent local JSON data store (`data/crystal-people.json`) pre-seeded with all 20 employees and 3 months of historical check-ins.

### Environment Variables
Create a `.env` file (or configure secrets in your hosting environment) based on `.env.example`:

```env
# Required for server-side AI features (provide GROQ_API_KEY or GEMINI_API_KEY)
GROQ_API_KEY="your-groq-api-key"
GEMINI_API_KEY="your-gemini-api-key"

# Optional: Connect to Supabase PostgreSQL
NEXT_PUBLIC_SUPABASE_URL="[https://your-project-ref.supabase.co](https://your-project-ref.supabase.co)"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-supabase-publishable-or-anon-key"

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

### System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React 19 + Vite + Tailwind)"]
        M["Manager Workspace<br/>(Scoring, AI Audit, HR Q&A)"]
        E["Employee Workspace<br/>(Timeline & 3-Month AI Summary)"]
    end

    subgraph Server["Backend (Express server.ts)"]
        API["REST API Routes (/api/*)<br/>Server-Side Key Protection"]
    end

    subgraph Storage["Persistence Layer"]
        SB[("Supabase PostgreSQL<br/>(employees & reviews)")]
        JSON[("Local JSON Store<br/>(data/crystal-people.json)")]
    end

    subgraph AI["AI Layer (Free Tier)"]
        LLM["Groq / Google Gemini API"]
    end

    M -->|HTTP / JSON| API
    E -->|HTTP / JSON| API
    API <-->|Primary DB| SB
    API <-.->|Automatic Fallback| JSON
    API <-->|Prompt & Context| LLM
```

### Stack & Data Flow
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React icons.
- **Backend API**: Express (`server.ts`) mounting Vite in development and serving static assets in production. All AI calls and database mutations route through `/api/*` so `GROQ_API_KEY` and `GEMINI_API_KEY` stay strictly server-side.
- **Dual-Mode Persistence**: Connects to **Supabase PostgreSQL** when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are configured, and seamlessly falls back to a local JSON file (`data/crystal-people.json`) when running without external DB credentials.
- **AI Integration**: Server-side endpoints handle score-comment consistency auditing, plain-English HR Q&A over live review records, and 3-month employee coaching summaries.

### Database Schema (`supabase/schema.sql`)

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| `employees` | `id` (uuid PK), `name`, `role_title`, `department`, `avatar_initials` | Stores the 20 team members across Engineering, Design, Product, and Operations |
| `reviews` | `id` (uuid PK), `employee_id` (FK), `review_month`, `output_quality` (1–5), `attendance` (1–5), `teamwork` (1–5), `comment`, `ai_flag`, `created_at` | Stores monthly check-in scores, manager feedback, and AI consistency flags |

---

## 3. Key Features

- **Role-Based Session Switcher**: Instant 1-click access as either the Team Manager or any of the 20 employees, persisted via `localStorage` for frictionless evaluation.
- **Manager Dashboard**: Live completion tracking (`Reviewed` vs. `Pending`), team average score cards, interactive 1–5 rating selectors across three dimensions, and written feedback submission.
- **Employee Dashboard**: Personal dimension averages and a vertical chronological timeline of past monthly scores and manager notes.
- **AI Consistency Auditor & Feedback Enhancer**: Flags mismatches between numeric ratings (1–5) and written feedback (e.g., low scores paired with vague praise) and suggests clearer, actionable comments.
- **Natural-Language HR Assistant & 3-Month Growth Summary**: Lets managers ask questions like *"Who hasn't been reviewed this month?"* while giving employees tailored growth insights from their 3-month review history.

---

## 4. Technical Reflection Note

### Why I Used AI This Way
Rather than adding a generic chatbot widget, AI is embedded directly into high-friction review workflows where it adds measurable decision support:
1. **Preventing Low-Signal Feedback (Manager Side)**: Managers often rush monthly check-ins, leaving vague comments or mismatched scores (such as a `2/5` rating with *"Doing okay"*). Auditing score-comment alignment before submission improves feedback quality for the employee.
2. **Zero-UI Reporting & Coaching Synthesis**: Plain-English HR Q&A eliminates the need for complex multi-filter tables on a 20-person team, while the 3-month employee summary turns isolated monthly notes into clear, actionable career progression steps.

### What I Would Improve With More Time
- **Authentication & Row-Level Security (RLS)**: Replace the quick profile switcher with Supabase Auth (SSO/Magic Links) and enforce PostgreSQL RLS policies so employees can strictly read only their own review rows.
- **Automated Review Cadence & Notifications**: Add scheduled Slack or email reminders a few days before month-end for any employees still marked `Pending`.
- **360° & Self-Reflection Check-Ins**: Allow employees to submit a brief self-assessment before the manager scores them, and link monthly check-ins to quarterly OKRs.
