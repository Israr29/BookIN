import { makeReceiptFile } from "@/components/receipt-pdf";
import { getAccount } from "@/lib/account";
import { getPlacesById } from "@/lib/places";
import { getReceipt } from "@/lib/receipt";
import { siteUrl } from "@/lib/supabase";
import { getTrip } from "@/lib/trips";

// The "Download receipt" button. getTrip only finds trips of the person who is
// logged in, so nobody can download someone else's receipt.
export async function GET(_: Request, { params }: RouteContext<"/trips/[id]/receipt">) {
  const { id } = await params;
  const [{ user }, trip] = await Promise.all([getAccount(), getTrip(id)]);
  const [listing] = trip ? await getPlacesById([trip.listingId]) : [];
  if (!user || !trip?.charge || !listing) return new Response("Receipt not found", { status: 404 });

  const file = await makeReceiptFile(getReceipt(trip, listing, user, siteUrl));
  return new Response(new Uint8Array(file.content), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `attachment; filename="${file.filename}"`,
      "Cache-Control": "private, no-store", // it holds personal details
    },
  });
}
