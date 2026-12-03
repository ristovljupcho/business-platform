import { SignUp } from "@clerk/nextjs";
import { notFound } from "next/navigation";
import { clerkEnabled } from "@/lib/auth/config";

export default function SignUpPage() {
  if (!clerkEnabled) notFound();

  return (
    <div className="site-container grid justify-items-center py-12">
      <SignUp
        path="/sign-up"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/account"
      />
    </div>
  );
}
