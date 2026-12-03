import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { clerkEnabled } from "@/lib/auth/config";

const authenticate = clerkMiddleware({ signInUrl: "/sign-in" });

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return clerkEnabled ? authenticate(request, event) : NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/|_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
