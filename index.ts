import express from 'express';
import pool from "./db.js";
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';

const app = express();
app.use(express.json());
app.use(cookieParser());

const port = 3000;

app.get('/health', (req, res) => {
    pool.query('SELECT 1')
        .then(() => res.sendStatus(200))
        .catch(() => res.sendStatus(500));
});

app.post('/links', (req, res) => {
    const url = req.body?.url;

    if (!URL.canParse(url) || !(["http:", "https:"].includes(new URL(url).protocol))){
        res.status(400).json({ error: 'Invalid URL' })
        return;
    }

    const code = randomBytes(5).toString('base64url');

    pool.query('INSERT INTO links (code, original_url) VALUES ($1, $2)', [code, url])
        .then(() => res.status(201).json({ url, code }))
        .catch(() => res.sendStatus(500));
});

app.post('/register', (req, res) => {
    const email = req.body?.email;
    const password = req.body?.password;

    if (!email || !password){
        res.status(400).json({ error: 'Invalid email or password' });
        return;
    }

    bcrypt.hash(password, 10)
        .then((hash) => {
            return pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [email, hash])
        })
        .then(() => res.status(201).json({ email }))
        .catch((err) => {
            if (err.code === '23505') {
                res.status(409).json({ error: 'Email already registered' });
                return;
            }
            console.error(err)
            res.sendStatus(500)
        });
});

app.post('/login', (req, res) => {
    const email = req.body?.email;
    const password = req.body?.password;

    if (!email || !password){
        res.status(400).json({ error: 'Invalid email or password' });
        return;
    }

    pool.query('SELECT id, password_hash FROM users WHERE email = $1', [email])
        .then((result) => {
            if (result.rows.length == 0) {
                res.status(401).json({ error: 'Wrong email or password' });
                return;
            } else {
                return bcrypt.compare(password, result.rows[0].password_hash) 
                    .then((isMatch) => {
                        if (!isMatch) {
                            res.status(401).json({ error: 'Wrong email or password' });
                            return;
                        } 

                        const token = randomBytes(32).toString('base64url')

                        return pool.query(
                            "INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')",
                            [token, result.rows[0].id]
                        )
                        .then(() => {
                            res.cookie('session', token, {
                                httpOnly: true,
                                sameSite: 'lax',
                                maxAge: 7 * 24 * 60 * 60 * 1000
                            });

                            res.status(200).json({ email });
                        })                        
                    })
            }
        })
        .catch((err) => {
            console.error(err)
            res.sendStatus(500)
        });
});

app.post('/logout', (req, res) => {
    const token = req.cookies.session;

    pool.query("DELETE FROM sessions WHERE token = $1", [token])
        .then(() => {
            res.clearCookie('session');
            res.sendStatus(204);
        })
        .catch((err) => {
            console.error(err);
            res.sendStatus(500);
        });
});

app.get('/:code', (req, res) => {
    const code = req.params.code;

    pool.query('UPDATE links SET clicks = clicks + 1 WHERE code = $1 RETURNING original_url', [code])
        .then((result) => {
            if (result.rows.length == 0) {
                res.sendStatus(404);
            } else {
                res.redirect(result.rows[0].original_url)
            }
        })
        .catch(() => res.sendStatus(500));
});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});