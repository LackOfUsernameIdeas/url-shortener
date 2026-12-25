import { Pool } from "pg";
export default new Pool({
    host: 'localhost',
    port: 5433,
    user: 'postgres',
    password: 'test123',
    database: 'url_shortener'
});