import express from 'express';
import pool from "./db.js";
import { randomBytes } from 'node:crypto';

const app = express();
app.use(express.json());

const port = 3000;

app.get('/health', (req, res) => {
    pool.query('SELECT 1')
        .then(() => res.sendStatus(200))
        .catch(() => res.sendStatus(500));
});

app.post('/links', (req, res) => {
    const url = req.body.url;
    const code = randomBytes(5).toString('base64url');

    pool.query('INSERT INTO links (code, original_url) VALUES ($1, $2)', [code, url])
        .then(() => res.status(201).json({ url, code }))
        .catch(() => res.sendStatus(500));
});

app.get('/:code', (req, res) => {
    const code = req.params.code;

    pool.query('SELECT original_url FROM links WHERE code = $1', [code])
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