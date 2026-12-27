import { beforeAll, expect, test } from 'vitest';
import request from 'supertest';
import app from './app.js';

const ivan = { email: 'ivan@example.com', password: 'secret123' };
const maria = { email: 'maria@example.com', password: 'secret456' };

beforeAll(async () => {
    await request(app).post('/register').send(ivan);
    await request(app).post('/register').send(maria);
});

test('health returns 200', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
});

test('creating a link without login returns 401', async () => {
    const res = await request(app)
        .post('/links')
        .send({ url: 'https://google.com' });
        
    expect(res.status).toBe(401);
});

test('an invalid url returns 400', async () => {
    const agent = request.agent(app);

    await agent
        .post('/login')
        .send(ivan);

    const res = await agent
        .post('/links')
        .send({ url: 'hello' });   
        
    expect(res.status).toBe(400);
});

test('a wrong password returns 401', async () => {
    const res = await request(app)
        .post('/login')
        .send({ email: 'ivan@example.com', password: '123' });
        
    expect(res.status).toBe(401);
});

test('a deleted link stops working', async () => {
    const agent = request.agent(app);

    await agent
        .post('/login')
        .send(ivan);
        
    const created = await agent
        .post('/links')
        .send({ url: 'https://google.com' });

    const list = await agent
        .get('/links');   

    const link = list.body.result.find((l: any) => l.code === created.body.code);

    await agent.delete(`/links/${link.id}`);

    const res = await request(app).get(`/${created.body.code}`);

    expect(res.status).toBe(404);
});

test('you can\'t delete someone else\'s link', async () => {
    const agent1 = request.agent(app);

    await agent1
        .post('/login')
        .send(ivan);
        
    const agent2 = request.agent(app);

    await agent2
        .post('/login')
        .send(maria);

    const created1 = await agent1
        .post('/links')
        .send({ url: 'https://google.com' });

    const list1 = await agent1
        .get('/links');   

    const link1 = list1.body.result.find((l: any) => l.code === created1.body.code);

    const res = await agent2.delete(`/links/${link1.id}`);

    expect(res.status).toBe(404);

    const workingLink = await request(app).get(`/${created1.body.code}`);

    expect(workingLink.status).toBe(302);
});
