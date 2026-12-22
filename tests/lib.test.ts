import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { addDays, dayOf, streak, weekEnding } from '../lib/days.ts'
import { createSession, isPassword, isSession, SESSION_SECONDS } from '../lib/session.ts'
import { cleanTags, hashtags, readTags } from '../lib/tags.ts'

const PASSWORD = 'correct horse battery'
afterEach(() => { delete process.env.DAYOS_PASSWORD })

test('nobody gets in without a long enough password being set', () => {
  for (const password of [undefined, '', 'short']) {
    if (password === undefined) delete process.env.DAYOS_PASSWORD
    else process.env.DAYOS_PASSWORD = password
    assert.equal(isPassword(password), false)
    assert.throws(() => createSession())
    assert.equal(isSession('1.2'), false)
  }
})

test('only the exact password works', () => {
  process.env.DAYOS_PASSWORD = PASSWORD
  assert.equal(isPassword(PASSWORD), true)
  for (const attempt of ['', 'correct horse', `${PASSWORD} `, null, undefined, 5, [PASSWORD]]) assert.equal(isPassword(attempt), false)
})

test('sessions expire, cannot be edited, and end when the password changes', () => {
  process.env.DAYOS_PASSWORD = PASSWORD
  const session = createSession()
  assert.equal(isSession(session), true)
  assert.equal(isSession(session, Date.now() + SESSION_SECONDS * 1000 + 1000), false)
  const [expires, signed] = session.split('.')
  for (const forged of [`${Number(expires) + 1}.${signed}`, `${expires}.`, `${expires}.00`, expires, '', undefined, `${session}.x`]) {
    assert.equal(isSession(forged), false)
  }
  process.env.DAYOS_PASSWORD = 'another long password'
  assert.equal(isSession(session), false)
})

test('streaks last through today but end after a missed day', () => {
  assert.equal(streak([], '2026-03-01'), 0)
  assert.equal(streak(['2026-02-27', '2026-02-28', '2026-03-01'], '2026-03-01'), 3)
  assert.equal(streak(['2026-02-27', '2026-02-28'], '2026-03-01'), 2)
  assert.equal(streak(['2026-02-26', '2026-02-27'], '2026-03-01'), 0)
  assert.equal(streak(['2026-02-26', '2026-03-01'], '2026-03-01'), 1)
})

test('days follow the calendar', () => {
  assert.equal(dayOf(new Date(2026, 0, 5, 0, 30)), '2026-01-05')
  assert.equal(addDays('2026-01-01', -1), '2025-12-31')
  assert.deepEqual(weekEnding('2026-03-02').slice(-3), ['2026-02-28', '2026-03-01', '2026-03-02'])
})

test('tags are cleaned up', () => {
  assert.deepEqual(hashtags('Call #Work about #work-trip, room #5 and a#b'), ['work', 'work-trip'])
  assert.deepEqual(cleanTags(['A', 'a', 3, ' ', '#b']), ['a', 'b'])
  assert.deepEqual(readTags('not json'), [])
})
