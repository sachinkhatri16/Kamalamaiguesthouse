const assert = require('node:assert/strict')
const test = require('node:test')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const {
  authenticateAdmin,
  getBearerToken,
  getJwtSecret,
  requireAdmin,
  resolveAdminFromBearer,
  signAdminToken,
} = require('../src/auth')

const testEnv = {
  JWT_SECRET: 'test-secret-that-is-long-enough-for-admin-jwt',
  NODE_ENV: 'test',
}

test('authenticateAdmin returns a safe admin object for valid credentials', async () => {
  const hash = await bcrypt.hash('correct-password', 4)
  const prisma = {
    admin: {
      findUnique: async ({ where }) => (
        where.email === 'owner@example.com'
          ? { id: 7, email: 'owner@example.com', password: hash }
          : null
      ),
    },
  }

  const admin = await authenticateAdmin(prisma, {
    email: ' Owner@Example.com ',
    password: 'correct-password',
  })

  assert.deepEqual(admin, { id: 7, email: 'owner@example.com' })
})

test('authenticateAdmin rejects missing credentials', async () => {
  const prisma = { admin: { findUnique: async () => null } }

  await assert.rejects(
    authenticateAdmin(prisma, { email: '', password: '' }),
    (error) => error.status === 400 && error.message === 'Email and password are required.',
  )
})

test('authenticateAdmin rejects invalid credentials', async () => {
  const hash = await bcrypt.hash('correct-password', 4)
  const prisma = {
    admin: {
      findUnique: async () => ({ id: 1, email: 'admin@example.com', password: hash }),
    },
  }

  await assert.rejects(
    authenticateAdmin(prisma, { email: 'admin@example.com', password: 'wrong-password' }),
    (error) => error.status === 401 && error.message === 'Invalid admin login.',
  )
})

test('signAdminToken and resolveAdminFromBearer require an existing matching admin', async () => {
  const token = signAdminToken({ id: 5, email: 'admin@example.com' }, testEnv)
  const prisma = {
    admin: {
      findUnique: async ({ where }) => (
        where.id === 5 ? { id: 5, email: 'admin@example.com', password: 'hash' } : null
      ),
    },
  }

  const admin = await resolveAdminFromBearer(prisma, `Bearer ${token}`, testEnv)
  assert.deepEqual(admin, { id: 5, email: 'admin@example.com' })
})

test('resolveAdminFromBearer rejects missing, invalid, deleted, and mismatched admins', async () => {
  const missingPrisma = { admin: { findUnique: async () => null } }
  const validToken = signAdminToken({ id: 5, email: 'admin@example.com' }, testEnv)
  const malformedToken = jwt.sign(
    { email: '' },
    getJwtSecret(testEnv),
    { audience: 'kamalamai-admin', issuer: 'kamalamai-api', subject: '0' },
  )

  await assert.rejects(
    resolveAdminFromBearer(missingPrisma, '', testEnv),
    (error) => error.status === 401,
  )

  await assert.rejects(
    resolveAdminFromBearer(missingPrisma, 'Bearer not-a-real-token', testEnv),
    (error) => error.status === 401,
  )

  await assert.rejects(
    resolveAdminFromBearer(missingPrisma, `Bearer ${malformedToken}`, testEnv),
    (error) => error.status === 401,
  )

  await assert.rejects(
    resolveAdminFromBearer(missingPrisma, `Bearer ${validToken}`, testEnv),
    (error) => error.status === 401,
  )

  const mismatchPrisma = {
    admin: {
      findUnique: async () => ({ id: 5, email: 'other@example.com', password: 'hash' }),
    },
  }
  await assert.rejects(
    resolveAdminFromBearer(mismatchPrisma, `Bearer ${validToken}`, testEnv),
    (error) => error.status === 401,
  )
})

test('requireAdmin middleware attaches admin for valid bearer token', async () => {
  const token = signAdminToken({ id: 3, email: 'desk@example.com' }, testEnv)
  const prisma = {
    admin: {
      findUnique: async () => ({ id: 3, email: 'desk@example.com', password: 'hash' }),
    },
  }
  const req = {
    get: (name) => (name.toLowerCase() === 'authorization' ? `Bearer ${token}` : ''),
  }

  const nextError = await runMiddleware(requireAdmin({ prisma, env: testEnv }), req)

  assert.equal(nextError, undefined)
  assert.deepEqual(req.admin, { id: 3, email: 'desk@example.com' })
})

test('requireAdmin middleware passes a 401 error for unauthorized requests', async () => {
  const prisma = { admin: { findUnique: async () => null } }
  const req = { get: () => '' }

  const nextError = await runMiddleware(requireAdmin({ prisma, env: testEnv }), req)

  assert.equal(nextError.status, 401)
  assert.equal(nextError.message, 'Admin login is required.')
})

test('getBearerToken reads bearer headers without accepting other schemes', () => {
  assert.equal(getBearerToken('Bearer abc.def'), 'abc.def')
  assert.equal(getBearerToken('bearer token-value'), 'token-value')
  assert.equal(getBearerToken('Basic token-value'), '')
  assert.equal(getBearerToken(''), '')
})

test('getJwtSecret rejects weak production secrets', () => {
  assert.equal(getJwtSecret({ NODE_ENV: 'development' }).length > 0, true)
  assert.throws(
    () => getJwtSecret({ NODE_ENV: 'production', JWT_SECRET: 'short' }),
    /JWT_SECRET must be at least 32 characters/,
  )
})

function runMiddleware(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (error) => resolve(error))
  })
}
