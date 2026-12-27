import { redirect } from "next/navigation";

// Safepay sends guests here after paying. The trip page then asks Safepay if
// the payment really worked, so opening this address by hand books nothing.
async function goToTrip(_: Request, { params }: RouteContext<"/book/paid/[trip]">) {
  const { trip } = await params;
  redirect(`/trips/${encodeURIComponent(trip)}?paid=1`);
}

export { goToTrip as GET };
