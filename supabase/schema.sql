-- ============================================================================
-- Crystal People (Lite) - Supabase PostgreSQL Schema & Seed Script
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Employees Table
CREATE TABLE IF NOT EXISTS public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  department TEXT NOT NULL CHECK (department IN ('Engineering', 'Design', 'Product', 'Operations')),
  avatar_initials TEXT NOT NULL
);

-- 2. Reviews Table
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  review_month TEXT NOT NULL CHECK (review_month ~ '^\d{4}-\d{2}$'),
  output_quality INT NOT NULL CHECK (output_quality BETWEEN 1 AND 5),
  attendance INT NOT NULL CHECK (attendance BETWEEN 1 AND 5),
  teamwork INT NOT NULL CHECK (teamwork BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  ai_flag TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (employee_id, review_month)
);

CREATE INDEX IF NOT EXISTS idx_reviews_employee_month
  ON public.reviews (employee_id, review_month DESC);

-- ============================================================================
-- Seed Data: 20 Realistic Employees
-- ============================================================================
INSERT INTO public.employees (id, name, role_title, department, avatar_initials) VALUES
  ('11111111-1111-4111-8111-111111110001', 'Elena Rostova', 'Senior Backend Engineer', 'Engineering', 'ER'),
  ('11111111-1111-4111-8111-111111110002', 'Marcus Vance', 'Staff Frontend Engineer', 'Engineering', 'MV'),
  ('11111111-1111-4111-8111-111111110003', 'Priya Nair', 'Platform Infrastructure Engineer', 'Engineering', 'PN'),
  ('11111111-1111-4111-8111-111111110004', 'Devon Brooks', 'Full-Stack Engineer', 'Engineering', 'DB'),
  ('11111111-1111-4111-8111-111111110005', 'Kenji Takahashi', 'Mobile Engineer', 'Engineering', 'KT'),
  ('11111111-1111-4111-8111-111111110006', 'Sofia Alvarez', 'QA & Automation Engineer', 'Engineering', 'SA'),
  ('11111111-1111-4111-8111-111111110007', 'Liam O''Connor', 'Junior Software Engineer', 'Engineering', 'LO'),
  ('11111111-1111-4111-8111-111111110008', 'Maya Lin', 'Principal Product Designer', 'Design', 'ML'),
  ('11111111-1111-4111-8111-111111110009', 'Julian Mercer', 'Design Systems Lead', 'Design', 'JM'),
  ('11111111-1111-4111-8111-111111110010', 'Chloe Park', 'UX Researcher', 'Design', 'CP'),
  ('11111111-1111-4111-8111-111111110011', 'Noah Sterling', 'Visual & Brand Designer', 'Design', 'NS'),
  ('11111111-1111-4111-8111-111111110012', 'Amara Okafor', 'Senior Product Manager', 'Product', 'AO'),
  ('11111111-1111-4111-8111-111111110013', 'Lucas Meyer', 'Product Manager, Growth', 'Product', 'LM'),
  ('11111111-1111-4111-8111-111111110014', 'Hannah Kim', 'Technical Product Manager', 'Product', 'HK'),
  ('11111111-1111-4111-8111-111111110015', 'Ethan Wright', 'Associate Product Manager', 'Product', 'EW'),
  ('11111111-1111-4111-8111-111111110016', 'Nadia Hassan', 'People Operations Lead', 'Operations', 'NH'),
  ('11111111-1111-4111-8111-111111110017', 'Carlos Mendez', 'Revenue Operations Analyst', 'Operations', 'CM'),
  ('11111111-1111-4111-8111-111111110018', 'Rachel Greenwald', 'Customer Success Manager', 'Operations', 'RG'),
  ('11111111-1111-4111-8111-111111110019', 'Tariq Al-Mansoor', 'IT & Security Specialist', 'Operations', 'TA'),
  ('11111111-1111-4111-8111-111111110020', 'Grace Chen', 'Finance & Procurement Coordinator', 'Operations', 'GC')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Seed Data: Historical Reviews Across Past 3 Months (2026-10 to 2026-12)
-- ============================================================================
INSERT INTO public.reviews (
  id, employee_id, review_month, output_quality, attendance, teamwork, comment, ai_flag, created_at
) VALUES
  ('22222222-2222-4222-8222-222222220001', '11111111-1111-4111-8111-111111110001', '2026-10', 4, 5, 4, 'Delivered the billing webhook refactor cleanly ahead of schedule. Could share architectural notes earlier in design reviews so junior engineers can follow along.', NULL, '2026-10-29T16:10:00Z'),
  ('22222222-2222-4222-8222-222222220002', '11111111-1111-4111-8111-111111110001', '2026-11', 5, 5, 4, 'Reduced API p95 latency by 38% across core endpoints and wrote thorough migration runbooks. Actively pairing with Devon on query tuning.', NULL, '2026-11-28T17:20:00Z'),
  ('22222222-2222-4222-8222-222222220003', '11111111-1111-4111-8111-111111110001', '2026-12', 5, 5, 5, 'Led zero-downtime database partitioning and mentored two teammates through their first production incident drills. Benchmark performance across all areas.', NULL, '2026-12-06T14:05:00Z'),

  ('22222222-2222-4222-8222-222222220004', '11111111-1111-4111-8111-111111110002', '2026-10', 5, 4, 3, 'Shipped the new reporting table with crisp keyboard navigation. PR feedback sometimes lands abruptly—aim for more context when requesting refactors.', NULL, '2026-10-30T15:00:00Z'),
  ('22222222-2222-4222-8222-222222220005', '11111111-1111-4111-8111-111111110002', '2026-11', 5, 4, 3, 'High-quality component architecture and zero regressions in release 4.2. Cross-team handoff with Design still happened late in the sprint; sync earlier on edge states.', NULL, '2026-11-29T11:30:00Z'),
  ('22222222-2222-4222-8222-222222220006', '11111111-1111-4111-8111-111111110002', '2026-12', 5, 5, 4, 'Noticeable improvement in Design-Eng syncs this month—hosted two live UI polish sessions and left constructive, actionable code review comments.', NULL, '2026-12-05T18:10:00Z'),

  ('22222222-2222-4222-8222-222222220007', '11111111-1111-4111-8111-111111110004', '2026-10', 4, 3, 4, 'Solid feature delivery on customer export jobs, though missed two morning standups without advance notice. Please post async updates in Slack if starting late.', NULL, '2026-10-30T16:45:00Z'),
  ('22222222-2222-4222-8222-222222220008', '11111111-1111-4111-8111-111111110004', '2026-11', 4, 2, 4, 'Code quality remains dependable and teammates appreciate his willingness to jump on bug triage. However, three unannounced late arrivals disrupted sprint kickoff.', 'Attendance score (2/5) requires a concrete schedule alignment plan; documented specific standup expectations.', '2026-11-30T13:15:00Z'),
  ('22222222-2222-4222-8222-222222220009', '11111111-1111-4111-8111-111111110004', '2026-12', 4, 4, 4, 'Strong rebound on punctuality—communicated core hours clearly and attended every sprint ceremony on time while shipping the CSV importer.', NULL, '2026-12-07T09:40:00Z'),

  ('22222222-2222-4222-8222-222222220010', '11111111-1111-4111-8111-111111110007', '2026-10', 3, 5, 4, 'Ramp-up is on track. Needs closer attention to edge-case unit tests before opening PRs so review cycles stay tight.', NULL, '2026-10-31T10:00:00Z'),
  ('22222222-2222-4222-8222-222222220011', '11111111-1111-4111-8111-111111110007', '2026-11', 3, 5, 5, 'Always proactive in pairing sessions and documentation cleanups. Test coverage improved, though two tickets carried over due to underestimated API validation.', NULL, '2026-11-29T14:20:00Z'),
  ('22222222-2222-4222-8222-222222220012', '11111111-1111-4111-8111-111111110007', '2026-12', 4, 5, 5, 'Independent delivery on notification preferences with comprehensive Vitest coverage. Keep breaking larger stories into smaller PRs under 300 lines.', NULL, '2026-12-07T11:15:00Z'),

  ('22222222-2222-4222-8222-222222220013', '11111111-1111-4111-8111-111111110008', '2026-10', 5, 5, 5, 'Set an exceptional bar for the Q4 mobile workflow redesign. Facilitated cross-functional critiques that unblocked Product decisions early.', NULL, '2026-10-29T18:00:00Z'),
  ('22222222-2222-4222-8222-222222220014', '11111111-1111-4111-8111-111111110008', '2026-11', 5, 5, 5, 'Seamless collaboration with Engineering on token alignment and accessibility contrast audits across all core dashboards.', NULL, '2026-11-28T15:30:00Z'),
  ('22222222-2222-4222-8222-222222220015', '11111111-1111-4111-8111-111111110008', '2026-12', 5, 5, 5, 'Delivered final executive prototypes ahead of board review and mentored Chloe on usability synthesis templates.', NULL, '2026-12-05T16:40:00Z'),

  ('22222222-2222-4222-8222-222222220016', '11111111-1111-4111-8111-111111110012', '2026-10', 5, 5, 4, 'Crisp PRD specifications for the enterprise audit log. Occasionally packed too many late-sprint scope tweaks—freeze requirements 48h before kickoff.', NULL, '2026-10-30T12:10:00Z'),
  ('22222222-2222-4222-8222-222222220017', '11111111-1111-4111-8111-111111110012', '2026-11', 4, 5, 5, 'Great discipline holding scope steady during holiday freeze. Customer discovery summaries directly shaped Q1 roadmap priorities.', NULL, '2026-11-30T10:50:00Z'),
  ('22222222-2222-4222-8222-222222220018', '11111111-1111-4111-8111-111111110012', '2026-12', 5, 5, 5, 'Orchestrated cross-department launch readiness smoothly with zero missed dependencies across Engineering, Design, and CS.', NULL, '2026-12-06T11:25:00Z'),

  ('22222222-2222-4222-8222-222222220019', '11111111-1111-4111-8111-111111110013', '2026-10', 3, 4, 3, 'Onboarding experiment ideas are promising, but analytics instrumentation specs lacked clear acceptance criteria. Align with Data/RevOps before launch.', NULL, '2026-10-31T09:15:00Z'),
  ('22222222-2222-4222-8222-222222220020', '11111111-1111-4111-8111-111111110013', '2026-11', 3, 4, 2, 'Launched two A/B tests without looping in Design or Customer Success, creating avoidable support confusion. Must complete pre-launch stakeholder sign-off.', NULL, '2026-11-30T16:40:00Z'),
  ('22222222-2222-4222-8222-222222220021', '11111111-1111-4111-8111-111111110013', '2026-12', 4, 4, 3, 'Better pre-launch checklist adoption in December, resulting in a +11% trial activation lift. Continue building weekly sync habits with CS.', NULL, '2026-12-07T15:30:00Z'),

  ('22222222-2222-4222-8222-222222220022', '11111111-1111-4111-8111-111111110016', '2026-10', 4, 5, 5, 'Streamlined new-hire onboarding checklists and cut first-week IT provisioning delays in half.', NULL, '2026-10-30T14:00:00Z'),
  ('22222222-2222-4222-8222-222222220023', '11111111-1111-4111-8111-111111110016', '2026-11', 5, 5, 5, 'Rolled out Q4 benefits renewal smoothly with 100% team completion ahead of deadline.', NULL, '2026-11-29T16:00:00Z'),
  ('22222222-2222-4222-8222-222222220024', '11111111-1111-4111-8111-111111110016', '2026-12', 5, 5, 5, 'Designed the annual engagement survey pulse and coordinated peer-recognition nominations across all 4 departments.', NULL, '2026-12-06T10:15:00Z'),

  ('22222222-2222-4222-8222-222222220025', '11111111-1111-4111-8111-111111110003', '2026-10', 5, 5, 4, 'Automated Terraform state drift alerts and eliminated manual staging environment resets.', NULL, '2026-10-30T11:00:00Z'),
  ('22222222-2222-4222-8222-222222220026', '11111111-1111-4111-8111-111111110003', '2026-11', 4, 5, 4, 'Managed Cloud Run autoscaling tuning cleanly during peak load. Document alert thresholds in Notion for on-call handoffs.', NULL, '2026-11-29T12:00:00Z'),
  ('22222222-2222-4222-8222-222222220027', '11111111-1111-4111-8111-111111110009', '2026-10', 4, 4, 4, 'Published v2 button and form primitives with clear Figma-to-code parity guidelines.', NULL, '2026-10-30T15:40:00Z'),
  ('22222222-2222-4222-8222-222222220028', '11111111-1111-4111-8111-111111110009', '2026-11', 4, 4, 5, 'Ran office hours that helped Engineering resolve 14 spacing inconsistencies before Q4 release.', NULL, '2026-11-30T09:50:00Z'),
  ('22222222-2222-4222-8222-222222220029', '11111111-1111-4111-8111-111111110014', '2026-11', 4, 5, 4, 'Mapped out SSO and SCIM technical requirements thoroughly with enterprise prospects.', NULL, '2026-11-29T17:10:00Z'),
  ('22222222-2222-4222-8222-222222220030', '11111111-1111-4111-8111-111111110018', '2026-10', 4, 5, 5, 'Retained three at-risk mid-market accounts through structured QBR playbooks.', NULL, '2026-10-31T13:20:00Z'),
  ('22222222-2222-4222-8222-222222220031', '11111111-1111-4111-8111-111111110018', '2026-11', 5, 5, 4, 'Highest NPS feedback in Operations this quarter; share top customer friction themes with Product earlier in the month.', NULL, '2026-11-30T14:55:00Z'),
  ('22222222-2222-4222-8222-222222220032', '11111111-1111-4111-8111-111111110011', '2026-12', 4, 5, 4, 'Created clean seasonal customer spotlight assets and refreshed social templates ahead of schedule.', NULL, '2026-12-06T13:45:00Z'),
  ('22222222-2222-4222-8222-222222220033', '11111111-1111-4111-8111-111111110017', '2026-12', 4, 4, 4, 'Automated renewal cohort reporting in our CRM, saving Operations ~4 hours weekly.', NULL, '2026-12-07T10:10:00Z'),
  ('22222222-2222-4222-8222-222222220034', '11111111-1111-4111-8111-111111110019', '2026-12', 5, 5, 4, 'Completed SOC 2 endpoint compliance audit with zero open findings and upgraded VPN onboarding docs.', NULL, '2026-12-07T16:20:00Z')
ON CONFLICT (id) DO NOTHING;
