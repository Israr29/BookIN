# Code map

Which file does what. Back to the [README](../README.md).

| Path | What it is |
| --- | --- |
| `app/layout.tsx` | The frame around every page. Loads the font |
| `app/page.tsx` | The page at `/` |
| `app/globals.css` | Colors, corner sizes and animations |
| `components/ui/` | shadcn/ui parts: button, card, badge, separator |
| `components/site-header.tsx` | The bar at the top of every page |
| `components/account-menu.tsx` | The menu that opens from the header |
| `components/site-footer.tsx`, `components/footer-account.tsx` | The links at the bottom of every page |
| `app/not-found.tsx`, `public/lost/` | What visitors see when a page doesn't exist |
| `app/homes/[id]/`, `app/hotels/[id]/` | One page each for every home and every hotel. The id in the address picks which one |
| `components/listing-page.tsx` | What those two pages show |
| `components/booking-card.tsx`, `components/booking-bar.tsx` | Dates, guests and price: the card on computers, the bar on phones |
| `components/section-nav.tsx` | The menu that replaces the header while you scroll a home or hotel |
| `components/area-map.tsx` | The free OpenStreetMap map. It loads when someone presses its button |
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
| `components/visit-counter.tsx`, `lib/visit-counter.ts` | Counts visits with Ahrefs on public pages, and takes private parts out of the addresses |
| `lib/read-text.ts` | Reads a message from Safepay, but never more than it should be |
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
| `lib/break-long.ts` | Puts a very long email address on two lines in the PDF |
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
| `lib/amounts.ts` | Finds the prices in a sentence, so the AI can't make one up |
| `components/compare-*.tsx` | The "Compare" ticks, the bar with the ticked places and the side-by-side window |
| `components/search-results-area.tsx` | Shows on the search page that a new list is loading, and tells screen readers how many places there are |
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
