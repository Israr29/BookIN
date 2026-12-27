"use client";

import { BedDouble, Users } from "lucide-react";

import { money } from "@/lib/listings";
import { useBooking } from "@/lib/use-booking";
import type { Hotel } from "@/types";

// The room types of a hotel. Picking one also changes the booking card.
export function RoomList({ hotel }: { hotel: Hotel }) {
  const { rooms, room: chosen, change } = useBooking(hotel);

  return (
    <ul className="mt-5 space-y-3">
      {rooms.map((room) => (
        <li key={room.id}>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-5 has-checked:border-foreground has-checked:ring-1 has-checked:ring-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50">
            <span className="min-w-0">
              <span className="block font-semibold">{room.name}</span>
              <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <BedDouble className="size-4" aria-hidden /> {room.beds}
                </span>
                <span className="flex items-center gap-2">
                  <Users className="size-4" aria-hidden /> {room.guests === 1 ? "1 guest" : `${room.guests} guests`}
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-4 text-right">
              <span>
                <span className="block">
                  <span className="font-semibold">{money(room.pricePerNight)}</span>{" "}
                  <span className="text-sm">per night</span>
                </span>
                <span className="block text-sm text-muted-foreground">
                  {room.roomsLeft === 0
                    ? "Sold out"
                    : room.roomsLeft === 1
                      ? "1 room left"
                      : `${room.roomsLeft} rooms left`}
                </span>
              </span>
              <input
                type="radio"
                name="room"
                value={room.id}
                checked={room.id === chosen?.id}
                disabled={room.roomsLeft === 0}
                onChange={() => change({ room: room.id })}
                className="size-5 accent-foreground outline-none"
              />
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}
