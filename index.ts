import express from 'express';
import pool from "./db.js";

const app = express();
const port = 3000;

app.get('/health', (req, res) => {
    pool.query('SELECT 1')
        .then(() => res.sendStatus(200))
        .catch(() => res.sendStatus(500));
});

app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});