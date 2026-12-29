# Setup and operations

Everything you need to run BookIN with your own accounts, put it online and look after it.
Every service here has a free plan. Back to the [README](../README.md).

- [Connect Supabase](#connect-supabase)
- [Turn on test payments](#turn-on-test-payments)
- [Email the receipts](#email-the-receipts)
- [Turn on the trip helper](#turn-on-the-trip-helper)
- [Put the site online](#put-the-site-online)
- [Show BookIN's address in Google login](#show-bookins-address-in-google-login)
- [Fill in the privacy and terms pages](#fill-in-the-privacy-and-terms-pages)
- [Change the discount codes](#change-the-discount-codes)
- [Save a backup](#save-a-backup)
- [When something goes wrong](#when-something-goes-wrong)
- [Change the encryption key](#change-the-encryption-key)

## Connect Supabase

The homes, the hotels and the login all come from Supabase, so the site needs it.

1. Run `npm install` in this folder. Then create a free project at https://supabase.com.
2. In Supabase, open SQL Editor, paste everything from `supabase/wishlists.sql` and click Run.
   Do the same with `supabase/details.sql`, then `supabase/listings.sql`, then `supabase/listings-data.sql`
   and `supabase/bookings.sql`, and last `supabase/security.sql`.
3. Copy `.env.example`, name the copy `.env.local`, and fill in the project's address and
   publishable key. Never share `.env.local`.
4. Run `npm run make-key` once. It adds a secret key to `.env.local` that locks personal details.
   Keep a safe copy of it. Without the key, saved details can't be read.
5. Stop the site with Ctrl+C and run `npm run dev` again.

Until you connect your own email service, Supabase only sends email to people in your own
Supabase organization, about 2 per hour.

## Turn on test payments

Payments go through Safepay, a payment company from Pakistan. BookIN only talks to Safepay's
sandbox (its practice system), so it can never charge real money.

1. Create a free account at https://sandbox.api.getsafepay.com/dashboard/signup.
2. Copy the public and the secret key (Developers > API) into `SAFEPAY_PUBLIC_KEY` and
   `SAFEPAY_SECRET_KEY` in `.env.local`.
3. Copy a secret key from Supabase (Settings > API Keys) into `SUPABASE_SECRET_KEY`.
4. Restart the site and pay with one of Safepay's test cards.

When the site is online, add an endpoint in Safepay (Developers > Endpoints) that sends payment
events to `https://your-site/api/safepay`, and put its secret in `SAFEPAY_WEBHOOK_SECRET`. Safepay
then tells BookIN about a payment even if the guest closes the page.

## Email the receipts

After a payment or a cancellation, BookIN emails the guest a receipt with a PDF. It sends from your own Gmail, which
is free and allows about 500 emails a day.

1. Turn on 2-Step Verification at https://myaccount.google.com/security.
2. Make an app password at https://myaccount.google.com/apppasswords.
3. Put your Gmail address in `EMAIL_USER` and the app password in `EMAIL_PASSWORD` in `.env.local`.
4. Restart the site.

With your own domain, an email service such as Resend is better: set `EMAIL_HOST` to its SMTP server.

## Turn on the trip helper

Guests can write in their own words, such as "quiet cabin for 4 under $200" or "what is BookIN?".
Google's Gemini reads the message and writes the answer. The homes, hotels and prices always come
from the database, and an answer with a number that isn't in our data is thrown away.
One message uses one or two requests of the free plan.

1. Run `supabase/listings.sql` again in Supabase's SQL Editor. It adds the new filters and keeps your data.
2. Make a free key at https://aistudio.google.com/apikey. It needs no card.
3. Put it in `GEMINI_API_KEY` in `.env.local` and restart the site.

Google doesn't allow the free plan for visitors from the European Economic Area, Switzerland and the United Kingdom.
The site leaves the AI out for them (`lib/ai-countries.ts`). It needs the visitor's country from Vercel or Cloudflare.

On the free plan Google may use the chats to improve its products. BookIN sends only the chat, the
filters and its public places, never names, emails or trips.

## Put the site online

BookIN runs on Vercel's free plan, straight from this folder.

1. `npx vercel@latest link` logs in and makes the project.
2. `npm run online-settings -- https://your-site.vercel.app` copies the settings from `.env.local` to Vercel.
3. `npx vercel@latest --prod` puts the newest version online. Do this again after every change.

Settings only count from the next `--prod`. After a change in `supabase/`, run that file in Supabase first. Vercel uploads everything in this folder except the files in
`.vercelignore`, so add anything private there and in `.gitignore`.

## Show BookIN's address in Google login

Without this, Google's page says "to continue to ....supabase.co".

1. In Google's console, open your client (Google Auth Platform > Clients) and add these under
   "Authorized redirect URIs". Keep the Supabase one:
   `http://localhost:3000/auth/google` and `https://your-site/auth/google`.
2. Copy the client ID and the client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in
   `.env.local`. They must be the same ones as in Supabase.
3. Restart the site. For the online site, send the settings and publish again.

## Fill in the privacy and terms pages

The pages Privacy, Terms, Cookies, and Cancellation and refunds are linked at the bottom of the site. The details
that only you know, such as your name and a contact email, are in `data/legal.ts`. Until they are all
filled in, the pages say that they are a draft. Change the pages too when BookIN starts to save or
send something new. They are written with care, but a lawyer hasn't checked them. They fit a
showcase site with test payments. Real payments also need a postal address and a check by a lawyer.

## Change the discount codes

In Supabase, open Table Editor and pick the table `discounts`. Each row is one code:
`code` in capital letters and numbers, `percent` off the nights, `is_active` to turn it off,
`is_shown` to put it on the coupon, `ends_on` for the last day, and `max_uses` for all guests
together. The last two can stay empty. Each guest can use a code once. The coupon shows a change
after a minute or two. A code that isn't on the coupon works from a link that ends in `&code=...`.

## Save a backup

Supabase's free plan makes no backups, so make your own, for example once a week:

```
npm run backup
```

It saves every table and the list of accounts in one file in the folder `backups`. The file holds
emails and bookings, so keep a copy in a private place and never put it on GitHub.

To put a backup back, open the file, paste everything into a new query in Supabase's SQL Editor and
click Run. It only adds rows that are missing. If the whole project is gone, run the files in `supabase`
first, except `listings-data.sql`. Supabase never gives out passwords, so deleted guests choose a new one with "Forgot
password". Personal details need the same `DETAILS_KEY` as before.

## When something goes wrong

BookIN writes problems in the table `problems` in Supabase (Table Editor > problems) and keeps them for
30 days. They never hold emails, cards or keys.

Once the site is on Vercel, `app/api/daily` runs every day at 2 PM in Pakistan. It finishes bookings of guests who
paid and never came back, sends refunds that had to wait, and removes old rows. Put a long random text in
`CRON_SECRET` in Vercel's settings to turn it on. To make one:
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

## Change the encryption key

Do this if `.env.local` may have leaked. Run `npm run change-key` and restart the site. Saved
details move to the new key the next time each person opens their profile. Keep
`DETAILS_OLD_KEYS` until this finds 0 rows in Supabase's SQL Editor. Replace `NEW` with the 12
characters after `v2.` in a value you saved after the change:

```sql
select count(*) from personal_details
where concat_ws(' ', phone, birth_date, address, emergency_contact, private_email) ~ '(^| )(v1|v2\.(?!NEW))\.?';
```
