import type { Instrumentation } from "next";

// Next.js calls this when a page or an action breaks, so we hear about it even when no code
// of ours caught the error.
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportProblem } = await import("@/lib/problems");
  // routePath is the kind of page, such as /trips/[id], so it says nothing about the guest.
  reportProblem(`A page broke (${context.routePath})`, error);
};
