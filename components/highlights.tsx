import {
  BatteryCharging, Bike, CalendarCheck, Car, Coffee, Flame, Footprints, LampDesk, Mountain, PawPrint, TreePalm, Waves,
  WavesLadder, type LucideIcon,
} from "lucide-react";

import type { Listing } from "@/types";

type Highlight = { icon: LucideIcon; title: string; text: string };

// What makes a place stand out, best first. It only uses what the place has.
const byAmenity: Record<string, Highlight> = {
  Pool: { icon: WavesLadder, title: "Go for a swim", text: "There's a pool here for guests." },
  "Beach access": { icon: TreePalm, title: "Straight to the beach", text: "Guests can walk onto the beach from here." },
  "Lake view": { icon: Waves, title: "Lake view", text: "You can see the water from here." },
  "Mountain view": { icon: Mountain, title: "Mountain view", text: "Wake up to the mountains." },
  "Beach nearby": { icon: TreePalm, title: "Near the beach", text: "The beach is a short trip away." },
  Fireplace: { icon: Flame, title: "Warm evenings", text: "Sit by the fireplace when it gets cold." },
  "Wood stove": { icon: Flame, title: "Warm evenings", text: "A wood stove keeps the place warm." },
  "Hiking trails": { icon: Footprints, title: "Walks nearby", text: "Hiking trails are close to the door." },
  Bikes: { icon: Bike, title: "Bikes to borrow", text: "Guests can use the bikes." },
  Breakfast: { icon: Coffee, title: "Breakfast here", text: "Start the day without going out." },
  "Backup power": { icon: BatteryCharging, title: "Backup power", text: "The lights stay on during a power cut." },
  Desk: { icon: LampDesk, title: "A place to work", text: "There's a proper desk." },
  "Pets allowed": { icon: PawPrint, title: "Bring your pet", text: "Pets are welcome." },
  "Free parking": { icon: Car, title: "Park for free", text: "You don't pay for parking." },
};

export function Highlights({ listing }: { listing: Listing }) {
  const found = Object.keys(byAmenity)
    .filter((name) => listing.amenities.includes(name))
    .map((name) => byAmenity[name])
    .slice(0, 2);
  const all: Highlight[] = [
    ...found,
    { icon: CalendarCheck, title: "Plans can change", text: "Cancel for free up to 5 days before check-in." },
  ];

  return (
    <ul className="space-y-6">
      {all.map(({ icon: Icon, title, text }) => (
        <li key={title} className="flex gap-6">
          <Icon className="mx-2 mt-0.5 size-7 shrink-0" strokeWidth={1.5} aria-hidden />
          <div>
            <h3 className="font-medium">{title}</h3>
            <p className="text-sm text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
