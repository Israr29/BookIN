import type { Metadata } from "next";
import Link from "next/link";

import { FactList, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Cookies | BookIN",
  description: "The few cookies BookIN uses to keep you logged in and remember your country.",
  alternates: { canonical: "/cookies" },
};

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      intro="A cookie is a small note that a website keeps in your browser. BookIN only uses the ones that make the site work the way you asked. None are for ads, statistics or tracking, so there is no cookie pop-up. We do count visits with Ahrefs, which sets no cookies. The Privacy page says what it gets."
    >
      <h2>Cookies</h2>
      <FactList
        items={[
          {
            name: "sb-…-auth-token",
            text: "Keeps you logged in. It is set when you log in, and goes away when you log out or after 30 days without a visit.",
          },
          {
            name: "sb-…-code-verifier",
            text: "Makes sure that a link in our email comes back to the same browser. It goes away once you are logged in, or after 30 days.",
          },
          {
            name: "bookin-google",
            text: "Makes sure that a login with Google comes back to the same browser. It is set when you press the Google button, and goes away when you come back or after 10 minutes.",
          },
          {
            name: "bookin-country",
            text: "Remembers the country you picked in the country menu, for 1 year. It is only set when you pick one. Choose the automatic option to remove it.",
          },
        ]}
      />

      <h2>Other things in your browser</h2>
      <p>These work like cookies, but your browser doesn&apos;t send them to us.</p>
      <FactList
        items={[
          {
            name: "bookin-chats-2-…",
            text: "Your last 10 chats with the trip helper, so they are still there after a refresh. Each account has its own, and so do visitors who aren't logged in. They stay until you delete them.",
          },
          {
            name: "bookin-owner",
            text: "A scrambled account number, or “guest”. It tells other open tabs that someone logged in or out, so they don't keep showing the wrong chats.",
          },
          {
            name: "bookin-welcome",
            text: "Remembers when you closed the welcome card, so it stays away for a week.",
          },
          {
            name: "bookin-muted",
            text: "Remembers if you turned the trip helper's sound on or off. It is only saved when you press that button.",
          },
          {
            name: "intro",
            text: "Remembers that you saw the plane video, so it doesn't play again. It goes away when you close the tab.",
          },
        ]}
      />

      <h2>Other websites</h2>
      <p>
        A home or hotel page loads a map from OpenStreetMap when you press &ldquo;Show the map&rdquo;, and that website may
        set its own cookies. When you pay or log in with
        Google, you go to the pages of Safepay or Google. They use their own cookies, and their own rules count there.
      </p>

      <h2>How to remove them</h2>
      <p>
        Open your browser&apos;s settings, look for &ldquo;cookies&rdquo; or &ldquo;site data&rdquo;, and delete what is
        saved for BookIN. If you block all cookies you can still look around, but you can&apos;t log in or book. The{" "}
        <Link href="/privacy">Privacy</Link> page says what we save outside your browser.
      </p>
    </LegalPage>
  );
}
