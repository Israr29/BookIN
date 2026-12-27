import { getListingMetadata, ListingPage } from "@/components/listing-page";
import { getFirstIds } from "@/lib/places";

type Props = PageProps<"/homes/[id]">;

// [id] in the folder name means this one file answers every address like
// /homes/some-home. "params" tells us which one the visitor opened.
export default function HomePage({ params }: Props) {
  return <ListingPage type="home" params={params} />;
}

export async function generateMetadata({ params }: Props) {
  return getListingMetadata("home", (await params).id);
}

export function generateStaticParams() {
  return getFirstIds("home");
}
