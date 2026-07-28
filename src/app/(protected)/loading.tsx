"use client"

import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { useNavigationStatus } from "@/components/shared/navigation-status"

export default function ProtectedLoading() {
  const { markSkeletonMounted, markSkeletonUnmounted } = useNavigationStatus()

  React.useEffect(() => {
    markSkeletonMounted()
    return () => {
      markSkeletonUnmounted()
    }
  }, [markSkeletonMounted, markSkeletonUnmounted])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-in fade-in duration-150">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl text-primary" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  )
}
