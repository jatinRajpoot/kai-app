import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-8">
      <Link href="/" className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-primary)]">
          <span className="text-sm font-bold text-[var(--color-primary-foreground)]">
            K
          </span>
        </div>
        <span className="text-xl font-semibold tracking-tight">
          Kai
        </span>
      </Link>

      <SignIn
        forceRedirectUrl="/dashboard"
        signUpUrl="/sign-up"
        appearance={{
          elements: {
            card: "shadow-none border border-border",
          },
        }}
      />
    </div>
  );
}
