# DayOS

A private app for one person's day: tasks, habits, notes and a focus timer. It works on a phone and a laptop, and keeps them in sync.

There are no accounts. The owner signs in with one password, and nobody else can see or change anything.

## What it does

- **Today:** open tasks, today's habits and, if you ask for one, a suggested plan.
- **Focus:** a timer for focus sessions and breaks. It keeps going when you change tabs or reload the page.
- **Notes:** write something down, tag it with `#tags`, and search it later.
- **Habits:** tick each day and see your streak. You can still mark a day you forgot.
- **Settings:** your name, color, timer lengths and sound, and a download of all your data.

It's built with Next.js, TypeScript, Prisma and PostgreSQL.

## Settings on the server

| Name | Needed | What it is |
| --- | --- | --- |
| `DAYOS_PASSWORD` | Yes | The password you sign in with, at least 12 characters. DayOS stays locked without it. |
| `DATABASE_URL` | Yes | A PostgreSQL connection string |
| `GEMINI_API_KEY` | No | Turns on plan and tag suggestions |
| `GEMINI_MODEL` | No | Uses a different Gemini model |

## Put it online

1. Create a free database at [neon.tech](https://neon.tech). Turn off **Connection pooling** and copy the connection string.
2. In [Vercel](https://vercel.com), import this repository.
3. Under **Environment Variables**, add the settings above.
4. Deploy. The build creates the database tables, and updates them later without deleting data.

On a phone, open the site and choose **Add to Home Screen** to use it like an app.

## Run it on your computer

You need Node.js 22 and a PostgreSQL database. A second free Neon database works well.

Copy `.env.example` to `.env`, fill it in, then run these one at a time:

```bash
npm install
npm run db:push
npm run dev
```

Open http://localhost:3000.

Run the tests with `npm test`.

## Privacy

- Every page and request checks that you're signed in. A sign-in lasts 30 days.
- After 8 wrong passwords, sign-in is blocked for 15 minutes for that internet address.
- Changing `DAYOS_PASSWORD` and redeploying signs out every device.
- Gemini is only used when you press a button. A plan sends the names of your open tasks and habits to Google. A tag suggestion sends that note. On Gemini's free plan, Google may use what you send to improve its products.
