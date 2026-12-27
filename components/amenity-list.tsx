import {
  AirVent, ArrowUpDown, BatteryCharging, Bike, BusFront, Car, Check, Coffee, CookingPot,
  Dumbbell, FlameKindling, Flame, Flower2, Footprints, Heater, LampDesk, Luggage, Mountain, MountainSnow,
  PawPrint, PlaneLanding, Sailboat, Shirt, TreePalm, Utensils, WashingMachine, Waves, WavesLadder, Wifi, Wine,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "Air conditioning": AirVent,
  "Airport pickup": PlaneLanding,
  "Airport shuttle": BusFront,
  "Backup power": BatteryCharging,
  Bar: Wine,
  Barbecue: FlameKindling,
  "Beach access": TreePalm,
  "Beach nearby": TreePalm,
  Bikes: Bike,
  Breakfast: Coffee,
  Canoe: Sailboat,
  Desk: LampDesk,
  Fireplace: Flame,
  "Free parking": Car,
  Garden: Flower2,
  Gym: Dumbbell,
  Heating: Heater,
  "Hiking trails": Footprints,
  Kitchen: CookingPot,
  "Lake view": Waves,
  Laundry: Shirt,
  Lift: ArrowUpDown,
  "Luggage storage": Luggage,
  "Mountain view": Mountain,
  "Pets allowed": PawPrint,
  Pool: WavesLadder,
  Restaurant: Utensils,
  "Ski storage": MountainSnow,
  Washer: WashingMachine,
  Wifi: Wifi,
  "Wood stove": Flame,
};

export function AmenityList({ amenities }: { amenities: string[] }) {
  return (
    <ul className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {amenities.map((name) => {
        const Icon = icons[name] ?? Check;
        return (
          <li key={name} className="flex items-center gap-4">
            <Icon className="size-6 shrink-0" strokeWidth={1.5} aria-hidden /> {name}
          </li>
        );
      })}
    </ul>
  );
}
