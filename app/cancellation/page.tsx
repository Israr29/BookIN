import type { Metadata } from "next";
import Link from "next/link";

import { Detail, LegalPage } from "@/components/legal-page";
import { daysToCancel, holdMinutes } from "@/lib/booking";

export const metadata: Metadata = {
  title: "Cancellation and refunds | BookIN",
  description: "Until when you can cancel a trip on BookIN and how you get your money back.",
  alternates: { canonical: "/cancellation" },
};

export default function CancellationPage() {
  return (
    <LegalPage
      title="Cancellation and refunds"
      intro={`Cancel up to ${daysToCancel} days before check-in and you get everything back. After that, there is no refund. This is the same for every home and hotel.`}
    >
      <p>
        BookIN is a practice site. Payments go through Safepay&apos;s practice system with test cards, so no real money is
        charged and no real money is sent back. The steps below are how the site works.
      </p>

      <h2>When you can cancel</h2>
      <ul>
        <li>
          The last day is {daysToCancel} days before check-in. For a check-in on January 20, that is January{" "}
          {20 - daysToCancel}. The day ends at midnight UTC (world time).
        </li>
        <li>You see your own last day before you pay, on your receipt, and in Trips.</li>
        <li>
          If check-in is less than {daysToCancel} days away when you book, you can&apos;t get a refund. The page says so
          before you pay.
        </li>
        <li>There is also no refund if you don&apos;t come, or leave early.</li>
      </ul>

      <h2>How to cancel</h2>
      <p>
        Open <Link href="/trips">Trips</Link>, choose the trip and press <strong>Cancel trip</strong>. We show how much you
        get back and ask you to confirm. Then we send you an email.
      </p>

      <h2>What you get back</h2>
      <ul>
        <li>Everything you paid for that trip, with the cleaning fee. We don&apos;t keep a fee.</li>
        <li>It goes back to the card you paid with. You don&apos;t need to ask for it.</li>
        <li>
          We ask Safepay for the refund right away. Sometimes Safepay can only do it the next day. After that, banks often
          need 5 to 10 days to show it.
        </li>
        <li>If you used a discount code, you can use it again.</li>
      </ul>

      <h2>If something goes wrong with a payment</h2>
      <ul>
        <li>
          We hold your dates for {holdMinutes} minutes while you pay. If you pay later and someone else has taken the dates,
          we cancel the booking and send all the money back.
        </li>
        <li>A booking is only confirmed after Safepay tells our server that the right amount was paid.</li>
      </ul>

      <h2>Changing a trip</h2>
      <p>You can&apos;t change the dates or guests after you pay. Cancel the trip while it is free, then book again.</p>

      <h2>Your rights</h2>
      <p>
        In the European Union and the United Kingdom, the usual 14 days to change your mind about an online order don&apos;t
        count for a stay on fixed dates. The rules on this page count instead. Nothing here takes away a right that the law
        in your country gives you.
      </p>

      <h2>Questions and complaints</h2>
      <p>
        Write to <Detail name="email" /> with your booking number, which is on your receipt. We answer{" "}
        <Detail name="replyTime" />.
      </p>
    </LegalPage>
  );
}
