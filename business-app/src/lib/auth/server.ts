import { auth } from "@clerk/nextjs/server";
import { cache } from "react";
import { notFound } from "next/navigation";
import type { CurrentUserResponse } from "@/lib/api/types";
import { clerkEnabled } from "./config";

export const requireShopSession = cache(async () => {
  if (!clerkEnabled) notFound();
  const session = await auth();
  if (!session.isAuthenticated) return session.redirectToSignIn();

  return session;
});

export const requireAdmin = cache(async () => {
  const session = await requireShopSession();
  const token = await session.getToken();
  if (!token) notFound();
  const origin = (process.env.API_ORIGIN || "http://localhost:8080").replace(
    /\/$/,
    "",
  );
  const response = await fetch(`${origin}/api/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) notFound();
  if (!response.ok) throw new Error("Unable to check admin access.");
  const user: CurrentUserResponse = await response.json();
  if (user.role !== "ADMIN") notFound();
});
