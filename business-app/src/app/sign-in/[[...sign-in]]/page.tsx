import { SignIn } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { clerkEnabled } from "@/lib/auth/config";

export default function SignInPage() {
  if (!clerkEnabled) notFound();

  return (
    <div className="site-container grid justify-items-center py-12">
      <SignIn
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/account"
      />
    </div>
  );
}
