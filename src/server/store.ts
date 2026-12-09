import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Employee, Review } from '../types.ts';
import { SEED_EMPLOYEES, SEED_REVIEWS } from './seedData.ts';

interface LocalDatabase {
  employees: Employee[];
  reviews: Review[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'crystal-people.json');

let cachedLocalDb: LocalDatabase | null = null;
let supabaseClient: SupabaseClient | null | undefined;

function getSupabase(): SupabaseClient | null {
  if (supabaseClient !== undefined) {
    return supabaseClient;
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim();
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  if (
    url &&
    key &&
    !url.includes('MY_SUPABASE') &&
    !key.includes('MY_SUPABASE')
  ) {
    supabaseClient = createClient(url, key);
  } else {
    supabaseClient = null;
  }
  return supabaseClient;
}

let supabaseSeeded = false;
let lastSchemaMissCheck = 0;
let loggedMissingTableWarning = false;

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = error.message ?? '';
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  );
}

async function ensureSupabaseReady(sb: SupabaseClient): Promise<boolean> {
  if (supabaseSeeded) return true;

  const now = Date.now();
  if (lastSchemaMissCheck > 0 && now - lastSchemaMissCheck < 15000) {
    return false;
  }

  const [empCheck, revCheck] = await Promise.all([
    sb.from('employees').select('id').limit(1),
    sb.from('reviews').select('id').limit(1),
  ]);

  if (isMissingTableError(empCheck.error) || isMissingTableError(revCheck.error)) {
    lastSchemaMissCheck = now;
    if (!loggedMissingTableWarning) {
      loggedMissingTableWarning = true;
      console.warn(
        'Supabase tables public.employees/public.reviews not found yet; using local store until supabase/schema.sql is executed.',
      );
    }
    return false;
  }

  if (empCheck.error) {
    throw new Error(`Failed to verify Supabase employees table: ${empCheck.error.message}`);
  }
  if (revCheck.error) {
    throw new Error(`Failed to verify Supabase reviews table: ${revCheck.error.message}`);
  }

  if ((empCheck.data?.length ?? 0) === 0) {
    const { error: empSeedErr } = await sb
      .from('employees')
      .upsert(SEED_EMPLOYEES, { onConflict: 'id' });
    if (empSeedErr) {
      throw new Error(`Failed to seed employees: ${empSeedErr.message}`);
    }
    const { error: revSeedErr } = await sb
      .from('reviews')
      .upsert(SEED_REVIEWS, { onConflict: 'id' });
    if (revSeedErr) {
      throw new Error(`Failed to seed reviews: ${revSeedErr.message}`);
    }
  }

  supabaseSeeded = true;
  return true;
}

function readLocalDb(): LocalDatabase {
  if (cachedLocalDb) {
    return cachedLocalDb;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (Array.isArray(parsed.employees) && Array.isArray(parsed.reviews)) {
        cachedLocalDb = parsed;
        return cachedLocalDb;
      }
    } catch (error) {
      console.error('Failed to read local store, re-seeding:', error);
    }
  }

  cachedLocalDb = {
    employees: [...SEED_EMPLOYEES],
    reviews: [...SEED_REVIEWS],
  };
  writeLocalDb(cachedLocalDb);
  return cachedLocalDb;
}

function writeLocalDb(db: LocalDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function listEmployees(): Promise<Employee[]> {
  const sb = getSupabase();
  if (sb && (await ensureSupabaseReady(sb))) {
    const { data, error } = await sb
      .from('employees')
      .select('id, name, role_title, department, avatar_initials')
      .order('department', { ascending: true })
      .order('name', { ascending: true });
    if (error) {
      throw new Error(`Failed to fetch employees: ${error.message}`);
    }
    return (data ?? []) as Employee[];
  }

  const db = readLocalDb();
  return [...db.employees];
}

export async function getEmployeeById(id: string): Promise<Employee | null> {
  const employees = await listEmployees();
  return employees.find((emp) => emp.id === id) ?? null;
}

export async function listReviews(employeeId?: string): Promise<Review[]> {
  const sb = getSupabase();
  if (sb && (await ensureSupabaseReady(sb))) {
    let query = sb
      .from('reviews')
      .select(
        'id, employee_id, review_month, output_quality, attendance, teamwork, comment, ai_flag, created_at',
      )
      .order('review_month', { ascending: false })
      .order('created_at', { ascending: false });

    if (employeeId) {
      query = query.eq('employee_id', employeeId);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Failed to fetch reviews: ${error.message}`);
    }
    return (data ?? []) as Review[];
  }

  const db = readLocalDb();
  const filtered = employeeId
    ? db.reviews.filter((r) => r.employee_id === employeeId)
    : db.reviews;

  return [...filtered].sort((a, b) => {
    if (a.review_month !== b.review_month) {
      return b.review_month.localeCompare(a.review_month);
    }
    return b.created_at.localeCompare(a.created_at);
  });
}

export interface UpsertReviewInput {
  employee_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  ai_flag: string | null;
}

export async function upsertReview(input: UpsertReviewInput): Promise<Review> {
  const sb = getSupabase();
  if (sb && (await ensureSupabaseReady(sb))) {
    const { data: existing, error: findErr } = await sb
      .from('reviews')
      .select('id')
      .eq('employee_id', input.employee_id)
      .eq('review_month', input.review_month)
      .maybeSingle();

    if (findErr) {
      throw new Error(`Failed to check existing review: ${findErr.message}`);
    }

    if (existing?.id) {
      const { data: updated, error: updateErr } = await sb
        .from('reviews')
        .update({
          output_quality: input.output_quality,
          attendance: input.attendance,
          teamwork: input.teamwork,
          comment: input.comment,
          ai_flag: input.ai_flag,
        })
        .eq('id', existing.id)
        .select()
        .single();

      if (updateErr) {
        throw new Error(`Failed to update review: ${updateErr.message}`);
      }
      return updated as Review;
    }

    const { data: inserted, error: insertErr } = await sb
      .from('reviews')
      .insert({
        employee_id: input.employee_id,
        review_month: input.review_month,
        output_quality: input.output_quality,
        attendance: input.attendance,
        teamwork: input.teamwork,
        comment: input.comment,
        ai_flag: input.ai_flag,
      })
      .select()
      .single();

    if (insertErr) {
      throw new Error(`Failed to save review: ${insertErr.message}`);
    }
    return inserted as Review;
  }

  const db = readLocalDb();
  const existingIdx = db.reviews.findIndex(
    (r) =>
      r.employee_id === input.employee_id &&
      r.review_month === input.review_month,
  );

  if (existingIdx >= 0) {
    const updated: Review = {
      ...db.reviews[existingIdx],
      output_quality: input.output_quality,
      attendance: input.attendance,
      teamwork: input.teamwork,
      comment: input.comment,
      ai_flag: input.ai_flag,
    };
    db.reviews[existingIdx] = updated;
    writeLocalDb(db);
    return updated;
  }

  const created: Review = {
    id: crypto.randomUUID(),
    employee_id: input.employee_id,
    review_month: input.review_month,
    output_quality: input.output_quality,
    attendance: input.attendance,
    teamwork: input.teamwork,
    comment: input.comment,
    ai_flag: input.ai_flag,
    created_at: new Date().toISOString(),
  };
  db.reviews.unshift(created);
  writeLocalDb(db);
  return created;
}
