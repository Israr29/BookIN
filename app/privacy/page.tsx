import type { Metadata } from "next";
import Link from "next/link";

import { Detail, FactList, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy | BookIN",
  description: "What BookIN saves about you, why, who else gets it and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

// Keep this page the same as what the code really does. The details that only the owner
// knows are in data/legal.ts.
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      intro="This page says what BookIN saves about you, why, who else gets it, and how you can have it removed. BookIN has no ads, counts visits without cookies, and we don't sell your details."
    >
      <h2>Who is responsible</h2>
      <p>
        BookIN is a learning project with sample homes and hotels. It is run by <Detail name="owner" />. You can write to <Detail name="email" />. BookIN is meant for{" "}
        <Detail name="countries" />, and for people who are 18 or older. You can look around from
        other countries too.
      </p>

      <h2>What we save</h2>
      <FactList
        items={[
          {
            name: "Your account",
            text: "Your name, email and password. The password is saved scrambled (hashed), so we can't read it. If you log in with Google, Google sends us your name, your email and a link to your profile picture. We need this to log you in.",
          },
          {
            name: "Personal details, only if you add them",
            text: "Phone number, date of birth, address, a private email, and an emergency contact. They are encrypted before they are saved. If you add an emergency contact, please ask that person first, because it includes their name and phone number.",
          },
          { name: "Wishlists", text: "The names of your lists and the places in them." },
          {
            name: "Bookings",
            text: "The place and how it looked when you booked it, your dates, number of guests, price, discount code, payment and refund numbers from Safepay, when you paid, and when we emailed you. We never get your card number.",
          },
          {
            name: "Tries",
            text: "To stop people from guessing passwords or overloading the site, we count tries per email, account and IP address. We save these in a scrambled form. A count ends after a day at most, and a daily clean-up removes it.",
          },
          {
            name: "Errors",
            text: "When something breaks, we save what went wrong for 30 days. Emails, links and long numbers are taken out first.",
          },
        ]}
      />
      <p>
        We use the account, bookings and wishlists to give you what you asked for. We use the tries and errors because we
        need to keep the site safe and working. The personal details are your choice, and you can remove them in your{" "}
        <Link href="/profile">profile</Link>.
      </p>

      <h2>What stays in your browser</h2>
      <p>
        Your chats with the trip helper are saved only in your own browser, separately for each account. Chats from when
        you aren&apos;t logged in can be read by anyone who uses the same browser. The <Link href="/cookies">Cookies</Link> page
        lists everything BookIN keeps there.
      </p>

      <h2>Who else gets something</h2>
      <p>We use these companies to run BookIN. Each one only gets what is listed here.</p>
      <FactList
        items={[
          {
            name: "Supabase",
            text: "Keeps the database and the logins, so everything in “What we save”.",
          },
          {
            name: "Vercel",
            text: "Runs the website when it is online. It sees your IP address, and tells us which country it is from, so we can show places near you. We don't save that country.",
          },
          {
            name: "Safepay",
            text: "Handles the test payments. We send the price and a booking number. You type your card on Safepay's own page. BookIN only uses Safepay's practice system.",
          },
          {
            name: "Google Gemini",
            text: "Writes the trip helper's answers, reads searches in your own words and compares places. It gets what you type there, your filters and dates, and public facts about places. We don't send your name, email or bookings. We use the free plan, so Google may use these texts to improve its products, and people at Google may read them. Please don't type personal details there. All of this is off for visitors from the European Economic Area, Switzerland and the United Kingdom, because Google doesn't allow the free plan there.",
          },
          {
            name: "Gmail",
            text: "Sends your receipt and cancellation emails, with your name, email, trip and price. A copy stays in our mailbox.",
          },
          {
            name: "Ahrefs",
            text: "Counts the visits to BookIN when it is online, so we can see which pages people use. It only runs on the homepage, the lists of places, the pages of homes and hotels, and these information pages, never on your profile, trips, wishlists or checkout. It gets the address of the page without your dates, guests or search words, the links you click, when you send a form but not what you typed, the website you came from, your browser, language and screen size. It works out your country and city from your IP address and says it doesn't keep that address. It sets no cookies, and says it recognizes the same visitor only within one day.",
          },
          { name: "Google login", text: "Only if you press the Google button. Google then knows that you use BookIN." },
          {
            name: "Unsplash, OpenStreetMap and OpenFreeMap",
            text: "Photos and maps load straight from these services, so they see your IP address and browser. The map services also see which area you look at. The OpenStreetMap map on a home or hotel page only loads when you press “Show the map”.",
          },
        ]}
      />
      <p>These companies may handle details in other countries than yours, such as the United States.</p>
      <p>
        Here is what we use from Google login: your name to greet you and to put on receipts, and your email to log you in
        and to send receipts. We don&apos;t use it for anything else.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>
          Accounts, personal details, wishlists and bookings: <Detail name="keepAccounts" />.
        </li>
        <li>
          Backups, which are copies of the database on the owner&apos;s computer: <Detail name="keepBackups" />.
        </li>
        <li>Errors: 30 days.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>
          In your <Link href="/profile">profile</Link> you can change your name, and change or remove your personal
          details.
        </li>
        <li>You can delete your wishlists, and your chats in the trip helper.</li>
        <li>
          There is no button yet to delete your account. Write to <Detail name="email" /> from the email of your account.
          When we delete it, your personal details, wishlists and bookings are deleted from the database with it.
        </li>
        <li>
          Write to the same address for a copy of what we have about you, to correct it, or to object to how we use it. We
          answer <Detail name="replyTime" />.
        </li>
        <li>
          Many countries also have a privacy office where you can complain, such as in the European Union, the United
          Kingdom and Brazil.
        </li>
      </ul>

      <h2>How we protect it</h2>
      <p>
        The database only lets you see your own account, wishlists and bookings. Once BookIN is online, it only works over a secure
        connection (https). No website is perfectly safe, so use a password that you don&apos;t use anywhere else.
      </p>

      <h2>Tracking signals and changes</h2>
      <p>
        BookIN doesn&apos;t follow you to other websites, so it works the same with and without a &ldquo;Do Not
        Track&rdquo; signal from your browser. When this page changes, we change the date at the top.
      </p>
    </LegalPage>
  );
}
