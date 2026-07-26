"use client"

import Link from "next/link"
import { motion } from "framer-motion"

const container = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
    },
  },
}

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
  },
}

export function LandingContent() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-background)] px-6">
      <motion.div
        className="flex max-w-xl flex-col items-center text-center"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={fadeUp} className="mb-6 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)]">
            <span className="text-sm font-bold text-[var(--color-primary-foreground)]">
              K
            </span>
          </div>
        </motion.div>

        <motion.h1
          variants={fadeUp}
          className="text-6xl font-semibold tracking-tight text-[var(--color-foreground)] sm:text-7xl"
        >
          Kai
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="mt-4 text-lg font-medium text-[var(--color-muted-foreground)]"
        >
          Intelligent task management
        </motion.p>

        <motion.p
          variants={fadeUp}
          className="mt-4 max-w-md text-base leading-relaxed text-[var(--color-muted-foreground)]"
        >
          A beautifully crafted productivity app that helps you organize your
          work, track progress, and stay focused on what matters most.
        </motion.p>

        <motion.div
          variants={fadeUp}
          className="mt-10 flex items-center gap-4"
        >
          <Link
            href="/sign-up"
            className="inline-flex h-11 items-center rounded-full bg-[var(--color-primary)] px-6 text-sm font-medium text-[var(--color-primary-foreground)] transition-opacity hover:opacity-90"
          >
            Get Started
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex h-11 items-center rounded-full border border-[var(--color-border)] px-6 text-sm font-medium text-[var(--color-foreground)] transition-colors hover:bg-[var(--color-accent)]"
          >
            Sign In
          </Link>
        </motion.div>
      </motion.div>
    </div>
  )
}
