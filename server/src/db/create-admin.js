require('dotenv').config();
const bcrypt = require('bcrypt');
const pool = require('./pool');

async function main() {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';

    if (!email || !password || password.length < 8) {
        console.error('Usage: ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=<min-8-chars> node src/db/create-admin.js');
        process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
        `INSERT INTO users (email, password_hash, role)
         VALUES ($1, $2, 'admin')
         ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash
         RETURNING id, email, role`,
        [email, passwordHash]
    );
    console.log('Admin account ready:', rows[0]);
    await pool.end();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
