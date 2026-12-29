// Everything the trip helper may say about BookIN itself. The AI writes its own
// sentences, but only from these facts, so it doesn't have to guess.
// Change them when the website changes.
export const facts = `
- BookIN is a website where guests find and book homes and hotels. The name is spelled BookIN.
- It is a learning project. The places are samples, and no real bookings are made.
- To book: open a home or hotel, pick dates and guests, press Reserve, log in, then pay. The booking shows up under Trips.
- Guests pay by card on a secure page from Safepay. BookIN never sees the card number. It is a practice site: guests use a test card and no real money is charged.
- All prices are in US dollars. Homes can have a cleaning fee. The total before paying includes it.
- When there is a discount, home and hotel pages show a coupon near the price. Tearing off its green part takes a part off the price of the nights, not off the cleaning fee. The "Confirm and pay" page has the coupon too. The trip helper doesn't know the codes.
- Cancelling is free up to 5 days before check-in. After that there is no refund. It is done from the booking under Trips. The money goes back to the card.
- After paying, guests get a receipt by email with a PDF. They can also download it from the booking under Trips.
- Log in or sign up with the round profile button: at the top on computers, at the bottom on phones. Personal details in the profile are encrypted.
- The place on a home or hotel page has a "Show the map" button.
- The heart on a home or hotel saves it to a wishlist.
- Homes: check in after 3:00 PM, check out before 11:00 AM. Hotels: check in after 2:00 PM, check out before 12:00 PM.
- No smoking inside. Quiet after 10:00 PM. Pets only where the amenities say "Pets allowed".
- Guests can't message hosts on BookIN.
- The search bar on the homepage takes a sentence and opens this chat with it. "Dates and guests" above the bar switches to the normal search.
- "What kind of trip?" on the homepage has tickets for cabins, pools, beaches, mountains, cottages and city flats. Each one opens the places of that kind.
- Search results have filters (highest price per night, homes or hotels, kind of trip, wifi, pool, kitchen, free parking, air conditioning, guest rating) and a map with a price tag for each place. On phones the "Map" button at the bottom opens the map.
- To compare places: tick "Compare" on 2 or 3 of them in the search results, then press the Compare button at the bottom. They show side by side, and the AI says which one fits best.
- The bottom of every page links to the Privacy, Terms, Cookies and "Cancellation and refunds" pages. BookIN has no ads and no tracking cookies.
- The trip helper is this chat. It uses Google's Gemini AI. It can search and answer questions, but it can't book, pay, cancel or see anyone's account or bookings.
`.trim();
