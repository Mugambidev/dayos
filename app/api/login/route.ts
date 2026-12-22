import { NextResponse, type NextRequest } from 'next/server'
import { ApiError, readBody, respond } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { COOKIE, SESSION_SECONDS, createSession, isPassword, ownerPassword } from '@/lib/session'

const TRIES = 8
const MINUTES = 15

export async function POST(request: NextRequest) {
  let signedIn = false
  const response = await respond(async () => {
    const { password } = await readBody(request)
    if (!ownerPassword()) throw new ApiError(503, "DayOS is locked because its password isn't set up.")

    const address = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
    const since = new Date(Date.now() - MINUTES * 60_000)
    if (await prisma.failedLogin.count({ where: { address, createdAt: { gt: since } } }) >= TRIES) {
      throw new ApiError(429, `Too many tries. Wait ${MINUTES} minutes.`)
    }
    if (!isPassword(password)) {
      await prisma.failedLogin.create({ data: { address } })
      throw new ApiError(401, "That password isn't right.")
    }
    await prisma.failedLogin.deleteMany({ where: { OR: [{ address }, { createdAt: { lt: since } }] } })
    signedIn = true
    return { ok: true }
  }, request)

  if (signedIn) {
    (response as NextResponse).cookies.set(COOKIE, createSession(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_SECONDS,
    })
  }
  return response
}
