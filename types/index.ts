// These types describe the shape of our data. If a listing misses a field or
// has a wrong one, the editor underlines it before the site ever runs.

export type Host = {
  id: string;
  name: string;
  hostingSince: number;
  about: string;
};

export type Photo = {
  id: string; // the photo's id on images.unsplash.com
  alt: string; // what the photo shows, for screen readers
  photographer: string;
  username: string; // the photographer's Unsplash username
};

export type DateRange = {
  from: string; // "2027-01-10"
  to: string; // the checkout day, which is free for the next guest
};

type ListingBase = {
  id: string;
  title: string;
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  description: string;
  amenities: string[];
  photos: Photo[];
  hostId: string;
  rating: number; // average of all reviews, out of 5
  reviewCount: number;
  scores: Scores;
};

export type Home = ListingBase & {
  type: "home";
  propertyType: "Cabin" | "Cottage" | "Villa" | "House" | "Apartment";
  guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  pricePerNight: number; // US dollars
  cleaningFee: number;
  booked: DateRange[];
};

export type Room = {
  id: string;
  name: string;
  beds: string;
  guests: number;
  pricePerNight: number;
  roomsLeft: number; // for one night, before counting the bookings
};

export type Hotel = ListingBase & {
  type: "hotel";
  rooms: Room[];
  booked: (DateRange & { roomId: string })[];
};

// A listing is either a home or a hotel. The "type" field says which.
export type Listing = Home | Hotel;

export type Trip = {
  id: string;
  userId: string;
  status: "pending" | "confirmed" | "cancelled" | "expired";
  listingId: string;
  roomId: string | null; // null for homes
  from: string;
  to: string;
  adults: number;
  children: number;
  infants: number;
  pricePerNight: number;
  cleaningFee: number;
  discountCode: string | null;
  discount: number; // what the code took off, in dollars
  total: number;
  tracker: string | null; // Safepay's id for the payment page
  charge: string | null; // set once it is paid
  createdAt: string;
  paidAt: string | null; // null for older trips
  booked: BookedPlace | null; // how the place looked when it was booked. null for older trips
  refundedAt: string | null;
  receiptSentAt: string | null;
  cancelSentAt: string | null; // when the cancellation email went out
  isUnsure?: boolean; // Safepay didn't answer, so the guest may have paid already
};

// supabase/bookings.sql saves this with each booking, so an old receipt never changes when
// the home or hotel does.
export type BookedPlace = {
  type: "home" | "hotel";
  title: string;
  city: string;
  country: string;
  propertyType: Home["propertyType"] | null; // null for hotels
  photo: Photo | null;
  room: string | null; // the room's name, null for homes
};

export type Review = {
  id: string;
  listingId: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  date: string;
  text: string;
};

export type Scores = {
  stars: number[]; // percent of reviews with 5, 4, 3, 2 and 1 stars
  cleanliness: number;
  accuracy: number;
  checkIn: number;
  communication: number;
  location: number;
  value: number;
};

// Two-letter codes: Africa, Asia, Europe, North America, Oceania, South America.
export type Continent = "AF" | "AS" | "EU" | "NA" | "OC" | "SA";

export type Country = {
  code: string; // two letters, such as "PK"
  name: string;
  continent: Continent;
};

// What we know about where the visitor is. We never keep the IP address.
export type Visitor = {
  countryCode: string; // "" when we don't know
  continent: Continent | "";
  chosen: boolean; // true when the visitor picked the country themselves
};

export type User = {
  name: string;
  email: string;
};

export type Wishlist = {
  id: string;
  name: string;
  listingIds: string[]; // newest first
  cover?: Photo; // from the place that was saved last
};

export type Account = {
  user: User | null; // null when nobody is logged in
  owner: string; // a scrambled account number, or "guest". Keeps the chats of two people in one browser apart
  wishlists: Wishlist[];
  isLoginReady: boolean; // false until Supabase is connected
  hasGoogle: boolean;
  hasAI: boolean; // false in countries where our AI plan isn't allowed (lib/ai-countries.ts)
};

// What a form gets back from the server.
export type FormResult = { ok: true } | { ok: false; error: string; hasAccount?: true };

export type Address = {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
};

export type EmergencyContact = {
  name: string;
  relationship: string;
  phone: string;
};

// Personal details, readable only on our server and by their owner.
export type Details = {
  phone?: string;
  birthDate?: string; // "1998-05-21"
  address?: Address;
  emergencyContact?: EmergencyContact;
  privateEmail?: string; // separate from the email people log in with
};
