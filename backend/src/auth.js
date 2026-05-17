const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const TOKEN_ISSUER = 'kamalamai-api'
const TOKEN_AUDIENCE = 'kamalamai-admin'
const TOKEN_EXPIRES_IN = '12h'
const MIN_SECRET_LENGTH = 32
const DEV_JWT_SECRET = 'dev-only-kamalamaiguesthouse-admin-secret-change-me'

async function authenticateAdmin(prisma, input) {
  const email = normalizeAdminEmail(input?.email)
  const password = String(input?.password || '')

  if (!email || !password) {
    throw httpError(400, 'Email and password are required.')
  }

  const admin = await prisma.admin.findUnique({ where: { email } })
  const ok = admin ? await bcrypt.compare(password, admin.password) : false
  if (!ok) {
    throw httpError(401, 'Invalid admin login.')
  }

  return serializeAdmin(admin)
}

function signAdminToken(admin, env = process.env) {
  const cleanAdmin = serializeAdmin(admin)
  return jwt.sign(
    { email: cleanAdmin.email },
    getJwtSecret(env),
    {
      audience: TOKEN_AUDIENCE,
      expiresIn: TOKEN_EXPIRES_IN,
      issuer: TOKEN_ISSUER,
      subject: String(cleanAdmin.id),
    },
  )
}

async function resolveAdminFromBearer(prisma, authorizationHeader, env = process.env) {
  const token = getBearerToken(authorizationHeader)
  if (!token) throw httpError(401, 'Admin login is required.')

  let payload
  try {
    payload = jwt.verify(token, getJwtSecret(env), {
      audience: TOKEN_AUDIENCE,
      issuer: TOKEN_ISSUER,
    })
  } catch {
    throw httpError(401, 'Admin login is required.')
  }

  const adminId = Number(payload.sub)
  const email = normalizeAdminEmail(payload.email)
  if (!Number.isInteger(adminId) || adminId < 1 || !email) {
    throw httpError(401, 'Admin login is required.')
  }

  const admin = await prisma.admin.findUnique({ where: { id: adminId } })
  if (!admin || normalizeAdminEmail(admin.email) !== email) {
    throw httpError(401, 'Admin login is required.')
  }

  return serializeAdmin(admin)
}

function requireAdmin({ prisma, env = process.env } = {}) {
  if (!prisma) throw new Error('requireAdmin needs a prisma client.')

  return async function adminAuthMiddleware(req, _res, next) {
    try {
      req.admin = await resolveAdminFromBearer(prisma, req.get('authorization'), env)
      next()
    } catch (error) {
      next(error.status ? error : httpError(401, 'Admin login is required.'))
    }
  }
}

function getJwtSecret(env = process.env) {
  const secret = String(env.JWT_SECRET || '').trim()
  if (secret.length >= MIN_SECRET_LENGTH) return secret

  if (env.NODE_ENV === 'production') {
    throw new Error(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters in production.`)
  }

  return DEV_JWT_SECRET
}

function getBearerToken(authorizationHeader) {
  const header = String(authorizationHeader || '')
  const match = header.match(/^Bearer\s+(.+)$/i)
  return match ? match[1].trim() : ''
}

function normalizeAdminEmail(value) {
  return String(value || '').trim().toLowerCase()
}

function serializeAdmin(admin) {
  return {
    id: Number(admin.id),
    email: normalizeAdminEmail(admin.email),
  }
}

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

module.exports = {
  authenticateAdmin,
  getBearerToken,
  getJwtSecret,
  requireAdmin,
  resolveAdminFromBearer,
  signAdminToken,
}
