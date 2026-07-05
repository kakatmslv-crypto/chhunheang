import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

let pool: mysql.Pool | null = null;

async function getMysqlPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT) || 3306,
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
    });
  }
  return pool;
}

async function runQuery(sql: string, params: any[] = []): Promise<any> {
  const dbPool = await getMysqlPool();
  const [results] = await dbPool.execute(sql, params);
  return results;
}

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));


// REST API ENDPOINTS

// -----------------------------------------------------------------------------
// REST API ENDPOINTS
// -----------------------------------------------------------------------------

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await runQuery('SELECT * FROM categories');
    res.json(categories);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { id, nameKh, nameEn } = req.body;
    await runQuery('INSERT INTO categories (id, name_kh, name_en) VALUES (?, ?, ?)', [id, nameKh, nameEn]);
    res.status(201).json({ id, nameKh, nameEn });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// BOOKS API
app.get('/api/books', async (req, res) => { res.json([]); });
app.post('/api/books', async (req, res) => { res.status(201).json({}); });
app.put('/api/books/:id', async (req, res) => { res.json({}); });
app.delete('/api/books/:id', async (req, res) => { res.json({ success: true }); });

// STUDENTS API
app.get('/api/students', async (req, res) => { res.json([]); });
app.post('/api/students', async (req, res) => { res.status(201).json({}); });
app.put('/api/students/:id', async (req, res) => { res.json({}); });
app.delete('/api/students/:id', async (req, res) => { res.json({ success: true }); });

// BORROW RECORDS API
app.get('/api/records', async (req, res) => { res.json([]); });
app.post('/api/records', async (req, res) => { res.status(201).json({}); });
app.put('/api/records/:id', async (req, res) => { res.json({}); });
app.delete('/api/records/:id', async (req, res) => { res.json({ success: true }); });

// WISHLIST API
app.get('/api/wishlist', async (req, res) => { res.json([]); });
app.post('/api/wishlist', async (req, res) => { res.status(201).json({}); });
app.put('/api/wishlist/:id', async (req, res) => { res.json({}); });
app.delete('/api/wishlist/:id', async (req, res) => { res.json({ success: true }); });

// ROLES API
app.get('/api/roles', async (req, res) => { res.json([]); });
app.post('/api/roles', async (req, res) => { res.status(201).json({}); });
app.put('/api/roles/:id', async (req, res) => { res.json({}); });
app.delete('/api/roles/:id', async (req, res) => { res.json({ success: true }); });

// USERS API
app.get('/api/users', async (req, res) => { res.json([]); });
app.post('/api/users', async (req, res) => { res.status(201).json({}); });
app.put('/api/users/:id', async (req, res) => { res.json({}); });
app.delete('/api/users/:id', async (req, res) => { res.json({ success: true }); });

// API ROUTES

// -----------------------------------------------------------------------------
// VITE OR STATIC FILE SERVING & SERVER LAUNCH
// -----------------------------------------------------------------------------
if (process.env.NODE_ENV !== 'production') {
  createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  }).then((vite) => {
    app.use(vite.middlewares);
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running in development on http://localhost:${PORT}`);
    });
  }).catch((err) => {
    console.error('Failed to start Vite dev server:', err);
  });
} else {
  const distPath = path.join(process.cwd(), 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running in production on http://localhost:${PORT}`);
  });
}
