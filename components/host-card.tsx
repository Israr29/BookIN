import { Star } from "lucide-react";

import { Avatar } from "@/components/avatar";
import type { getHost } from "@/lib/places";

export function HostCard({ host }: { host: Awaited<ReturnType<typeof getHost>> }) {
  const facts = [
    { label: "Rating", value: host.rating.toFixed(2), hasStar: true },
    { label: "Reviews", value: host.reviewCount.toLocaleString("en-US") },
    { label: "Host since", value: host.hostingSince },
  ];

  return (
    <div className="mt-6 flex flex-col gap-8 rounded-3xl bg-muted px-6 py-8 md:px-10 md:py-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
      <div className="flex flex-col items-center gap-5 text-center md:flex-row md:gap-7 md:text-left">
        <Avatar name={host.name} className="size-24 text-4xl md:size-28 md:text-5xl" />
        <div>
          <h3 className="text-3xl leading-tight font-semibold tracking-[-0.02em]">{host.name}</h3>
          <p className="mt-2 max-w-[42ch] leading-relaxed text-balance">{host.about}</p>
        </div>
      </div>

      <dl className="grid shrink-0 grid-cols-3 divide-x border-t pt-6 text-center lg:border-t-0 lg:pt-0">
        {facts.map(({ label, value, hasStar }) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1 px-2 lg:px-7 lg:last:pr-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="flex items-center justify-center gap-1 text-xl font-semibold min-[360px]:text-2xl tabular-nums">
              {value}
              {hasStar && <Star className="size-4 shrink-0 fill-current" aria-hidden />}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
