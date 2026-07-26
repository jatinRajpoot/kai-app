"use client";

import { Bell, Search } from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import { useCommandPalette } from "@/components/ui/command-palette";
import { cn } from "@/lib/utils";

interface TopbarProps {
  title: string;
  className?: string;
}

export function Topbar({ title, className }: TopbarProps) {
  const { setOpen } = useCommandPalette();

  return (
    <header
      className={cn(
        "flex h-16 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-background)]/80 px-6 backdrop-blur-md",
        className
      )}
    >
      <h1 className="text-xl font-semibold tracking-tight text-[var(--color-foreground)]">
        {title}
      </h1>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setOpen(true)}
          className="flex h-8 items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)] px-3 text-sm text-[var(--color-muted-foreground)] transition-colors hover:border-[var(--color-ring)] hover:text-[var(--color-foreground)]"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="ml-1 hidden rounded border border-[var(--color-border)] bg-[var(--color-background)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--color-muted-foreground)] sm:inline">
            ⌘K
          </kbd>
        </button>

        <button className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-accent)] hover:text-[var(--color-foreground)]">
          <Bell className="h-4 w-4" />
        </button>

        <UserButton
          appearance={{
            elements: {
              avatarBox: "h-8 w-8",
            },
          }}
        />
      </div>
    </header>
  );
}
