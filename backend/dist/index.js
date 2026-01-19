"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_server_1 = require("@hono/node-server");
const serve_static_1 = require("@hono/node-server/serve-static");
const hono_1 = require("hono");
const cors_1 = require("hono/cors");
const logger_1 = require("hono/logger");
const db_1 = require("./db");
const utils_1 = require("./utils");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Initialize Hono with the custom Variables type
const app = new hono_1.Hono();
const port = parseInt(process.env.PORT || '3000');
// 1. Global Middleware
app.use('*', (0, cors_1.cors)({
    origin: 'http://localhost:5173', // Allow only your frontend
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowHeaders: ['Content-Type', 'Authorization'],
    exposeHeaders: ['Content-Length'],
    maxAge: 600,
    credentials: true,
}));
app.use('*', (0, logger_1.logger)());
// 2. Serve Uploaded Files (Images/Audio/Video)
app.use('/uploads/*', (0, serve_static_1.serveStatic)({ root: './' }));
// 3. Serve Frontend Assets (Built React App)
app.use('/assets/*', (0, serve_static_1.serveStatic)({ root: './public' }));
app.use('/*.ico', (0, serve_static_1.serveStatic)({ root: './public' }));
app.use('/*.png', (0, serve_static_1.serveStatic)({ root: './public' }));
app.use('/*.svg', (0, serve_static_1.serveStatic)({ root: './public' }));
// --- Auth Middleware ---
// Protects routes that require a logged-in user
async function verifyAuth(c, next) {
    const header = c.req.header('Authorization');
    const token = header?.split(' ')[1];
    if (!token) {
        return c.json({ error: 'No token provided' }, 401);
    }
    const user = utils_1.auth.verifyToken(token);
    if (!user) {
        return c.json({ error: 'Invalid token' }, 401);
    }
    // Attach user to the context so routes can use it
    // TypeScript now allows this because of the Variables type above
    c.set('user', user);
    await next();
}
// --- API ROUTES ---
// 1. Login
app.post('/login', async (c) => {
    const { email, password } = await c.req.json();
    const res = await db_1.pool.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = res.rows[0];
    if (!user || !utils_1.auth.comparePassword(password, user.password_hash)) {
        return c.json({ error: 'Invalid credentials' }, 401);
    }
    const token = utils_1.auth.generateToken({ id: user.id, email: user.email, role: user.role });
    return c.json({
        success: true,
        token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role
        }
    });
});
// 2. Signup
app.post('/signup', async (c) => {
    try {
        const { email, password, name, role } = await c.req.json();
        // Check if user exists
        const check = await db_1.pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (check.rows.length > 0) {
            return c.json({ error: 'User already exists' }, 400);
        }
        const hash = utils_1.auth.hashPassword(password);
        const client = await db_1.pool.connect();
        try {
            await client.query('BEGIN');
            const userRes = await client.query(`INSERT INTO users (email, password_hash, name, role) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, name, role, created_at as "createdAt"`, [email, hash, name, role]);
            const newUser = userRes.rows[0];
            // Create default settings for patients
            if (role === 'patient') {
                await client.query(`INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled)
           VALUES ($1, 'large', false, true)`, [newUser.id]);
            }
            await client.query('COMMIT');
            const token = utils_1.auth.generateToken({ id: newUser.id, email: newUser.email, role: newUser.role });
            return c.json({ success: true, user: newUser, token });
        }
        catch (e) {
            await client.query('ROLLBACK');
            throw e;
        }
        finally {
            client.release();
        }
    }
    catch (error) {
        console.error(error);
        return c.json({ error: 'Server error' }, 500);
    }
});
// 3. Create Patient (Caregiver Only)
app.post('/create-patient', verifyAuth, async (c) => {
    const caregiver = c.get('user');
    if (caregiver.role !== 'caregiver')
        return c.json({ error: 'Unauthorized' }, 403);
    const { email, password, name } = await c.req.json();
    const hash = utils_1.auth.hashPassword(password);
    try {
        const client = await db_1.pool.connect();
        try {
            await client.query('BEGIN');
            const res = await client.query(`INSERT INTO users (email, password_hash, name, role, caregiver_id)
         VALUES ($1, $2, $3, 'patient', $4) RETURNING id, email, name`, [email, hash, name, caregiver.id]);
            await client.query(`INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled)
         VALUES ($1, 'large', false, true)`, [res.rows[0].id]);
            await client.query('COMMIT');
            return c.json({ success: true, patient: res.rows[0] });
        }
        catch (e) {
            await client.query('ROLLBACK');
            throw e;
        }
        finally {
            client.release();
        }
    }
    catch (error) {
        return c.json({ error: 'Error creating patient' }, 500);
    }
});
// 4. Profile
app.get('/profile', verifyAuth, async (c) => {
    const user = c.get('user');
    const res = await db_1.pool.query(`SELECT id, email, name, role, caregiver_id as "caregiverId", created_at as "createdAt" 
     FROM users WHERE id = $1`, [user.id]);
    return c.json({ profile: res.rows[0] });
});
// 5. Create Task
app.post('/tasks', verifyAuth, async (c) => {
    const { title, description, patientId, subtasks } = await c.req.json();
    const user = c.get('user');
    if (user.role !== 'caregiver')
        return c.json({ error: 'Unauthorized' }, 403);
    const client = await db_1.pool.connect();
    try {
        await client.query('BEGIN');
        // Insert Task
        const taskRes = await client.query(`INSERT INTO tasks (title, description, patient_id, caregiver_id)
       VALUES ($1, $2, $3, $4) 
       RETURNING id, title, description, patient_id as "patientId", completed, created_at as "createdAt"`, [title, description, patientId, user.id]);
        const task = taskRes.rows[0];
        // Insert Subtasks
        if (subtasks && subtasks.length > 0) {
            for (let i = 0; i < subtasks.length; i++) {
                await client.query(`INSERT INTO subtasks (task_id, title, sort_order) VALUES ($1, $2, $3)`, [task.id, subtasks[i].title, i]);
            }
        }
        await client.query('COMMIT');
        task.subtasks = subtasks || [];
        return c.json({ success: true, task });
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error(error);
        return c.json({ error: 'Server error' }, 500);
    }
    finally {
        client.release();
    }
});
// 6. Get Tasks
app.get('/tasks', verifyAuth, async (c) => {
    const user = c.get('user');
    console.log(`🔍 GET /tasks request from User: ${user.id} (${user.role})`);
    let queryStr = '';
    let params = [];
    if (user.role === 'patient') {
        // Patient View
        queryStr = `
      SELECT t.id, t.title, t.description, t.patient_id as "patientId", 
             t.caregiver_id as "caregiverId", t.completed, t.photo_url as "photoUrl", 
             t.created_at as "createdAt"
      FROM tasks t
      WHERE t.patient_id = $1
      ORDER BY t.created_at DESC
    `;
        params = [user.id];
    }
    else {
        // Caregiver View
        queryStr = `
      SELECT t.id, t.title, t.description, t.patient_id as "patientId", 
             t.caregiver_id as "caregiverId", t.completed, t.photo_url as "photoUrl", 
             t.created_at as "createdAt", u.name as "patientName"
      FROM tasks t
      LEFT JOIN users u ON t.patient_id = u.id
      WHERE t.caregiver_id = $1
      ORDER BY t.created_at DESC
    `;
        params = [user.id];
    }
    try {
        // Debug log to check if params are actually empty
        console.log('📝 Executing Query with params:', params);
        // CRITICAL: Ensure 'params' is passed as the second argument here!
        const tasksRes = await db_1.pool.query(queryStr, params);
        const tasks = tasksRes.rows;
        // Get subtasks for each task
        for (const task of tasks) {
            const subRes = await db_1.pool.query(`SELECT id, title, completed, photo_url as "photoUrl" FROM subtasks WHERE task_id = $1 ORDER BY sort_order ASC`, [task.id]);
            task.subtasks = subRes.rows;
        }
        return c.json({ tasks });
    }
    catch (error) {
        console.error('❌ CRITICAL DATABASE ERROR:', error);
        return c.json({ error: 'Failed to fetch tasks' }, 500);
    }
});
// 7. Complete Task
app.patch('/tasks/:id/complete', verifyAuth, async (c) => {
    const taskId = c.req.param('id');
    const { subtaskIndex, photoUrl } = await c.req.json();
    const client = await db_1.pool.connect();
    try {
        await client.query('BEGIN');
        if (subtaskIndex !== undefined) {
            // Find the specific subtask by order
            const subRes = await client.query('SELECT id FROM subtasks WHERE task_id = $1 ORDER BY sort_order ASC', [taskId]);
            const subtasks = subRes.rows;
            if (subtasks[subtaskIndex]) {
                await client.query(`UPDATE subtasks SET completed = true, completed_at = NOW(), photo_url = $1 WHERE id = $2`, [photoUrl, subtasks[subtaskIndex].id]);
            }
            // Check if all subtasks are complete
            const checkRes = await client.query('SELECT COUNT(*) as total, SUM(CASE WHEN completed THEN 1 ELSE 0 END) as done FROM subtasks WHERE task_id = $1', [taskId]);
            if (checkRes.rows[0].total > 0 && checkRes.rows[0].total == checkRes.rows[0].done) {
                await client.query('UPDATE tasks SET completed = true, completed_at = NOW() WHERE id = $1', [taskId]);
            }
        }
        else {
            // Complete main task directly
            await client.query(`UPDATE tasks SET completed = true, completed_at = NOW(), photo_url = $1 WHERE id = $2`, [photoUrl, taskId]);
        }
        await client.query('COMMIT');
        const updatedTaskRes = await db_1.pool.query(`SELECT id, completed FROM tasks WHERE id = $1`, [taskId]);
        return c.json({ success: true, task: updatedTaskRes.rows[0] });
    }
    catch (e) {
        await client.query('ROLLBACK');
        return c.json({ error: 'Error completing task' }, 500);
    }
    finally {
        client.release();
    }
});
// 8. File Upload
app.post('/upload', verifyAuth, async (c) => {
    try {
        const body = await c.req.parseBody();
        const file = body['file'];
        if (!file)
            return c.json({ error: 'No file provided' }, 400);
        const user = c.get('user');
        const url = await utils_1.storage.saveFile(file, user.id);
        // Returns local URL: http://localhost:3000/uploads/filename.jpg
        return c.json({
            success: true,
            url: `http://localhost:${port}${url}`
        });
    }
    catch (e) {
        console.error(e);
        return c.json({ error: 'Upload failed' }, 500);
    }
});
// 9. Get Patients (Caregiver only)
app.get('/patients', verifyAuth, async (c) => {
    const user = c.get('user');
    if (user.role !== 'caregiver')
        return c.json({ error: 'Unauthorized' }, 403);
    const res = await db_1.pool.query(`SELECT id, email, name, role, caregiver_id as "caregiverId" FROM users WHERE caregiver_id = $1`, [user.id]);
    return c.json({ patients: res.rows });
});
// 9a. Update Patient (Caregiver only)
app.patch('/patients/:id', verifyAuth, async (c) => {
    const caregiver = c.get('user');
    const patientId = c.req.param('id');
    // 1. Authorization check
    if (caregiver.role !== 'caregiver') {
        return c.json({ error: 'Unauthorized' }, 403);
    }
    try {
        const { name, email, password } = await c.req.json();
        // 2. Ownership Check: Ensure this patient belongs to this caregiver
        const check = await db_1.pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [patientId, caregiver.id]);
        if (check.rows.length === 0) {
            return c.json({ error: 'Patient not found or unauthorized' }, 404);
        }
        // 3. Build dynamic update query
        const updates = [];
        const values = [];
        let paramIndex = 1;
        if (name) {
            updates.push(`name = $${paramIndex++}`);
            values.push(name);
        }
        if (email) {
            // Optional: Check if email is already taken by another user
            const emailCheck = await db_1.pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, patientId]);
            if (emailCheck.rows.length > 0) {
                return c.json({ error: 'Email already in use' }, 400);
            }
            updates.push(`email = $${paramIndex++}`);
            values.push(email);
        }
        if (password) {
            const hash = utils_1.auth.hashPassword(password);
            updates.push(`password_hash = $${paramIndex++}`);
            values.push(hash);
        }
        if (updates.length === 0) {
            return c.json({ error: 'No fields to update' }, 400);
        }
        // Add patientId as the last parameter for the WHERE clause
        values.push(patientId);
        const queryStr = `
      UPDATE users 
      SET ${updates.join(', ')} 
      WHERE id = $${paramIndex} 
      RETURNING id, email, name, role
    `;
        const res = await db_1.pool.query(queryStr, values);
        return c.json({ success: true, patient: res.rows[0] });
    }
    catch (error) {
        console.error('Update patient error:', error);
        return c.json({ error: 'Server error updating patient' }, 500);
    }
});
// 9b. Delete Patient (Caregiver only)
app.delete('/patients/:id', verifyAuth, async (c) => {
    const caregiver = c.get('user');
    const patientId = c.req.param('id');
    // 1. Authorization check
    if (caregiver.role !== 'caregiver') {
        return c.json({ error: 'Unauthorized' }, 403);
    }
    try {
        // 2. Delete Operation (checks ownership in the WHERE clause)
        // Note: Because your schema uses "ON DELETE CASCADE", this will automatically
        // remove the patient's tasks, journal entries, settings, etc.
        const res = await db_1.pool.query('DELETE FROM users WHERE id = $1 AND caregiver_id = $2 RETURNING id', [patientId, caregiver.id]);
        if (res.rowCount === 0) {
            return c.json({ error: 'Patient not found or unauthorized' }, 404);
        }
        return c.json({ success: true, message: 'Patient deleted successfully' });
    }
    catch (error) {
        console.error('Delete patient error:', error);
        // Check for foreign key constraint violations if CASCADE is missing
        if (error.code === '23503') {
            return c.json({ error: 'Cannot delete patient because they have related records (tasks, etc.) that were not automatically cleaned up.' }, 400);
        }
        return c.json({ error: 'Server error deleting patient' }, 500);
    }
});
// 10. Progress Stats
app.get('/progress/:userId', verifyAuth, async (c) => {
    const user = c.get('user');
    const targetId = c.req.param('userId');
    // Security check: Caregivers can only view their own patients
    if (targetId !== user.id) {
        if (user.role !== 'caregiver')
            return c.json({ error: 'Unauthorized' }, 403);
        const check = await db_1.pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [targetId, user.id]);
        if (check.rows.length === 0)
            return c.json({ error: 'Unauthorized' }, 403);
    }
    // Run queries in parallel for speed
    const [totalTasks, completedTasks, journalEntries, feedbacks] = await Promise.all([
        db_1.pool.query('SELECT COUNT(*) FROM tasks WHERE patient_id = $1', [targetId]),
        db_1.pool.query('SELECT COUNT(*) FROM tasks WHERE patient_id = $1 AND completed = true', [targetId]),
        db_1.pool.query('SELECT COUNT(*) FROM journal_entries WHERE user_id = $1', [targetId]),
        db_1.pool.query('SELECT COUNT(*) FROM feedbacks WHERE user_id = $1', [targetId])
    ]);
    const total = parseInt(totalTasks.rows[0].count);
    const completed = parseInt(completedTasks.rows[0].count);
    return c.json({
        totalTasks: total,
        completedTasks: completed,
        journalEntries: parseInt(journalEntries.rows[0].count),
        feedbackPractices: parseInt(feedbacks.rows[0].count),
        completionRate: total > 0 ? (completed / total) * 100 : 0
    });
});
// 11. Journal (Private to user)
app.post('/journal', verifyAuth, async (c) => {
    const { content, emotion, mediaUrls } = await c.req.json();
    const user = c.get('user');
    const res = await db_1.pool.query(`INSERT INTO journal_entries (user_id, content, emotion, media_urls)
     VALUES ($1, $2, $3, $4) RETURNING id`, [user.id, content, emotion, mediaUrls]);
    return c.json({ success: true, entry: res.rows[0] });
});
app.get('/journal', verifyAuth, async (c) => {
    const user = c.get('user');
    const res = await db_1.pool.query(`SELECT id, content, emotion, media_urls as "mediaUrls", created_at as "createdAt"
     FROM journal_entries WHERE user_id = $1 ORDER BY created_at DESC`, [user.id]);
    return c.json({ entries: res.rows });
});
// 12. Feedback (Shared with Caregiver)
app.post('/feedback', verifyAuth, async (c) => {
    const { type, content, mediaUrl, sentence } = await c.req.json();
    const user = c.get('user');
    const res = await db_1.pool.query(`INSERT INTO feedbacks (user_id, type, content, media_url, sentence)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`, [user.id, type, content, mediaUrl, sentence]);
    return c.json({ success: true, feedback: res.rows[0] });
});
app.get('/feedback', verifyAuth, async (c) => {
    const user = c.get('user');
    const patientId = c.req.query('patientId');
    let targetId = user.id;
    // If caregiver requesting patient data
    if (patientId && patientId !== user.id) {
        if (user.role !== 'caregiver')
            return c.json({ error: 'Unauthorized' }, 403);
        const check = await db_1.pool.query('SELECT id FROM users WHERE id = $1 AND caregiver_id = $2', [patientId, user.id]);
        if (check.rows.length === 0)
            return c.json({ error: 'Unauthorized' }, 403);
        targetId = patientId;
    }
    const res = await db_1.pool.query(`SELECT id, type, content, media_url as "mediaUrl", sentence, created_at as "createdAt"
     FROM feedbacks WHERE user_id = $1 ORDER BY created_at DESC`, [targetId]);
    return c.json({ feedbacks: res.rows });
});
// 13. Settings
app.get('/settings', verifyAuth, async (c) => {
    const user = c.get('user');
    const res = await db_1.pool.query(`SELECT text_size as "textSize", high_contrast as "highContrast", voice_enabled as "voiceEnabled", text_to_speech as "textToSpeech"
     FROM user_settings WHERE user_id = $1`, [user.id]);
    return c.json({ settings: res.rows[0] || {} });
});
app.post('/settings', verifyAuth, async (c) => {
    const settings = await c.req.json();
    const user = c.get('user');
    await db_1.pool.query(`INSERT INTO user_settings (user_id, text_size, high_contrast, voice_enabled, text_to_speech)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id) DO UPDATE SET
     text_size = $2, high_contrast = $3, voice_enabled = $4, text_to_speech = $5`, [user.id, settings.textSize, settings.highContrast, settings.voiceEnabled, settings.textToSpeech]);
    return c.json({ success: true });
});
// 14. Goals
app.post('/goals', verifyAuth, async (c) => {
    const { patientId, type, target } = await c.req.json();
    const user = c.get('user');
    if (patientId !== user.id && user.role !== 'caregiver') {
        return c.json({ error: 'Unauthorized' }, 403);
    }
    const res = await db_1.pool.query(`INSERT INTO goals (patient_id, type, target) VALUES ($1, $2, $3) RETURNING id`, [patientId || user.id, type, target]);
    return c.json({ success: true, goal: res.rows[0] });
});
app.get('/goals', verifyAuth, async (c) => {
    const patientId = c.req.query('patientId');
    const user = c.get('user');
    if (patientId && patientId !== user.id && user.role !== 'caregiver') {
        return c.json({ error: 'Unauthorized' }, 403);
    }
    const res = await db_1.pool.query('SELECT * FROM goals WHERE patient_id = $1', [patientId || user.id]);
    return c.json({ goals: res.rows });
});
// 15. SPA Fallback (Serve React index.html for unknown routes)
// This allows React Router to handle /dashboard, /login, etc.
app.get('*', (0, serve_static_1.serveStatic)({ path: './public/index.html' }));
console.log(`🚀 Server running on port ${port}`);
(0, node_server_1.serve)({
    fetch: app.fetch,
    port
});
