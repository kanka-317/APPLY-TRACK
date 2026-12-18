const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const { createRateLimiter } = require('../middleware/rateLimit');
const { getAuthCookieOptions } = require('../config/jwt');

describe('Auth API (/api/auth)', () => {
  const validUser = {
    name: 'Priya Sharma',
    email: 'priya@university.edu',
    password: 'Password123!',
  };

  describe('POST /api/auth/register', () => {
    it('registers a user, hashes password with bcrypt, and sets an httpOnly JWT cookie', async () => {
      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.name).toBe(validUser.name);
      expect(res.body.user.email).toBe(validUser.email);
      expect(res.body.user.password).toBeUndefined();

      const setCookie = res.headers['set-cookie']?.[0] || '';
      expect(setCookie).toContain('token=');
      expect(setCookie).toContain('HttpOnly');

      const dbUser = await User.findOne({ email: validUser.email }).select('+password');
      expect(dbUser).not.toBeNull();
      expect(dbUser.password).not.toBe(validUser.password);
      expect(dbUser.password.startsWith('$2')).toBe(true);
    });

    it('returns 409 when registering with an existing email', async () => {
      await request(app).post('/api/auth/register').send(validUser);

      const res = await request(app).post('/api/auth/register').send(validUser);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it('returns 400 with field errors for invalid registration input', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Validation failed');
      expect(res.body.errors.map((e) => e.field)).toEqual(['name', 'email', 'password']);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send(validUser);
    });

    it('logs in with valid credentials and sets a fresh httpOnly cookie', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'PRIYA@university.edu',
        password: validUser.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe(validUser.email);
      expect(res.body.user.password).toBeUndefined();
      expect(res.headers['set-cookie']?.[0]).toContain('HttpOnly');
    });

    it('returns 401 for wrong password and unknown email', async () => {
      const wrongPass = await request(app).post('/api/auth/login').send({
        email: validUser.email,
        password: 'WrongPassword!',
      });
      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'nobody@university.edu',
        password: validUser.password,
      });

      expect(wrongPass.status).toBe(401);
      expect(wrongPass.body.message).toBe('Invalid email or password');
      expect(unknownUser.status).toBe(401);
      expect(unknownUser.body.message).toBe('Invalid email or password');
    });

    it('returns 400 when login payload is invalid', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
        password: '',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/auth/me & POST /api/auth/logout', () => {
    it('returns the authenticated user when valid cookie is provided', async () => {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send(validUser);

      const res = await agent.get('/api/auth/me');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe(validUser.email);
      expect(res.body.user.password).toBeUndefined();
    });

    it('returns 401 when cookie is missing or invalid', async () => {
      const missingRes = await request(app).get('/api/auth/me');
      const invalidRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', ['token=invalid.jwt.token']);

      expect(missingRes.status).toBe(401);
      expect(missingRes.body.success).toBe(false);
      expect(invalidRes.status).toBe(401);
      expect(invalidRes.body.success).toBe(false);
    });

    it('clears the auth cookie on logout', async () => {
      const agent = request.agent(app);
      await agent.post('/api/auth/register').send(validUser);

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.headers['set-cookie']?.[0]).toContain('token=;');

      const meAfterLogout = await agent.get('/api/auth/me');
      expect(meAfterLogout.status).toBe(401);
    });

    it('rejects passwords longer than 72 characters and tokens without string userId', async () => {
      const longPassRes = await request(app).post('/api/auth/register').send({
        name: 'Long Pass',
        email: 'long@university.edu',
        password: 'a'.repeat(73),
      });
      expect(longPassRes.status).toBe(400);

      const badPayloadToken = jwt.sign({ userId: 12345 }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
      });
      const badTokenRes = await request(app)
        .get('/api/auth/me')
        .set('Cookie', [`token=${badPayloadToken}`]);
      expect(badTokenRes.status).toBe(401);
    });

    it('enforces rate limiting with 429 and Retry-After header when enabled', () => {
      const limiter = createRateLimiter({ windowMs: 60000, max: 2, forceEnable: true });
      const headers = {};
      const res = {
        set: (k, v) => {
          headers[k] = v;
        },
      };
      const req = { ip: '10.0.0.1' };
      const results = [];

      limiter(req, res, (err) => results.push(err || 'ok'));
      limiter(req, res, (err) => results.push(err || 'ok'));
      limiter(req, res, (err) => results.push(err || 'ok'));

      expect(results[0]).toBe('ok');
      expect(results[1]).toBe('ok');
      expect(results[2].statusCode).toBe(429);
      expect(headers['Retry-After']).toBeDefined();
    });

    it('serves GET / and GET /favicon.ico cleanly and checks session without 401', async () => {
      const rootRes = await request(app).get('/');
      expect(rootRes.status).toBe(200);
      expect(rootRes.body.success).toBe(true);

      const iconRes = await request(app).get('/favicon.ico');
      expect(iconRes.status).toBe(204);

      const anonSession = await request(app).get('/api/auth/session');
      expect(anonSession.status).toBe(200);
      expect(anonSession.body.user).toBeNull();

      const badSession = await request(app)
        .get('/api/auth/session')
        .set('Cookie', ['token=bad.jwt.value']);
      expect(badSession.status).toBe(200);
      expect(badSession.body.user).toBeNull();
      expect(badSession.headers['set-cookie']?.[0]).toContain('token=;');

      const agent = request.agent(app);
      await agent.post('/api/auth/register').send(validUser);
      const authedSession = await agent.get('/api/auth/session');
      expect(authedSession.status).toBe(200);
      expect(authedSession.body.user.email).toBe(validUser.email);
    });

    it('uses lax/non-secure cookies in dev and none/secure cookies in production', () => {
      const prevEnv = process.env.NODE_ENV;
      const prevRender = process.env.RENDER;
      const prevClientUrl = process.env.CLIENT_URL;
      try {
        delete process.env.RENDER;
        process.env.CLIENT_URL = 'http://localhost:5173';
        process.env.NODE_ENV = 'development';
        expect(getAuthCookieOptions()).toEqual({
          httpOnly: true,
          secure: false,
          sameSite: 'lax',
          path: '/',
        });

        process.env.NODE_ENV = 'production';
        expect(getAuthCookieOptions()).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
        });

        process.env.NODE_ENV = 'development';
        process.env.CLIENT_URL = 'https://apply-track-fawn.vercel.app';
        expect(getAuthCookieOptions()).toEqual({
          httpOnly: true,
          secure: true,
          sameSite: 'none',
          path: '/',
        });
      } finally {
        process.env.NODE_ENV = prevEnv;
        if (prevRender === undefined) delete process.env.RENDER;
        else process.env.RENDER = prevRender;
        if (prevClientUrl === undefined) delete process.env.CLIENT_URL;
        else process.env.CLIENT_URL = prevClientUrl;
      }
    });
  });
});
