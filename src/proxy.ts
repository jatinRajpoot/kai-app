import { clerkMiddleware } from "@clerk/nextjs/server";

// clerkMiddleware is still required for Clerk to work.
// Auth checks live on each protected page, layout, and API route
// instead of path matching here (createRouteMatcher is deprecated).
export default clerkMiddleware();

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
