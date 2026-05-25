require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { initDb } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'atcon_secret_key_2026';

app.use(cors());
app.use(express.json());

// Serve static files from the frontend directory
app.use(express.static(path.join(__dirname, 'masonry-website')));

let db;

// Middleware to protect routes
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// --- AUTH ROUTES ---
app.post('/api/login', async (req, res) => {
    const { username, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE username = ?', [username]);

    if (user && await bcrypt.compare(password, user.password)) {
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token });
    } else {
        res.status(401).json({ message: 'Invalid credentials' });
    }
});

// --- PRODUCT ROUTES ---
app.get('/api/products', async (req, res) => {
    const products = await db.all('SELECT * FROM products');
    res.json(products);
});

app.post('/api/products', authenticateToken, async (req, res) => {
    const { name, category, price, stock, stockClass, image } = req.body;
    const result = await db.run(
        'INSERT INTO products (name, category, price, stock, stockClass, image) VALUES (?, ?, ?, ?, ?, ?)',
        [name, category, price, stock || 'In Stock', stockClass || 'completed', image || 'assets/pavers_product.jpg']
    );
    res.json({ id: result.lastID });
});

app.put('/api/products/:id', authenticateToken, async (req, res) => {
    const { name, price, stock, stockClass } = req.body;
    await db.run(
        'UPDATE products SET name = ?, price = ?, stock = ?, stockClass = ? WHERE id = ?',
        [name, price, stock, stockClass, req.params.id]
    );
    res.json({ success: true });
});

app.delete('/api/products/:id', authenticateToken, async (req, res) => {
    await db.run('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

// --- LEADS ROUTES ---
app.get('/api/leads', authenticateToken, async (req, res) => {
    const leads = await db.all('SELECT * FROM leads ORDER BY id DESC');
    res.json(leads);
});

app.post('/api/leads', async (req, res) => {
    const { name, email, phone, details } = req.body;
    const date = new Date().toLocaleDateString();
    const result = await db.run(
        'INSERT INTO leads (date, name, email, phone, details) VALUES (?, ?, ?, ?, ?)',
        [date, name, email, phone || '', details]
    );
    res.json({ id: result.lastID });
});

app.put('/api/leads/:id', authenticateToken, async (req, res) => {
    const { status } = req.body;
    await db.run('UPDATE leads SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true });
});

app.delete('/api/leads/:id', authenticateToken, async (req, res) => {
    await db.run('DELETE FROM leads WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

// --- ORDER ROUTES ---
app.get('/api/orders', authenticateToken, async (req, res) => {
    const orders = await db.all('SELECT * FROM orders');
    res.json(orders);
});

app.put('/api/orders/:id', authenticateToken, async (req, res) => {
    const { status, statusClass } = req.body;
    await db.run(
        'UPDATE orders SET status = ?, statusClass = ? WHERE id = ?',
        [status, statusClass, req.params.id]
    );
    res.json({ success: true });
});

app.delete('/api/orders/:id', authenticateToken, async (req, res) => {
    await db.run('DELETE FROM orders WHERE id = ?', [req.params.id]);
    res.json({ success: true });
});

// Catch-all to serve the frontend for any other route (SPA style if needed)
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'masonry-website', 'index.html'));
});

// Initialize DB and start server
initDb().then(database => {
    db = database;
    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
});
