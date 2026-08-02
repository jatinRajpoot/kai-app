import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server"
import { ProtectedShell } from "./protected-shell"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Fast server auth without making blocking external HTTP network requests to Clerk
  await auth.protect()

  return (
    <ClerkProvider>
      <ProtectedShell>
        {children}
      </ProtectedShell>
    </ClerkProvider>
  )
}
