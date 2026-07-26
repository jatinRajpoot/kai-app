"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean
  helperText?: string
  icon?: React.ReactNode
  iconRight?: React.ReactNode
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, helperText, icon, iconRight, ...props }, ref) => {
    return (
      <div className="w-full">
        <div className="relative flex items-center">
          {icon && (
            <span className="pointer-events-none absolute left-3.5 text-muted-foreground flex items-center justify-center">
              {icon}
            </span>
          )}
          <input
            type={type}
            className={cn(
              "flex h-10 w-full rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-foreground transition-all duration-150 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 shadow-xs",
              icon && "pl-10",
              iconRight && "pr-10",
              error && "border-red-500 focus-visible:ring-red-400 dark:border-red-500",
              className
            )}
            ref={ref}
            {...props}
          />
          {iconRight && (
            <span className="pointer-events-none absolute right-3.5 text-muted-foreground flex items-center justify-center">
              {iconRight}
            </span>
          )}
        </div>
        {helperText && (
          <p
            className={cn(
              "mt-1.5 text-xs font-medium",
              error ? "text-red-500" : "text-muted-foreground"
            )}
          >
            {helperText}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export { Input }
