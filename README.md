<a href="https://bookin-stays.vercel.app"><img src="docs/images/hero.jpg" alt="BookIN: homes and hotels, booked end to end" width="100%"></a>

# BookIN

A full-stack booking platform for homes and hotels. Guests search in plain language or with filters and a live map, reserve dates that nobody else can take, pay through a sandbox gateway and receive a PDF receipt by email.

**[Open the live site](https://bookin-stays.vercel.app)** &nbsp;/&nbsp; [Architecture](#architecture) &nbsp;/&nbsp; [Engineering decisions](#engineering-decisions) &nbsp;/&nbsp; [Run it locally](#run-it-locally) &nbsp;/&nbsp; [Setup guide](docs/SETUP.md) &nbsp;/&nbsp; [Code map](docs/CODE-MAP.md)

> BookIN is a showcase project. The 52 places in 17 countries are samples, and payments run only in Safepay's sandbox, so no real money can move.

## What it does

<img src="docs/images/search.jpg" alt="Search results for Pakistan with filters on the left, a list of places in the middle and a map with price tags on the right" width="100%">

| Area | What guests get |
| --- | --- |
| Search | Dates, guests, price, amenities and rating filters, with a list and a price map that stay in sync |
| Trip helper | Requests such as "quiet cabin for 4 under $200", answered with places and prices from the database |
| Compare | Two or three places side by side, with an AI opinion on which one fits best |
| Booking | Live availability, room types, discount codes and a full price before paying |
| Payments | Hosted card page, automatic confirmation, free cancellation up to 5 days before check-in, and refunds |
| Account | Email and Google login, wishlists, trips, encrypted personal details and PDF receipts |
| Local first | Homes and hotels near the visitor's country appear first |

<img src="docs/images/features.jpg" alt="Three phone screens: the homepage with plane windows, the trip helper answering a request, and the map with prices" width="100%">

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React 19"]

    subgraph Vercel["Next.js 16 on Vercel"]
        Pages["Server Components<br/>cached reads"]
        Actions["Server Actions<br/>validation and rate limits"]
        Hooks["Route handlers<br/>webhook and daily job"]
    end

    subgraph Supabase
        Auth["Auth"]
        DB[("Postgres<br/>RLS, constraints, functions")]
    end

    Safepay["Safepay sandbox"]
    Gemini["Google Gemini"]
    Mail["SMTP email"]

    Browser --> Pages
    Browser --> Actions
    Pages --> DB
    Actions --> Auth
    Actions --> DB
    Actions --> Gemini
    Actions --> Safepay
    Safepay <--> Hooks
    Hooks --> DB
    Hooks --> Mail
```

The browser never talks to the database or the AI directly. Every read and write goes through the server, and Postgres enforces the rules again on its own.

### How a booking stays correct

```mermaid
sequenceDiagram
    actor Guest
    participant App as Next.js server
    participant DB as Postgres
    participant Pay as Safepay

    Guest->>App: Reserve (place, dates, guests, code)
    App->>DB: create_booking()
    Note over DB: Locks the place, checks the dates,<br/>calculates the price, holds for 40 minutes
    DB-->>App: Pending booking
    App->>Pay: Open a payment session
    App-->>Guest: Redirect to the hosted card page
    Guest->>Pay: Pay with a test card
    Pay-->>App: Signed webhook, or the guest returns
    App->>Pay: Ask for the real payment status
    Pay-->>App: Paid, with amount and currency
    App->>DB: confirm_booking()
    App-->>Guest: Trip page and emailed PDF receipt
```

## Engineering decisions

**Double bookings are impossible at the database level.** Overlapping stays in one home are rejected by a Postgres exclusion constraint on date ranges, not only by application code. Hotel rooms are counted inside a transaction that locks the hotel first. See [`supabase/listings.sql`](supabase/listings.sql) and [`supabase/bookings.sql`](supabase/bookings.sql).

**The browser is never trusted with money.** The database calculates the price. A webhook only says which payment to look at: the server verifies its HMAC signature, then asks Safepay for the status, amount and currency before it confirms anything. A daily job finishes payments whose guests never came back. See [`lib/payments.ts`](lib/payments.ts) and [`lib/trips.ts`](lib/trips.ts).

**The AI interprets, the database answers.** Gemini turns a sentence into a fixed JSON schema. Every value is checked against known places and amenities before it becomes a query, and a reply that contains a number missing from the source data is discarded. If one model is busy, a second one takes over. See [`lib/trip-ai.ts`](lib/trip-ai.ts) and [`lib/wishes.ts`](lib/wishes.ts).

**Personal details are encrypted before storage.** Phone numbers, addresses and similar fields use AES-256-GCM with a fresh nonce for each value. Each value is bound to its owner and field, so it can't be copied into another row, and after a key change the old values stay readable while they move to the new key. See [`lib/encryption.ts`](lib/encryption.ts).

**Several servers share one rate limit.** Login, checkout and AI requests are counted in Postgres under hashed keys, with an in-memory counter as a fallback. No email or IP address is stored in readable form. See [`lib/rate-limit.ts`](lib/rate-limit.ts).

**Pages stay fast without stale availability.** Listing data is cached on the server, and a booking clears the cached dates at once. Unsplash resizes the photos and sends them as WebP. See [`lib/places.ts`](lib/places.ts) and [`lib/image-loader.ts`](lib/image-loader.ts).

### Security at a glance

- Row Level Security on every table, with only the column permissions the site needs
- Session cookies that scripts can't read (`httpOnly`, `SameSite=Lax`, `Secure` over HTTPS)
- Content Security Policy, HSTS and a ban on framing the site
- Card details are entered on Safepay's page and never reach BookIN's server
- Error logs that leave out emails, cards and keys

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions, Cache Components), React 19, TypeScript |
| Interface | Tailwind CSS 4, shadcn/ui on Base UI, Lucide |
| Data and login | Supabase: Postgres, Auth, Row Level Security |
| Payments | Safepay sandbox |
| AI | Google Gemini with structured output |
| Maps | MapLibre GL, OpenFreeMap, OpenStreetMap |
| Email and PDF | Nodemailer, React PDF |
| Tests | Node.js test runner, PGlite |
| Hosting | Vercel |

## Run it locally

You need Node.js 22.1 or newer and a free [Supabase](https://supabase.com) project.

```bash
git clone https://github.com/Israr29/BookIN.git
cd BookIN
npm install
cp .env.example .env.local
```

1. In Supabase, open **SQL Editor** and run these files from [`supabase/`](supabase) in this order: `wishlists.sql`, `details.sql`, `listings.sql`, `listings-data.sql`, `bookings.sql`, `security.sql`.
2. Put your project's address and publishable key in `.env.local`.
3. Create the encryption key and start the site:

```bash
npm run make-key
npm run dev
```

Open http://localhost:3000. Payments, email, Google login and the AI are optional. The site runs without them, and you can add each one later.

### Environment variables

| Variable | Needed for |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Homes, hotels and login (required) |
| `DETAILS_KEY` | Encrypted personal details (made by `npm run make-key`) |
| `SUPABASE_SECRET_KEY` | Bookings, shared rate limits and backups |
| `SAFEPAY_PUBLIC_KEY`, `SAFEPAY_SECRET_KEY` | Test payments |
| `SAFEPAY_WEBHOOK_SECRET` | Payment messages once the site is online |
| `GEMINI_API_KEY` | Trip helper and AI comparison |
| `EMAIL_USER`, `EMAIL_PASSWORD` | Receipts by email |
| `GOOGLE_LOGIN` | Set to `on` to show Google login |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Your own address on Google's login page |
| `SITE_URL` | The public address of the site |
| `CRON_SECRET` | The daily job on Vercel |

The [setup guide](docs/SETUP.md) explains where to find each value. Never commit `.env.local`.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site for development |
| `npm run build` | Makes the production build |
| `npm test` | Runs all tests |
| `npm run lint` | Checks the code style |
| `npm run make-key` | Creates the encryption key |
| `npm run change-key` | Rotates the encryption key |
| `npm run backup` | Saves the database to a private local file |

## Tests

The 63 automated tests need no accounts, keys or internet connection. The database tests run the real SQL files in an in-process Postgres (PGlite), so constraints, permissions and booking functions are tested as they are deployed. Other tests cover prices, encryption, search, receipts and the checks on AI output.

## Project structure

```text
app/          Pages, route handlers and metadata
components/   Interface, with shadcn/ui parts in components/ui
lib/          Booking, payments, AI, encryption and data access
supabase/     Tables, policies, functions and sample data
tests/        Automated tests
scripts/      Keys, backups and deployment settings
docs/         Setup guide, code map and README images
```

The [code map](docs/CODE-MAP.md) says what each important file does.

## Credits

Designed and built by **Israr Ahmed** ([@Israr29](https://github.com/Israr29)).

The layout takes inspiration from Airbnb. BookIN is an independent project and has no connection with Airbnb. Photos come from Unsplash, and each photographer is named in [`supabase/listings-data.sql`](supabase/listings-data.sql). The header icons are original 3D renders made for this project.

If the code helped you, a star helps other developers find it.
