import { getListingMetadata, ListingPage } from "@/components/listing-page";
import { getFirstIds } from "@/lib/places";

type Props = PageProps<"/hotels/[id]">;

// [id] in the folder name means this one file answers every address like
// /hotels/some-hotel. "params" tells us which one the visitor opened.
export default function HotelPage({ params }: Props) {
  return <ListingPage type="hotel" params={params} />;
}

export async function generateMetadata({ params }: Props) {
  return getListingMetadata("hotel", (await params).id);
}

export function generateStaticParams() {
  return getFirstIds("hotel");
}
