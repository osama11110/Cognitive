import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono, Context, Next } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { pool } from './db';
import { auth, storage } from './utils';
import dotenv from 'dotenv';

dotenv.config();

// --- TYPE DEFINITIONS ---
type Variables = {
  user: {
    id: string;
    email: string;
    role: string;
    name?: string;
  }
}

const app = new Hono<{ Variables: Variables }>();
const port = parseInt(process.env.PORT || '3000');

// Database Migration Helper
async function checkAndMigrateDb() {
  try {
    const client = await pool.connect();
    try {
      await client.query(`
        ALTER TABLE tasks 
        ADD COLUMN IF NOT EXISTS reward_type VARCHAR(50),
        ADD COLUMN IF NOT EXISTS reward_photo_url TEXT;
      `);
      console.log('✅ Database migration completed: Reward columns checked/added.');
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('❌ Database migration failed:', err);
  }
}

// Run migration on startup
checkAndMigrateDb();

// 1. Global Middleware
app.use('*', cors({
  origin: ['http://localhost:5173', 'http://localhost:4000', 'http://localhost:3000', 'http://localhost:4200'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length'],
  maxAge: 600,
  credentials: true,
}));
app.use('*', logger());

import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

// 2. Serve Uploaded Files
app.use('/uploads/*', serveStatic({ root: './' }));
app.use('/files/*', serveStatic({
  root: './uploads',
  rewriteRequestPath: (path) => path.replace(/^\/files/, '')
}));

// 2.1 Upload Endpoint
app.post('/upload', verifyAuth, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body['file'];

    if (!file || typeof file === 'string') {
      // Hono's parseBody returns string for simple fields, File/Blob for files
      // If it's a string, it's not a file upload we expect
      return c.json({ error: 'No file uploaded' }, 400);
    }

    // Cast to File (Web Standard)
    const fileObj = file as File;
    const fileName = `${Date.now()}-${fileObj.name}`;
    const uploadDir = 'uploads';

    // Ensure dir exists
    await mkdir(uploadDir, { recursive: true });

    const buffer = await fileObj.arrayBuffer();
    await writeFile(join(uploadDir, fileName), Buffer.from(buffer));

    // Return URL compatible with FileUrlPipe (it expects /uploads/ or /files/)
    // We return /uploads/ so the pipe detects it and converts if needed, 
    // or we can return /files/ directly.
    // The pipe splits on /uploads/. Let's return /uploads/ to be safe with existing logic.
    const url = `${process.env.API_URL || 'http://localhost:3000'}/uploads/${fileName}`;
    return c.json({ url });
  } catch (error) {
    console.error('Upload error:', error);
    return c.json({ error: 'File upload failed' }, 500);
  }
});

// 3. Serve Frontend Assets
app.use('/assets/*', serveStatic({ root: './public' }));
app.use('/*.ico', serveStatic({ root: './public' }));
app.use('/*.png', serveStatic({ root: './public' }));
app.use('/*.svg', serveStatic({ root: './public' }));

// --- Auth Middleware ---
async function verifyAuth(c: Context<{ Variables: Variables }>, next: Next) {
  const header = c.req.header('Authorization');
  const token = header?.split(' ')[1] || c.req.query('token');

  if (!token) return c.json({ error: 'No token provided' }, 401);

  const user = auth.verifyToken(token);
  if (!user) return c.json({ error: 'Invalid token' }, 401);

  c.set('user', user as any);
  await next();
}

// --- API ROUTES ---

// 1. Login
app.post('/login', async (c) => {
  const { email, password } = await c.req.json();
  const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  const user = res.rows[0];

  if (!user || !auth.comparePassword(password, user.password_hash)) {
    return c.json({ error: 'Invalid credentials' }, 401);
  }

  const token = auth.generateToken({ id: user.id, email: user.email, role: user.role });
  return c.json({
    success: true,
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role }
  });
});

// 2. Signup
app.post('/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json();
    const check = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (check.rows.length > 0) return c.json({ error: 'User already exists' }, 400);

    const hash = auth.hashPassword(password);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, name, role) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, name, role, created_at as "createdAt"`,
        [email, hash, name, role]
      );
      const newUser = userRes.rows[0];

      if (role === 'patient') {
        await client.query(
          `INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled)
           VALUES ($1, 'large', false, true)`,
          [newUser.id]
        );
      }
      await client.query('COMMIT');
      const token = auth.generateToken({ id: newUser.id, email: newUser.email, role: newUser.role });
      return c.json({ success: true, user: newUser, token });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error(error);
    return c.json({ error: 'Server error' }, 500);
  }
});

// 3. Create Patient
app.post('/create-patient', verifyAuth, async (c) => {
  const caregiver = c.get('user');
  if (caregiver.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);

  const { email, password, name } = await c.req.json();
  const hash = auth.hashPassword(password);

  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `INSERT INTO users (email, password_hash, name, role, caregiver_id)
         VALUES ($1, $2, $3, 'patient', $4) RETURNING id, email, name`,
        [email, hash, name, caregiver.id]
      );
      await client.query(
        `INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled)
         VALUES ($1, 'large', false, true)`,
        [res.rows[0].id]
      );
      await client.query('COMMIT');
      return c.json({ success: true, patient: res.rows[0] });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (error) {
    return c.json({ error: 'Error creating patient' }, 500);
  }
});

// 4. Profile
app.get('/profile', verifyAuth, async (c) => {
  const user = c.get('user');
  const res = await pool.query(
    `SELECT id, email, name, role, caregiver_id as "caregiverId", created_at as "createdAt" 
     FROM users WHERE id = $1`,
    [user.id]
  );
  return c.json({ profile: res.rows[0] });
});

// 5. Create Task
app.post('/tasks', verifyAuth, async (c) => {
  const { title, description, patientId, subtasks, rewardType, rewardPhotoUrl } = await c.req.json();
  const user = c.get('user');

  if (user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const taskRes = await client.query(
      `INSERT INTO tasks (title, description, patient_id, caregiver_id, reward_type, reward_photo_url)
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, title, description, patient_id as "patientId", completed, created_at as "createdAt", reward_type as "rewardType", reward_photo_url as "rewardPhotoUrl"`,
      [title, description, patientId, user.id, rewardType, rewardPhotoUrl]
    );
    const task = taskRes.rows[0];

    if (subtasks && subtasks.length > 0) {
      for (let i = 0; i < subtasks.length; i++) {
        await client.query(
          `INSERT INTO subtasks (task_id, title, sort_order) VALUES ($1, $2, $3)`,
          [task.id, subtasks[i].title, i]
        );
      }
    }

    await client.query('COMMIT');
    task.subtasks = subtasks || [];
    return c.json({ success: true, task });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    return c.json({ error: 'Server error' }, 500);
  } finally {
    client.release();
  }
});

// 6. Get Tasks
app.get('/tasks', verifyAuth, async (c) => {
  const user = c.get('user');
  let queryStr = '';
  let params: any[] = [];

  if (user.role === 'patient') {
    queryStr = `
      SELECT t.id, t.title, t.description, t.patient_id as "patientId", 
             t.caregiver_id as "caregiverId", t.completed, t.photo_url as "photoUrl", 
             t.created_at as "createdAt", t.completed_at as "completedAt",
             t.reward_type as "rewardType", t.reward_photo_url as "rewardPhotoUrl"
      FROM tasks t
      WHERE t.patient_id = $1
      ORDER BY t.created_at DESC
    `;
    params = [user.id];
  } else {
    queryStr = `
      SELECT t.id, t.title, t.description, t.patient_id as "patientId", 
             t.caregiver_id as "caregiverId", t.completed, t.photo_url as "photoUrl", 
             t.created_at as "createdAt", t.completed_at as "completedAt",
             u.name as "patientName",
             t.reward_type as "rewardType", t.reward_photo_url as "rewardPhotoUrl"
      FROM tasks t
      LEFT JOIN users u ON t.patient_id = u.id
      WHERE t.caregiver_id = $1
      ORDER BY t.created_at DESC
    `;
    params = [user.id];
  }

  try {
    const tasksRes = await pool.query(queryStr, params);
    const tasks = tasksRes.rows;

    for (const task of tasks) {
      const subRes = await pool.query(
        `SELECT id, title, completed, photo_url as "photoUrl" FROM subtasks WHERE task_id = $1 ORDER BY sort_order ASC`,
        [task.id]
      );
      task.subtasks = subRes.rows;
    }
    return c.json({ tasks });
  } catch (error) {
    console.error('❌ CRITICAL DATABASE ERROR:', error);
    return c.json({ error: 'Failed to fetch tasks' }, 500);
  }
});

// 7. Complete Task
app.patch('/tasks/:id/complete', verifyAuth, async (c) => {
  const taskId = c.req.param('id');
  const { subtaskIndex, photoUrl } = await c.req.json();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (subtaskIndex !== undefined) {
      const subRes = await client.query('SELECT id FROM subtasks WHERE task_id = $1 ORDER BY sort_order ASC', [taskId]);
      const subtasks = subRes.rows;

      if (subtasks[subtaskIndex]) {
        await client.query(
          `UPDATE subtasks SET completed = true, completed_at = NOW(), photo_url = $1 WHERE id = $2`,
          [photoUrl, subtasks[subtaskIndex].id]
        );
      }

      const checkRes = await client.query('SELECT COUNT(*) as total, SUM(CASE WHEN completed THEN 1 ELSE 0 END) as done FROM subtasks WHERE task_id = $1', [taskId]);
      if (checkRes.rows[0].total > 0 && checkRes.rows[0].total == checkRes.rows[0].done) {
        await client.query('UPDATE tasks SET completed = true, completed_at = NOW() WHERE id = $1', [taskId]);
      }
    } else {
      await client.query(
        `UPDATE tasks SET completed = true, completed_at = NOW(), photo_url = $1 WHERE id = $2`,
        [photoUrl, taskId]
      );
    }

    await client.query('COMMIT');
    const updatedTaskRes = await pool.query(`SELECT id, completed FROM tasks WHERE id = $1`, [taskId]);
    return c.json({ success: true, task: updatedTaskRes.rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    return c.json({ error: 'Error completing task' }, 500);
  } finally {
    client.release();
  }
});

// 8. File Upload
app.post('/upload', verifyAuth, async (c) => {
  try {
    const body = await c.req.parseBody();
    const file = body['file'] as File;
    if (!file) return c.json({ error: 'No file provided' }, 400);

    const user = c.get('user');
    const url = await storage.saveFile(file, user.id);
    return c.json({ success: true, url: `http://localhost:${port}${url}` });
  } catch (e) {
    console.error(e);
    return c.json({ error: 'Upload failed' }, 500);
  }
});

// 8a. File Retrieval (with decryption)
app.get('/files/:filename', verifyAuth, async (c) => {
  try {
    const filename = c.req.param('filename');

    // Security: prevent directory traversal attacks
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return c.json({ error: 'Invalid filename' }, 400);
    }

    const fileBuffer = await storage.getFile(filename);

    if (!fileBuffer) {
      return c.json({ error: 'File not found or corrupted' }, 404);
    }

    // Determine content type from filename extension
    const ext = filename.split('.').pop()?.toLowerCase();
    const contentTypes: { [key: string]: string } = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'mp4': 'video/mp4',
      'webm': 'video/webm',
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'ogg': 'audio/ogg'
    };

    const contentType = contentTypes[ext || ''] || 'application/octet-stream';

    return new Response(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, max-age=3600'
      }
    });
  } catch (e) {
    console.error('File retrieval error:', e);
    return c.json({ error: 'Error retrieving file' }, 500);
  }
});


// 9. Get Patients
app.get('/patients', verifyAuth, async (c) => {
  const user = c.get('user');
  if (user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
  const res = await pool.query(
    `SELECT id, email, name, role, caregiver_id as "caregiverId" FROM users WHERE caregiver_id = $1`,
    [user.id]
  );
  return c.json({ patients: res.rows });
});

// 9a. Update Patient
app.patch('/patients/:id', verifyAuth, async (c) => {
  const caregiver = c.get('user');
  const patientId = c.req.param('id');

  if (caregiver.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);

  try {
    const { name, email, password } = await c.req.json();
    const check = await pool.query(
      'SELECT id FROM users WHERE id = $1 AND caregiver_id = $2',
      [patientId, caregiver.id]
    );

    if (check.rows.length === 0) return c.json({ error: 'Patient not found or unauthorized' }, 404);

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name) { updates.push(`name = $${paramIndex++}`); values.push(name); }
    if (email) {
      const emailCheck = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, patientId]);
      if (emailCheck.rows.length > 0) return c.json({ error: 'Email already in use' }, 400);
      updates.push(`email = $${paramIndex++}`); values.push(email);
    }
    if (password) {
      const hash = auth.hashPassword(password);
      updates.push(`password_hash = $${paramIndex++}`); values.push(hash);
    }

    if (updates.length === 0) return c.json({ error: 'No fields to update' }, 400);

    values.push(patientId);
    const queryStr = `UPDATE users SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING id, email, name, role`;
    const res = await pool.query(queryStr, values);
    return c.json({ success: true, patient: res.rows[0] });
  } catch (error) {
    console.error('Update patient error:', error);
    return c.json({ error: 'Server error updating patient' }, 500);
  }
});

// 9b. Delete Patient
app.delete('/patients/:id', verifyAuth, async (c) => {
  const caregiver = c.get('user');
  const patientId = c.req.param('id');

  if (caregiver.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);

  try {
    const res = await pool.query(
      'DELETE FROM users WHERE id = $1 AND caregiver_id = $2 RETURNING id',
      [patientId, caregiver.id]
    );

    if (res.rowCount === 0) return c.json({ error: 'Patient not found or unauthorized' }, 404);
    return c.json({ success: true, message: 'Patient deleted successfully' });
  } catch (error) {
    console.error('Delete patient error:', error);
    if ((error as any).code === '23503') {
      return c.json({ error: 'Cannot delete patient because they have related records.' }, 400);
    }
    return c.json({ error: 'Server error deleting patient' }, 500);
  }
});

// 10. Progress Stats
app.get('/progress/:userId', verifyAuth, async (c) => {
  const user = c.get('user');
  const targetId = c.req.param('userId');

  if (targetId !== user.id) {
    if (user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
    const check = await pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [targetId, user.id]);
    if (check.rows.length === 0) return c.json({ error: 'Unauthorized' }, 403);
  }

  try {
    const stats = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM tasks WHERE patient_id = $1) as "totalTasks",
        (SELECT COUNT(*) FROM tasks WHERE patient_id = $1 AND completed = true) as "completedTasks",
        (SELECT COUNT(*) FROM journal_entries WHERE user_id = $1) as "journalEntries",
        (SELECT COUNT(*) FROM feedbacks WHERE user_id = $1) as "feedbackPractices"
    `, [targetId]);

    const data = stats.rows[0];
    const total = parseInt(data.totalTasks);
    const completed = parseInt(data.completedTasks);

    // Calculate completion rate
    const completionRate = total > 0 ? (completed / total) * 100 : 0;

    return c.json({
      totalTasks: total,
      completedTasks: completed,
      journalEntries: parseInt(data.journalEntries),
      feedbackPractices: parseInt(data.feedbackPractices),
      completionRate
    });
  } catch (error) {
    return c.json({ error: 'Error fetching stats' }, 500);
  }
});

// 11. Journal
app.post('/journal', verifyAuth, async (c) => {
  const { content, emotion, mediaUrls } = await c.req.json();
  const user = c.get('user');
  const res = await pool.query(
    `INSERT INTO journal_entries (user_id, content, emotion, media_urls) VALUES ($1, $2, $3, $4) RETURNING id`,
    [user.id, content, emotion, mediaUrls]
  );
  return c.json({ success: true, entry: res.rows[0] });
});

app.get('/journal', verifyAuth, async (c) => {
  const user = c.get('user');
  const patientId = c.req.query('patientId');
  let targetId = user.id;

  if (patientId && patientId !== user.id) {
    if (user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
    const check = await pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [patientId, user.id]);
    if (check.rows.length === 0) return c.json({ error: 'Unauthorized' }, 403);
    targetId = patientId;
  }

  const res = await pool.query(
    `SELECT id, content, emotion, media_urls as "mediaUrls", created_at as "createdAt" FROM journal_entries WHERE user_id = $1 ORDER BY created_at DESC`,
    [targetId]
  );
  return c.json({ entries: res.rows });
});

// 12. Feedback
app.post('/feedback', verifyAuth, async (c) => {
  const { type, content, mediaUrl, sentence } = await c.req.json();
  const user = c.get('user');
  const res = await pool.query(
    `INSERT INTO feedbacks (user_id, type, content, media_url, sentence) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [user.id, type, content, mediaUrl, sentence]
  );
  return c.json({ success: true, feedback: res.rows[0] });
});

app.get('/feedback', verifyAuth, async (c) => {
  const user = c.get('user');
  const patientId = c.req.query('patientId');
  let targetId = user.id;

  if (patientId && patientId !== user.id) {
    if (user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
    const check = await pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [patientId, user.id]);
    if (check.rows.length === 0) return c.json({ error: 'Unauthorized' }, 403);
    targetId = patientId;
  }

  const res = await pool.query(
    `SELECT id, type, content, media_url as "mediaUrl", sentence, created_at as "createdAt" FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC`,
    [targetId]
  );
  return c.json({ feedbacks: res.rows });
});

// 13. Settings
app.get('/settings', verifyAuth, async (c) => {
  const user = c.get('user');
  const res = await pool.query(
    `SELECT text_size as "textSize", high_contrast as "highContrast", voice_enabled as "voiceEnabled", text_to_speech as "textToSpeech" FROM user_settings WHERE user_id = $1`,
    [user.id]
  );
  return c.json({ settings: res.rows[0] || {} });
});

app.post('/settings', verifyAuth, async (c) => {
  const settings = await c.req.json();
  const user = c.get('user');
  await pool.query(
    `INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled, text_to_speech)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET
     text_size = $2, high_contrast = $3, voice_enabled = $4, text_to_speech = $5`,
    [user.id, settings.textSize, settings.highContrast, settings.voiceEnabled, settings.textToSpeech]
  );
  return c.json({ success: true });
});

// 14. Goals
app.post('/goals', verifyAuth, async (c) => {
  const { patientId, type, target } = await c.req.json();
  const user = c.get('user');
  if (patientId !== user.id && user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
  const res = await pool.query(
    `INSERT INTO goals (patient_id, type, target) VALUES ($1, $2, $3) RETURNING id`,
    [patientId || user.id, type, target]
  );
  return c.json({ success: true, goal: res.rows[0] });
});

app.get('/goals', verifyAuth, async (c) => {
  const patientId = c.req.query('patientId');
  const user = c.get('user');
  if (patientId && patientId !== user.id && user.role !== 'caregiver') return c.json({ error: 'Unauthorized' }, 403);
  const res = await pool.query('SELECT * FROM goals WHERE patient_id = $1', [patientId || user.id]);
  return c.json({ goals: res.rows });
});

// 15. SPA Fallback
app.get('*', serveStatic({ path: './public/index.html' }));

console.log(`🚀 Server running on port ${port}`);
serve({
  fetch: app.fetch,
  port
});