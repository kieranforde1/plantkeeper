# PlantKeeper

A house plant tracker for one household. It works out when each plant needs water or feed, identifies plants from a photo, and emails you when something is overdue.

<!-- Add screenshots at these paths, then uncomment:
![The plant list](docs/screenshot-1.png)
![A plant's page](docs/screenshot-2.png)
-->

## What it does

- **Add a plant from a photo.** Claude identifies it and suggests how often to water and feed it, how much light it needs and whether it's toxic. You check and edit the details before saving.
- **See what needs doing.** Plants show as overdue, due soon or good. You can filter by room or use the schedule page.
- **Log care.** Record watering, feeding and repotting, and undo a mistake.
- **Get a schedule automatically.** Adding a plant without a photo? Say what kind it is and Claude fills in how often to water and feed it. You can change it then, or later on the plant's page.
- **Water in groups.** Put plants on the same schedule and water them all at once.
- **Diagnose a problem.** Photograph a plant and Claude says what might be wrong and what to do.
- **Allow for winter and holidays.** Schedules stretch by 30% from November to February, or when winter mode is on. Holiday mode pauses reminders until a date you pick.
- **Get a daily email** listing overdue plants.

## Built with

Next.js 16, React 19, Tailwind CSS, Supabase (database and photo storage), the Claude API, Resend for email, and Vercel for hosting and the daily job.

## Make your own copy

Click **Use this template** on GitHub, or fork the repo. Then follow the steps below.

### 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run each file in `supabase/migrations/`, in number order.

### 2. Fill in the environment variables

Copy the example file, then fill it in:

```bash
cp .env.example .env.local
```

| Variable | What it's for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase project. Both are public by design. |
| `SUPABASE_SERVICE_ROLE_KEY` | Full access to your database. Keep it secret. |
| `ANTHROPIC_API_KEY` | Identifying and diagnosing plants. |
| `RESEND_API_KEY` | Sending reminder emails. |
| `REMINDER_EMAIL` | Not used yet. Set the address on the app's settings page instead. |
| `CRON_SECRET` | Lets the daily reminder job in. Use a long random value. |
| `APP_PASSPHRASE` | What you type to log in. At least 4 characters, but longer is safer. |
| `SESSION_SECRET` | Signs the login cookie. At least 32 characters. |

To make a long random value:

```bash
openssl rand -hex 32
```

To send email, verify a domain in Resend and change the `from` address in `lib/email.ts` to one on that domain.

### 3. Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### 4. Put it online

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fkieranforde1%2Fplantkeeper&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,ANTHROPIC_API_KEY,RESEND_API_KEY,REMINDER_EMAIL,CRON_SECRET,APP_PASSPHRASE,SESSION_SECRET)

Vercel asks for each variable, then runs the reminder job every day at 8am UTC.

## How the login works

There's one passphrase for the whole household. `proxy.ts` checks every page and API route for a signed cookie, which lasts 90 days. If the passphrase or secret is missing, nobody gets in. To log everyone out, change `APP_PASSPHRASE`.

After 10 wrong tries an address has to wait 15 minutes. That count is kept in each server's memory, so it slows guessing but doesn't stop it. Use a long passphrase.

To check the login after a change:

1. Open the site in a private window. You should see the login page.
2. Open `/api/plants`. You should see `{"error":"Not logged in"}`.
3. Log in with a wrong passphrase. You should see an error.
4. Log in with the right one. You should see your plants.
5. In a private window, open `/api/cron/reminders`. You should see `{"error":"Unauthorized"}`.
