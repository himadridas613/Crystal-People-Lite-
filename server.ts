import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  askHrAssistant,
  checkReviewConsistency,
  formatGeminiError,
  summarizeEmployeeGrowth,
} from './src/server/ai.ts';
import { CURRENT_REVIEW_MONTH } from './src/server/seedData.ts';
import {
  getEmployeeById,
  listEmployees,
  listReviews,
  upsertReview,
} from './src/server/store.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function parseScore(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return null;
  }
  if (value < 1 || value > 5) {
    return null;
  }
  return value;
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, currentMonth: CURRENT_REVIEW_MONTH });
});

app.get('/api/employees', async (_req: Request, res: Response) => {
  try {
    const employees = await listEmployees();
    res.json({ employees, currentMonth: CURRENT_REVIEW_MONTH });
  } catch (error) {
    console.error('GET /api/employees error:', error);
    res.status(500).json({ error: 'Failed to load employees.' });
  }
});

app.get('/api/reviews', async (req: Request, res: Response) => {
  try {
    const employeeId =
      typeof req.query.employeeId === 'string' && req.query.employeeId.trim()
        ? req.query.employeeId.trim()
        : undefined;
    const reviews = await listReviews(employeeId);
    res.json({ reviews, currentMonth: CURRENT_REVIEW_MONTH });
  } catch (error) {
    console.error('GET /api/reviews error:', error);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

app.post('/api/reviews', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const employeeId =
      typeof body.employee_id === 'string' ? body.employee_id.trim() : '';
    const reviewMonth =
      typeof body.review_month === 'string'
        ? body.review_month.trim()
        : CURRENT_REVIEW_MONTH;
    const outputQuality = parseScore(body.output_quality);
    const attendance = parseScore(body.attendance);
    const teamwork = parseScore(body.teamwork);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const aiFlag =
      typeof body.ai_flag === 'string' && body.ai_flag.trim()
        ? body.ai_flag.trim().slice(0, 500)
        : null;

    if (!employeeId) {
      res.status(400).json({ error: 'Employee ID is required.' });
      return;
    }

    if (!/^\d{4}-\d{2}$/.test(reviewMonth)) {
      res
        .status(400)
        .json({ error: 'Review month must use YYYY-MM format.' });
      return;
    }

    if (outputQuality === null || attendance === null || teamwork === null) {
      res
        .status(400)
        .json({ error: 'All three dimension scores must be integers from 1 to 5.' });
      return;
    }

    if (comment.length < 3 || comment.length > 4000) {
      res
        .status(400)
        .json({ error: 'Written feedback must be between 3 and 4000 characters.' });
      return;
    }

    const employee = await getEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    const review = await upsertReview({
      employee_id: employeeId,
      review_month: reviewMonth,
      output_quality: outputQuality,
      attendance,
      teamwork,
      comment,
      ai_flag: aiFlag,
    });

    res.status(201).json({ review });
  } catch (error) {
    console.error('POST /api/reviews error:', error);
    res.status(500).json({ error: 'Failed to save performance review.' });
  }
});

app.post('/api/ai/check-review', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const employeeId =
      typeof body.employeeId === 'string' ? body.employeeId.trim() : '';
    const outputQuality = parseScore(body.outputQuality);
    const attendance = parseScore(body.attendance);
    const teamwork = parseScore(body.teamwork);
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';

    if (outputQuality === null || attendance === null || teamwork === null) {
      res.status(400).json({
        error: 'Please select 1–5 scores for all three dimensions first.',
      });
      return;
    }

    if (!comment || comment.length > 4000) {
      res.status(400).json({
        error: 'Please enter a draft written comment (1–4000 characters) to analyze.',
      });
      return;
    }

    const employee = employeeId ? await getEmployeeById(employeeId) : null;
    const result = await checkReviewConsistency({
      employeeName: employee?.name ?? 'Team Member',
      roleTitle: employee?.role_title ?? 'Employee',
      outputQuality,
      attendance,
      teamwork,
      comment,
    });

    res.json(result);
  } catch (error) {
    console.error('POST /api/ai/check-review error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.statusCode).json({ error: formatted.message });
  }
});

app.post('/api/ai/hr-assistant', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const question =
      typeof body.question === 'string' ? body.question.trim() : '';

    if (!question || question.length > 600) {
      res.status(400).json({
        error: 'Please enter a question between 1 and 600 characters.',
      });
      return;
    }

    const [employees, reviews] = await Promise.all([
      listEmployees(),
      listReviews(),
    ]);

    const result = await askHrAssistant({
      question,
      currentMonth: CURRENT_REVIEW_MONTH,
      employees,
      reviews,
    });

    res.json(result);
  } catch (error) {
    console.error('POST /api/ai/hr-assistant error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.statusCode).json({ error: formatted.message });
  }
});

app.post('/api/ai/employee-summary', async (req: Request, res: Response) => {
  try {
    const body = req.body as Record<string, unknown>;
    const employeeId =
      typeof body.employeeId === 'string' ? body.employeeId.trim() : '';

    if (!employeeId) {
      res.status(400).json({ error: 'Employee ID is required.' });
      return;
    }

    const employee = await getEmployeeById(employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found.' });
      return;
    }

    const reviews = await listReviews(employeeId);
    const result = await summarizeEmployeeGrowth({ employee, reviews });
    res.json(result);
  } catch (error) {
    console.error('POST /api/ai/employee-summary error:', error);
    const formatted = formatGeminiError(error);
    res.status(formatted.statusCode).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crystal People (Lite) server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
