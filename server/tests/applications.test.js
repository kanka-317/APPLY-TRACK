const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const Application = require('../models/Application');

function dayOffsetIso(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function createAuthenticatedAgent(name, email) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { agent, user: res.body.user };
}

describe('Applications API (/api/applications)', () => {
  const nonExistentId = '000000000000000000000000';

  describe('Unauthorized access', () => {
    it('returns 401 when unauthenticated', async () => {
      const listRes = await request(app).get('/api/applications');
      const statsRes = await request(app).get('/api/applications/stats');
      const createRes = await request(app)
        .post('/api/applications')
        .send({ company: 'Stripe', role: 'SWE Intern' });
      const getOneRes = await request(app).get(`/api/applications/${nonExistentId}`);
      const updateRes = await request(app)
        .patch(`/api/applications/${nonExistentId}`)
        .send({ status: 'OA' });
      const deleteRes = await request(app).delete(`/api/applications/${nonExistentId}`);

      expect(listRes.status).toBe(401);
      expect(statsRes.status).toBe(401);
      expect(createRes.status).toBe(401);
      expect(getOneRes.status).toBe(401);
      expect(updateRes.status).toBe(401);
      expect(deleteRes.status).toBe(401);
    });
  });

  describe('CRUD operations', () => {
    it('creates, reads, updates, and deletes an owned application', async () => {
      const { agent, user } = await createAuthenticatedAgent('Alice', 'alice@uni.edu');

      const createRes = await agent.post('/api/applications').send({
        company: 'Stripe',
        role: 'Backend Intern',
        link: 'https://stripe.com/jobs/1',
        status: 'Applied',
        appliedDate: dayOffsetIso(-1),
        deadline: dayOffsetIso(3),
        notes: 'Submitted referral',
        user: nonExistentId, // Spoofed owner must be ignored
      });

      expect(createRes.status).toBe(201);
      const created = createRes.body.application;
      expect(created.company).toBe('Stripe');
      expect(created.user).toBe(user.id);

      const listRes = await agent.get('/api/applications');
      expect(listRes.status).toBe(200);
      expect(listRes.body.count).toBe(1);

      const getRes = await agent.get(`/api/applications/${created.id}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.application.id).toBe(created.id);

      const patchRes = await agent.patch(`/api/applications/${created.id}`).send({
        status: 'Interview',
        deadline: null,
        notes: 'Phone screen scheduled',
      });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.application.status).toBe('Interview');
      expect(patchRes.body.application.deadline).toBeNull();
      expect(patchRes.body.application.notes).toBe('Phone screen scheduled');

      const deleteRes = await agent.delete(`/api/applications/${created.id}`);
      expect(deleteRes.status).toBe(200);

      const afterDeleteRes = await agent.get(`/api/applications/${created.id}`);
      expect(afterDeleteRes.status).toBe(404);
    });
  });

  describe('Ownership isolation', () => {
    it("prevents accessing, updating, or deleting another user's application (403)", async () => {
      const { agent: alice } = await createAuthenticatedAgent('Alice', 'alice@uni.edu');
      const { agent: bob } = await createAuthenticatedAgent('Bob', 'bob@uni.edu');

      const created = await alice.post('/api/applications').send({
        company: 'Google',
        role: 'SWE Intern',
        status: 'OA',
        deadline: dayOffsetIso(2),
      });
      const appId = created.body.application.id;

      const bobList = await bob.get('/api/applications');
      expect(bobList.status).toBe(200);
      expect(bobList.body.count).toBe(0);

      const bobGet = await bob.get(`/api/applications/${appId}`);
      const bobPatch = await bob.patch(`/api/applications/${appId}`).send({ status: 'Rejected' });
      const bobDelete = await bob.delete(`/api/applications/${appId}`);

      expect(bobGet.status).toBe(403);
      expect(bobPatch.status).toBe(403);
      expect(bobDelete.status).toBe(403);
    });
  });

  describe('Validation & Not Found errors', () => {
    it('returns 400 on invalid create, update, query, or malformed ID', async () => {
      const { agent } = await createAuthenticatedAgent('Alice', 'alice@uni.edu');
      const created = await agent.post('/api/applications').send({
        company: 'Linear',
        role: 'Frontend Intern',
      });
      const appId = created.body.application.id;

      const badCreate = await agent.post('/api/applications').send({
        company: '',
        role: '',
        link: 'javascript:alert(1)',
        status: 'UnknownStatus',
        deadline: 'not-a-date',
      });
      expect(badCreate.status).toBe(400);
      expect(badCreate.body.errors.length).toBeGreaterThanOrEqual(4);

      const emptyPatch = await agent.patch(`/api/applications/${appId}`).send({
        user: nonExistentId,
      });
      expect(emptyPatch.status).toBe(400);

      const badQuery = await agent.get('/api/applications?status=Bogus');
      expect(badQuery.status).toBe(400);

      const badId = await agent.get('/api/applications/not-an-object-id');
      expect(badId.status).toBe(400);
    });

    it('returns 404 when application does not exist', async () => {
      const { agent } = await createAuthenticatedAgent('Alice', 'alice@uni.edu');

      const getRes = await agent.get(`/api/applications/${nonExistentId}`);
      const patchRes = await agent
        .patch(`/api/applications/${nonExistentId}`)
        .send({ status: 'Offer' });
      const deleteRes = await agent.delete(`/api/applications/${nonExistentId}`);

      expect(getRes.status).toBe(404);
      expect(patchRes.status).toBe(404);
      expect(deleteRes.status).toBe(404);
    });
  });

  describe('Filtering, searching, sorting, and stats', () => {
    it('filters by status, searches company/role safely, sorts by deadline, and computes 7-day stats', async () => {
      const { agent: alice } = await createAuthenticatedAgent('Alice', 'alice@uni.edu');
      const { agent: bob } = await createAuthenticatedAgent('Bob', 'bob@uni.edu');

      await alice.post('/api/applications').send({
        company: 'Google',
        role: 'SWE Intern (C++)',
        status: 'Applied',
        deadline: dayOffsetIso(0),
      });
      await alice.post('/api/applications').send({
        company: 'Stripe',
        role: 'Backend Intern',
        status: 'OA',
        deadline: dayOffsetIso(5),
      });
      await alice.post('/api/applications').send({
        company: 'Notion',
        role: 'Product Intern',
        status: 'Wishlist',
        deadline: dayOffsetIso(12),
      });
      await alice.post('/api/applications').send({
        company: 'Vercel',
        role: 'DX Intern',
        status: 'Interview',
      });
      await bob.post('/api/applications').send({
        company: 'Meta',
        role: 'Infra Intern',
        status: 'Offer',
        deadline: dayOffsetIso(1),
      });

      const statusRes = await alice.get('/api/applications?status=OA');
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.applications.map((a) => a.company)).toEqual(['Stripe']);

      const searchRes = await alice.get('/api/applications?search=c%2B%2B');
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.applications.map((a) => a.company)).toEqual(['Google']);

      const ascRes = await alice.get('/api/applications?sort=deadline_asc');
      expect(ascRes.status).toBe(200);
      expect(ascRes.body.applications.map((a) => a.company)).toEqual([
        'Google',
        'Stripe',
        'Notion',
        'Vercel',
      ]);

      const descRes = await alice.get('/api/applications?sort=deadline_desc');
      expect(descRes.status).toBe(200);
      expect(descRes.body.applications.map((a) => a.company)).toEqual([
        'Notion',
        'Stripe',
        'Google',
        'Vercel',
      ]);

      const statsRes = await alice.get('/api/applications/stats');
      expect(statsRes.status).toBe(200);
      expect(statsRes.body.total).toBe(4);
      expect(statsRes.body.countsByStatus).toEqual({
        Wishlist: 1,
        Applied: 1,
        OA: 1,
        Interview: 1,
        Offer: 0,
        Rejected: 0,
      });
      expect(statsRes.body.upcomingDeadlines.map((a) => a.company)).toEqual([
        'Google',
        'Stripe',
      ]);
    });
  });

  describe('Model-level security validation', () => {
    it('rejects non-http(s) links even when saving directly through Mongoose', async () => {
      await expect(
        Application.create({
          user: new mongoose.Types.ObjectId(),
          company: 'Acme',
          role: 'Intern',
          link: 'javascript:alert(1)',
        })
      ).rejects.toThrow(/valid http or https URL/i);
    });
  });
});
