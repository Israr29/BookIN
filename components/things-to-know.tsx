import Image from "next/image";
import { Suspense } from "react";

import { CancelPolicy } from "@/components/cancel-policy";
import type { Listing } from "@/types";

export function ThingsToKnow({ listing }: { listing: Listing }) {
  const isHome = listing.type === "home";
  const most = listing.type === "home" ? listing.guests : Math.max(...listing.rooms.map((room) => room.guests));
  const guests = most === 1 ? "1 guest" : `${most} guests`;

  // Sample rules: the same for every home, and the same for every hotel.
  const items = [
    {
      icon: "door",
      title: isHome ? "Check in after 3:00 PM" : "Check in after 2:00 PM",
      lines: [
        isHome ? "Check out before 11:00 AM" : "Check out before 12:00 PM",
        isHome ? "Your host meets you with the keys" : "The front desk has your key",
      ],
    },
    {
      icon: "clipboard",
      title: "House rules",
      lines: [
        isHome ? `${guests} at most` : `${guests} at most in the largest room`,
        listing.amenities.includes("Pets allowed") ? "Pets are welcome" : "No pets",
        "No smoking inside",
        "Quiet after 10:00 PM",
      ],
    },
    {
      icon: "shield",
      title: "Safety",
      lines: ["Smoke alarm", "Fire extinguisher", "First aid kit"],
    },
  ];

  return (
    <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Item key={item.icon} icon={item.icon}>
          <h3 className="font-medium">{item.title}</h3>
          {item.lines.map((line) => (
            <p key={line} className="mt-1 text-sm text-muted-foreground">
              {line}
            </p>
          ))}
        </Item>
      ))}
      <Item icon="calendar">
        <h3 className="font-medium">Cancellation</h3>
        <Suspense>
          <CancelPolicy listing={listing} />
        </Suspense>
      </Item>
    </ul>
  );
}

function Item({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 sm:block">
      <Image src={`/icons/${icon}.webp`} alt="" width={96} height={96} className="size-11 shrink-0 sm:mb-3" />
      <div>{children}</div>
    </li>
  );
}
