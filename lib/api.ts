import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, isSession } from './session'

/** An error whose message is safe to show. */
export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Wraps a handler so it runs only for the signed-in owner. proxy.ts checks too, in case either is missed. */
export function owner(handler: (request: NextRequest) => Promise<object>) {
  return async (request: NextRequest) => {
    if (!isSession(request.cookies.get(COOKIE)?.value)) {
      return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
    }
    return respond(() => handler(request), request)
  }
}

export async function respond(action: () => Promise<object>, request: NextRequest) {
  try {
    return NextResponse.json(await action(), { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof ApiError) return NextResponse.json({ error: error.message }, { status: error.status })
    console.error(`${request.method} ${request.nextUrl.pathname} failed:`, error)
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })
  }
}

export async function readBody(request: NextRequest): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'Send a JSON object.')
  return body
}

export function readText(value: unknown, name: string, longest: number) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw new ApiError(400, `${name} can't be empty.`)
  if (text.length > longest) throw new ApiError(400, `${name} can be up to ${longest} characters.`)
  return text
}

export function readDay(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new ApiError(400, 'Send the day as YYYY-MM-DD.')
  }
  return value
}
