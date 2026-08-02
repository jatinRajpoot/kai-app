"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useUser, useClerk } from "@clerk/nextjs"

import {
  LayoutDashboard,
  FolderKanban,
  Calendar,
  BarChart3,
  Settings,
  Bell,
  Search,
  Command,
  Sun,
  Moon,
  LogOut,
  User,
  Shield,
  Palette,
  Menu,
  X,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useTheme } from "@/components/theme-provider"
import { useNavigationStatus } from "@/components/shared/navigation-status"

// Defer non-critical chrome so they don't compete with LCP
const NotificationPanel = dynamic(
  () =>
    import("@/components/shared/notification-panel").then(
      (m) => m.NotificationPanel
    ),
  { ssr: false }
)

const SearchDialog = dynamic(
  () =>
    import("@/components/shared/search-dialog").then((m) => m.SearchDialog),
  { ssr: false }
)

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
]

const bottomItems = [
  { href: "/settings", label: "Settings", icon: Settings },
]

function getInitials(firstName?: string | null, lastName?: string | null): string {
  const first = firstName?.[0] || ""
  const last = lastName?.[0] || ""
  return (first + last).toUpperCase() || "U"
}

export function ProtectedShell({
  children,
  firstName: serverFirstName,
  lastName: serverLastName,
}: {
  children: React.ReactNode
  firstName?: string | null
  lastName?: string | null
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoaded: isUserLoaded } = useUser()
  const { signOut, openUserProfile } = useClerk()
  const { mode, setMode } = useTheme()
  const { startNavigation } = useNavigationStatus()

  const [notificationOpen, setNotificationOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false)

  // Close mobile drawer on route change
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileMenuOpen(false)
  }, [pathname])

  // Belt-and-braces client-side auth guard: once Clerk has loaded the session,
  // if we're not actually signed in (e.g. the server layout passed but the
  // session cookie was stale during a client navigation), send the user to
  // the sign-in page instead of rendering an empty shell.
  React.useEffect(() => {
    if (isUserLoaded && !user) {
      const redirectUrl = encodeURIComponent(pathname)
      window.location.assign(`/sign-in?redirect_url=${redirectUrl}`)
    }
  }, [isUserLoaded, user, pathname])

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (e.key === "k" && mod) {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
      if (e.key === "." && mod) {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
      if (e.key === "/" && mod) {
        e.preventDefault()
        setSidebarCollapsed((prev) => !prev)
      }
      if (e.key === "n" && mod && !e.shiftKey) {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent("kai:new-task"))
      }
      if (e.key === "Escape") {
        setMobileMenuOpen(false)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  const currentFirstName = user?.firstName || serverFirstName
  const currentLastName = user?.lastName || serverLastName
  const initials = getInitials(currentFirstName, currentLastName)
  const userFullName = user?.fullName || [currentFirstName, currentLastName].filter(Boolean).join(" ") || "User"
  const userEmail = user?.emailAddresses?.[0]?.emailAddress || ""

  const toggleQuickTheme = () => {
    if (mode === "dark") {
      setMode("light")
    } else {
      setMode("dark")
    }
  }

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Mobile-only header (desktop has its own above) */}
      <div className="md:hidden flex h-16 items-center justify-between px-5 border-b border-border/40">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
            K
          </div>
          <span className="text-base font-bold tracking-tight text-foreground">
            Kai
          </span>
        </div>
        {/* Mobile menu close button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden h-8 w-8 text-muted-foreground"
          onClick={() => setMobileMenuOpen(false)}
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150",
                isActive
                  ? "bg-primary/10 text-primary shadow-2xs font-bold"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="px-3 pb-4">
        <Separator className="mb-3" />
        {bottomItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150",
                isActive
                  ? "bg-primary/10 text-primary shadow-2xs font-bold"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )

  // While Clerk is still loading the session, render a branded loader instead
  // of a blank white page (this is the state users hit right after sign-in).
  if (!isUserLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm animate-pulse">
            K
          </div>
          <p className="text-xs font-medium text-muted-foreground">Loading Kai...</p>
        </div>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className="flex h-screen bg-background text-foreground transition-colors duration-200 overflow-hidden">
        {/* Desktop Permanent Sidebar */}
        <aside className={cn("hidden md:flex flex-col border-r border-border bg-sidebar dark:bg-sidebar shrink-0 transition-[width] duration-200 ease-out", sidebarCollapsed ? "w-16" : "w-[260px]")}>
          <div className={cn("flex h-16 items-center border-b border-border/40", sidebarCollapsed ? "justify-center px-2" : "justify-between px-5")}>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground shadow-sm">
                K
              </div>
              {!sidebarCollapsed && (
                <span className="text-base font-bold tracking-tight text-foreground whitespace-nowrap">Kai</span>
              )}
            </div>
            {!sidebarCollapsed && (
              <Button variant="ghost" size="icon" className="hidden md:flex h-7 w-7 text-muted-foreground" onClick={() => setSidebarCollapsed(true)} aria-label="Collapse sidebar">
                <ChevronsLeft className="h-4 w-4" />
              </Button>
            )}
          </div>
          {sidebarCollapsed ? (
            <button
              onClick={() => setSidebarCollapsed(false)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors self-center mt-3"
              aria-label="Expand sidebar"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          ) : null}
          {SidebarContent}
        </aside>

        {/* Mobile drawer — CSS transitions instead of Framer Motion on every layout render */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden"
            aria-hidden
          />
        )}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 w-[280px] bg-sidebar border-r border-border shadow-2xl md:hidden transition-transform duration-200 ease-out",
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full pointer-events-none"
          )}
          aria-hidden={!mobileMenuOpen}
        >
          {SidebarContent}
        </aside>

        {/* Main Content View */}
        <div className="flex flex-1 flex-col overflow-hidden w-full">
          {/* Header */}
          <header className="flex h-16 items-center justify-between border-b border-border bg-card/50 px-3 sm:px-6 backdrop-blur-md shrink-0">
            {/* Left section: Hamburger button for mobile & Mobile Brand Logo */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-9 w-9 text-foreground"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open Mobile Menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2 md:hidden">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-primary-foreground shadow-xs">
                  K
                </div>
                <span className="font-bold tracking-tight text-foreground text-sm">Kai</span>
              </div>
            </div>

            {/* Right section: Header actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-2.5 sm:px-3 gap-2 text-muted-foreground border-border hover:text-foreground"
                onClick={() => setSearchOpen(true)}
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline font-medium text-xs sm:text-sm">Search</span>
                <kbd className="pointer-events-none hidden h-5 select-none items-center gap-0.5 rounded-md border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground sm:flex font-semibold">
                  <Command className="h-3 w-3" />K
                </kbd>
              </Button>

              {/* Quick Theme Toggle Button */}
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 text-muted-foreground hover:text-foreground shrink-0"
                onClick={toggleQuickTheme}
                title="Toggle Light / Dark mode"
              >
                {mode === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
              </Button>

              {/* Notifications */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-9 w-9 text-muted-foreground hover:text-foreground shrink-0"
                  onClick={() => setNotificationOpen(!notificationOpen)}
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
                </Button>
                {notificationOpen && (
                  <NotificationPanel
                    open={notificationOpen}
                    onOpenChange={setNotificationOpen}
                  />
                )}
              </div>

              <Separator orientation="vertical" className="mx-0.5 sm:mx-1 h-6 bg-border" />

              {/* User Dropdown Menu (Clerk Integrated) */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full ring-2 ring-primary/20 hover:ring-primary/50 transition-all shrink-0">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user?.imageUrl} alt={userFullName} loading="lazy" decoding="async" />
                      <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="font-normal p-3 pb-2">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-semibold leading-none text-foreground">{userFullName}</p>
                      {userEmail && (
                        <p className="text-xs text-muted-foreground leading-none truncate mt-1">
                          {userEmail}
                        </p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => { startNavigation("/settings"); router.push("/settings"); }}>
                    <User className="mr-2 h-4 w-4 text-primary" />
                    <span>Account Profile</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => { startNavigation("/settings"); router.push("/settings"); }}>
                    <Palette className="mr-2 h-4 w-4 text-primary" />
                    <span>Theme & Colors</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openUserProfile()}>
                    <Shield className="mr-2 h-4 w-4 text-primary" />
                    <span>Clerk Security</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => signOut({ redirectUrl: "/sign-in" })}
                    className="text-red-600 dark:text-red-400 focus:bg-red-50 dark:focus:bg-red-950/40"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8">{children}</main>
        </div>

        {searchOpen && (
          <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
        )}
      </div>
    </TooltipProvider>
  )
}
