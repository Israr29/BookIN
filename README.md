# BookIN

A learning project: a guest-side booking site for homes and hotels, close to Airbnb with its own look.

## Run it

You need Node.js 22 or newer. In this folder, run:

```
npm install
npm run dev
```

Then open http://localhost:3000. Press Ctrl+C in the terminal to stop.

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

## Put the site online

BookIN runs on Vercel's free plan, straight from this folder.

1. `npx vercel@latest link` logs in and makes the project.
2. `npm run online-settings -- https://your-site.vercel.app` copies the settings from `.env.local` to Vercel.
3. `npx vercel@latest --prod` puts the newest version online. Do this again after every change.

Settings only count from the next `--prod`. Vercel uploads everything in this folder except the files in
`.vercelignore`, so add anything private there.

## Show BookIN's address in Google login

Without this, Google's page says "to continue to ....supabase.co".

1. In Google's console, open your client (Google Auth Platform > Clients) and add these under
   "Authorized redirect URIs". Keep the Supabase one:
   `http://localhost:3000/auth/google` and `https://your-site/auth/google`.
2. Copy the client ID and the client secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in
   `.env.local`. They must be the same ones as in Supabase.
3. Restart the site. For the online site, send the settings and publish again.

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

## Where things are

| Path | What it is |
| --- | --- |
| `app/layout.tsx` | The frame around every page. Loads the font |
| `app/page.tsx` | The page at `/` |
| `app/globals.css` | Colors and corner sizes |
| `components/ui/` | shadcn/ui parts: button, card, badge, separator |
| `components/site-header.tsx` | The bar at the top of every page |
| `components/account-menu.tsx` | The menu that opens from the header |
| `components/site-footer.tsx` | The links at the bottom of every page |
| `app/not-found.tsx` | What visitors see when a page doesn't exist |
| `app/homes/[id]/`, `app/hotels/[id]/` | One page each for every home and every hotel. The id in the address picks which one |
| `components/listing-page.tsx` | What those two pages show |
| `components/booking-card.tsx`, `components/booking-bar.tsx` | Dates, guests and price: the card on computers, the bar on phones |
| `components/section-nav.tsx` | The menu that replaces the header while you scroll a home or hotel |
| `components/area-map.tsx` | The free OpenStreetMap map |
| `lib/use-booking.ts` | Keeps the chosen dates, guests and room in the page address |
| `lib/booking.ts` | The rules for free days, rooms and prices |
| `components/login-dialog.tsx` | The login and sign up pop-up |
| `components/account-provider.tsx` | Lets any button open the login or wishlist pop-up |
| `components/favorite-button.tsx` | The heart on each home and hotel |
| `app/profile/`, `app/wishlists/` | The profile and wishlist pages |
| `app/auth/callback/route.ts` | Where links in our emails arrive |
| `lib/supabase.ts` | Connects to Supabase and keeps the login in safe cookies |
| `lib/auth-actions.ts` | Log in, sign up, log out, new password |
| `lib/wishlist-actions.ts` | Save, remove, rename and delete in wishlists |
| `components/personal-details.tsx` | The encrypted details on the profile page |
| `lib/session.ts` | Asks Supabase who is logged in |
| `lib/rate-limit.ts` | Slows down people who try too often. All servers count together in Supabase |
| `lib/problems.ts`, `instrumentation.ts` | Write down what went wrong, without anything private |
| `app/api/daily/route.ts`, `vercel.json` | The daily check for payments and refunds that aren't finished |
| `scripts/backup.mjs` | Saves a backup with `npm run backup` |
| `supabase/security.sql` | The tables for try-limits and problems |
| `lib/image-loader.ts` | Asks Unsplash for each photo in the right size |
| `tests/` | All tests. `database.test.mjs` runs the files in `supabase` in a small test database. Run them with `npm test` |
| `lib/encryption.ts` | Locks and unlocks personal details |
| `lib/details.ts`, `lib/details-actions.ts` | Load, check and save personal details |
| `supabase/details.sql` | Creates the table for locked details |
| `proxy.ts` | Renews the login while someone uses the site |
| `supabase/wishlists.sql` | Creates the wishlist tables and their security rules |
| `app/book/[id]/`, `components/checkout.tsx` | The "Confirm and pay" page |
| `app/book/paid/`, `app/book/back/` | Where guests land after the payment page |
| `app/trips/` | The list of trips and the page of one trip |
| `app/api/safepay/route.ts` | Where Safepay tells us about payments |
| `lib/payments.ts` | Everything we ask Safepay |
| `lib/trips.ts`, `lib/trip-actions.ts` | Load, book and cancel trips |
| `lib/receipt.ts` | Collects what a receipt says |
| `lib/receipt-email.ts`, `components/receipt-pdf.tsx` | The email and the PDF receipt |
| `lib/send-receipt.ts` | Sends each booking and cancellation email once |
| `app/trips/[id]/receipt/route.ts` | Downloads the PDF receipt |
| `supabase/bookings.sql` | The bookings table and the rules against double bookings |
| `components/discount-card.tsx`, `lib/offers.ts` | The coupon that guests tear to use a discount, and the code on it |
| `components/discount-code.tsx` | The coupon at checkout. It asks our server to check the code |
| `types/index.ts` | What a home, hotel, host and review must contain |
| `data/countries.ts` | The countries visitors can pick |
| `supabase/listings.sql` | Creates the tables for homes, hotels, rooms, hosts and reviews |
| `supabase/listings-data.sql` | The sample homes and hotels |
| `lib/places.ts` | Loads homes and hotels from Supabase, a few at a time |
| `components/home-hero.tsx`, `components/plane-windows.tsx` | The plane windows on the homepage. Change the places in the list at the top of `home-hero.tsx` |
| `components/intro.tsx`, `lib/intro.ts` | The plane that flies in when the website opens, once per visit |
| `components/home-search.tsx`, `lib/ask-helper.ts` | The search below the windows. A sentence goes to the trip helper |
| `components/trip-helper.tsx` | The trip helper's button, welcome messages and window |
| `components/helper-home.tsx` | Its Home and Messages screens |
| `components/helper-chat.tsx`, `components/helper-answer.tsx` | One chat, and one answer in it |
| `components/helper-logo.tsx` | The trip helper's logo |
| `lib/helper-chats.ts` | Keeps a guest's chats in their own browser |
| `components/welcome.tsx`, `components/welcome-card.tsx`, `lib/welcome.ts`, `public/welcome/` | The card that opens with the website, and its moving picture |
| `components/reveal.tsx` | Lets rows and sections appear softly while scrolling |
| `components/photo-morph.tsx`, `components/loading-photos.tsx`, `components/listing-link.tsx`, `lib/opened-photo.ts` | A card's photo grows into the page of that home or hotel |
| `lib/message-sound.ts`, `public/sounds/` | The sound of a new message |
| `lib/trip-ai.ts` | Asks Gemini to read messages and write answers |
| `lib/helper-facts.ts` | The facts about BookIN that the helper may use in its answers |
| `lib/wishes.ts` | Checks what Gemini answers and drops what isn't right |
| `components/compare-*.tsx` | The "Compare" ticks, the bar with the ticked places and the side-by-side window |
| `lib/compare.ts`, `lib/compare-actions.ts` | Loads the places to compare and asks the AI which one fits best |
| `lib/place-facts.ts` | What the AI may know about a place |
| `lib/helper-actions.ts` | Searches the database for the helper |
| `components/card-photo.tsx` | The photo on a card, which shows the second photo when the mouse is over it |
| `components/trip-tickets.tsx` | "What kind of trip?" on the homepage: the row of boarding passes |
| `lib/trip-kinds.ts` | The kinds of trips, and which places belong to each one |
| `app/search/layout.tsx` | The search page: filters, list and map side by side |
| `components/filter-panel.tsx`, `components/search-filters.tsx` | The filters, and the row of buttons for them on phones |
| `components/search-map.tsx`, `lib/search-map.ts` | The map with price tags. MapLibre draws it, OpenFreeMap sends the streets. Free, no key |
| `components/search-map-state.tsx` | What the filters, the list and the map share |
| `components/page-links.tsx` | The page numbers under search results |
| `lib/listings.ts` | Small helpers, such as a home's address or its price |
| `public/icons/` | The header icons |

## Credits

Photos are from Unsplash; each photographer is named in `supabase/listings-data.sql`.
The header icons are original 3D renders made for this project.
