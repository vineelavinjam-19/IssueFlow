import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User';
import Ticket from '../src/models/Ticket';
import Activity from '../src/models/Activity';
import { UserRole } from '../src/config/constants';

let mongo: MongoMemoryServer;
let app: typeof import('../src/app').default;
let employeeToken: string;
let secondToken: string;
let adminToken: string;

const incident = {
  title: 'Network failure',
  description: 'Unable to connect to the network',
  priority: 'High',
  category: 'Network'
};

const bearer = (token: string) => `Bearer ${token}`;

beforeAll(async () => {
  process.env.JWT_SECRET = 'issueflow-ticket-test-secret';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), {
      runtimeAdapters: { os: require('node:os') },
      serverSelectionTimeoutMS: 5000
    } as mongoose.ConnectOptions);
  app = (await import('../src/app')).default;
});

beforeEach(async () => {
  await Activity.deleteMany({});
  await Ticket.deleteMany({});
  await User.deleteMany({});

  const first = await request(app).post('/api/auth/register').send({
    name: 'Employee One',
    email: 'first@example.com',
    password: 'password123'
  });

  const second = await request(app).post('/api/auth/register').send({
    name: 'Employee Two',
    email: 'second@example.com',
    password: 'password123'
  });

  employeeToken = first.body.data.token;
  secondToken = second.body.data.token;

  await User.create({
    name: 'Test Admin',
    email: 'admin@example.com',
    passwordHash: await bcrypt.hash('adminpassword123', 10),
    role: UserRole.ADMIN
  });

  const admin = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'adminpassword123'
  });

  adminToken = admin.body.data.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

async function createTicket(token = employeeToken) {
  const res = await request(app)
    .post('/api/tickets')
    .set('Authorization', bearer(token))
    .send(incident);

  expect(res.status).toBe(201);
  return res.body.data.ticket;
}

describe('Ticket API', () => {
  it('creates a ticket with an eight-hour SLA', async () => {
    const ticket = await createTicket();

    expect(
      new Date(ticket.dueAt).getTime() -
      new Date(ticket.createdAt).getTime()
    ).toBe(8 * 3600000);
  });

  it('rejects invalid ticket data', async () => {
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', bearer(employeeToken))
      .send({ title: '' });

    expect(res.status).toBe(400);
  });

  it('prevents employees from viewing another employee ticket', async () => {
    const ticket = await createTicket();

    const res = await request(app)
      .get(`/api/tickets/${ticket._id}`)
      .set('Authorization', bearer(secondToken));

    expect(res.status).toBe(403);
  });

  it('preserves employee authorization during search', async () => {
    await createTicket(employeeToken);
    await createTicket(secondToken);

    const res = await request(app)
      .get('/api/tickets?search=Network')
      .set('Authorization', bearer(employeeToken));

    expect(res.status).toBe(200);
    expect(res.body.data.tickets).toHaveLength(1);
  });

  it('prevents employees from changing ticket priority', async () => {
    const ticket = await createTicket();

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set('Authorization', bearer(employeeToken))
      .send({ priority: 'Critical' });

    expect(res.status).toBe(403);
  });

  it('allows admin priority updates and preserves original SLA', async () => {
    const ticket = await createTicket();

    const res = await request(app)
      .patch(`/api/tickets/${ticket._id}`)
      .set('Authorization', bearer(adminToken))
      .send({ priority: 'Critical' });

    expect(res.status).toBe(200);

    const updated = res.body.data.ticket;

    expect(updated.originalDueAt).toBe(ticket.originalDueAt);

    expect(
      new Date(updated.dueAt).getTime() -
      new Date(updated.createdAt).getTime()
    ).toBe(2 * 3600000);
  });

  it('detects overdue tickets in dashboard statistics', async () => {
    const ticket = await createTicket();

    await Ticket.findByIdAndUpdate(ticket._id, {
      dueAt: new Date(Date.now() - 3600000)
    });

    const res = await request(app)
      .get('/api/tickets/stats')
      .set('Authorization', bearer(adminToken));

    expect(res.status).toBe(200);
    expect(res.body.data.stats.overdue).toBe(1);
  });

  it('allows admins to delete tickets', async () => {
    const ticket = await createTicket();

    const res = await request(app)
      .delete(`/api/tickets/${ticket._id}`)
      .set('Authorization', bearer(adminToken));

    expect(res.status).toBe(200);
    expect(await Ticket.findById(ticket._id)).toBeNull();
  });
});
