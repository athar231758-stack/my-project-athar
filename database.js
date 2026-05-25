const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const bcrypt = require('bcryptjs');

async function initDb() {
    const db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    // Create Tables
    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT,
            price TEXT,
            stock TEXT,
            stockClass TEXT,
            image TEXT
        );

        CREATE TABLE IF NOT EXISTS leads (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT,
            name TEXT,
            email TEXT,
            phone TEXT,
            details TEXT,
            status TEXT DEFAULT 'New'
        );

        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            customer TEXT NOT NULL,
            items TEXT,
            total TEXT,
            status TEXT,
            statusClass TEXT
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT
        );
    `);

    // Seed Admin User if not exists
    const admin = await db.get('SELECT * FROM users WHERE username = ?', ['admin']);
    if (!admin) {
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await db.run('INSERT INTO users (username, password) VALUES (?, ?)', ['admin', hashedPassword]);
        console.log('Admin user created: admin / admin123');
    }

    // Seed Products if empty
    const productCount = await db.get('SELECT COUNT(*) as count FROM products');
    if (productCount.count === 0) {
        const defaultProducts = [
            { name: "Interlocking Pavers", category: "Pavers", price: "$4.50", stock: "In Stock", stockClass: "completed", image: "assets/pavers_product.jpg" },
            { name: "Hollow Concrete Blocks", category: "Structural", price: "$8.20", stock: "In Stock", stockClass: "completed", image: "assets/blocks_product.jpg" },
            { name: "Retaining Wall Units", category: "Retaining Walls", price: "$15.00", stock: "Low Stock", stockClass: "pending", image: "assets/retaining_product.jpg" },
            { name: "Heavy Duty Kerb Stones", category: "Kerbs & Edging", price: "$12.50", stock: "In Stock", stockClass: "completed", image: "assets/kerb_product.jpg" }
        ];

        for (const p of defaultProducts) {
            await db.run(
                'INSERT INTO products (name, category, price, stock, stockClass, image) VALUES (?, ?, ?, ?, ?, ?)',
                [p.name, p.category, p.price, p.stock, p.stockClass, p.image]
            );
        }
        console.log('Default products seeded.');
    }

    // Seed Orders if empty
    const orderCount = await db.get('SELECT COUNT(*) as count FROM orders');
    if (orderCount.count === 0) {
        const defaultOrders = [
            { id: "ORD-9204", customer: "BuildTech Corp", items: "120x Hollow Blocks", total: "$1,084", status: "Delivered", statusClass: "completed" },
            { id: "ORD-9205", customer: "EverGreen Landscaping", items: "80x Retaining Wall Units", total: "$1,200", status: "In Transit", statusClass: "pending" },
            { id: "ORD-9206", customer: "City Council Paving", items: "500x Kerb Stones", total: "$6,250", status: "Processing", statusClass: "pending" }
        ];

        for (const o of defaultOrders) {
            await db.run(
                'INSERT INTO orders (id, customer, items, total, status, statusClass) VALUES (?, ?, ?, ?, ?, ?)',
                [o.id, o.customer, o.items, o.total, o.status, o.statusClass]
            );
        }
        console.log('Default orders seeded.');
    }

    return db;
}

module.exports = { initDb };
