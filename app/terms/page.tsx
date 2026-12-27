import type { Metadata } from "next";
import Link from "next/link";

import { Detail, LegalPage } from "@/components/legal-page";
import { daysToCancel, holdMinutes } from "@/lib/booking";

export const metadata: Metadata = {
  title: "Terms | BookIN",
  description: "The rules for using BookIN, a learning project with sample homes and test payments.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      intro="These are the rules for using BookIN. You agree to them when you make an account or book a place."
    >
      <h2>What BookIN is</h2>
      <p>
        BookIN is a learning project. The homes, hotels, hosts and reviews are samples. A booking here is practice: nobody
        is expecting you, and you can&apos;t stay at the place. Payments use Safepay&apos;s practice system, so no real
        money is charged. Please don&apos;t use a real card.
      </p>
      <p>
        BookIN is run by <Detail name="owner" />. Write to <Detail name="email" />. It is meant
        for <Detail name="countries" />.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You need to be 18 or older.</li>
        <li>Use your own email, and keep your password to yourself.</li>
        <li>
          If you think someone else is using your account, choose &ldquo;Log out on all devices&rdquo; in your{" "}
          <Link href="/profile">profile</Link> and set a new password.
        </li>
      </ul>

      <h2>Booking and paying</h2>
      <ul>
        <li>Prices are in US dollars. The total before you pay has every fee in it, such as the cleaning fee.</li>
        <li>You pay the whole price at once, by card, on Safepay&apos;s page.</li>
        <li>
          We hold your dates for {holdMinutes} minutes while you pay. You can hold 3 unpaid places at a time. One stay can be
          up to 90 nights.
        </li>
        <li>
          Your booking is confirmed when Safepay tells our server that you paid the right amount. You then see it in{" "}
          <Link href="/trips">Trips</Link> and get a receipt by email.
        </li>
        <li>
          A discount code takes a part off the price of the nights, not off the cleaning fee. You can use each code once.
        </li>
        <li>Keep to the house rules and the number of guests shown for the place.</li>
      </ul>

      <h2>Cancelling</h2>
      <p>
        You get everything back when you cancel up to {daysToCancel} days before check-in, and nothing after that. The{" "}
        <Link href="/cancellation">Cancellation and refunds</Link> page has all the rules.
      </p>

      <h2>The trip helper</h2>
      <p>
        The trip helper and the comparison are written by Google&apos;s AI and can be wrong. Check the page of the home or
        hotel before you book. If they differ, the price and rules on the &ldquo;Confirm and pay&rdquo; page count. Please
        don&apos;t type personal details in the chat.
      </p>

      <h2>Fair use</h2>
      <p>
        Don&apos;t try to break into BookIN or other people&apos;s accounts, don&apos;t overload the site, and don&apos;t
        use it for anything against the law. We may close an account that does this.
      </p>

      <h2>What we can&apos;t promise</h2>
      <p>
        BookIN is free and made for learning. It can have mistakes, be offline or stop. Nothing in these terms takes away a
        right that the law in your country gives you.
      </p>

      <h2>Complaints and law</h2>
      <p>
        If something is wrong, write to <Detail name="email" /> first. We answer <Detail name="replyTime" />. These terms
        follow the law of <Detail name="law" />. If the law where you live protects you better as a consumer, that
        protection still counts.
      </p>

      <h2>Changes</h2>
      <p>
        When these terms change, we change the date at the top. The <Link href="/privacy">Privacy</Link> page says what we do with your details.
      </p>
    </LegalPage>
  );
}
