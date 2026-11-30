# Rotary Club Manager: setup guide

Part of **Everything Rotary**.

The Club Manager runs in two modes.

| Mode | Where data lives | Logins | Best for |
|---|---|---|---|
| **Local** (default) | In the browser on one device | None | Trying it out, a single club secretary |
| **Cloud** | Your own free Supabase project | Yes, with roles | Clubs and districts sharing live data (9213 / 9214) |

## Turn on the cloud (about 10 minutes)

1. **Create a Supabase project.** Go to <https://supabase.com>, sign up (free), and click **New project**. Choose a strong database password and a region close to Uganda.
2. **Install the database.** In the dashboard, open **SQL Editor → New query**. Paste everything from [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. It should say *Success*.
3. **Copy your keys.** Open **Project Settings → API** and copy:
   - the **Project URL** (`https://xxxx.supabase.co`)
   - the **anon** (or **publishable**) key.

   Never use the `service_role` / secret key in the app.
4. **Connect.** Open the app, go to **Settings → Cloud & logins**, paste both values and click **Connect & sign in**.
5. **Create your account.** The **first account becomes Super admin**.
6. **Make it automatic (optional).** Put the same two values in `app/config.js` and publish (commit and push), so every device connects without typing them.
7. **Sign-in links.** In Supabase, open **Authentication → URL Configuration** and set the **Site URL** to `https://rotaryclubmanager.online/` and add `https://rotaryclubmanager.online/**` under **Redirect URLs**, so confirmation and sign-in emails return to the app.

## Give people access

- Officers sign up on the login screen with their email. They show as **Pending approval**.
- A Super admin or District admin opens **Users & access** and picks each person's role and club:

| Role | Can do |
|---|---|
| Super admin | Everything, all districts |
| District admin | Every club in their district; register clubs; approve users in the district |
| Club admin | Full control of one club, including deleting records |
| Club officer | Day-to-day work in one club (members, meetings, money, documents); cannot delete |
| Member | View-only access to their club |

Security is enforced by Postgres row-level security, so people only ever receive the data their role allows.

## Moving existing local data to the cloud

On the device that has the local data: connect to the cloud, sign in as Super admin, then go to **Settings → Cloud & logins → Copy this device's local data to the cloud**.

## Backups

**Settings → Backup & data → Download backup** saves everything, optionally including documents, as one JSON file. Store it safely, because it contains personal data.

## Free-tier limits (Supabase)

The free plan includes a 500 MB database, 1 GB file storage and 50 MB per file. That is plenty for both Ugandan districts. Free projects pause after a week with no activity; open the app or the dashboard to wake them.

---

Authored by Brian Odoch Emmanuel · © brianodoch.com
