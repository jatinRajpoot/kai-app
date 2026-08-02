"use client"

import * as React from "react"
import { motion } from "framer-motion"
import { useUser, useClerk } from "@clerk/nextjs"
import {
  User,
  Bell,
  Moon,
  Sun,
  Laptop,
  Shield,
  Keyboard,
  Camera,
  Mail,
  Save,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  Palette,
  Check,
  Trash2,
  ExternalLink,
  Sliders,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"
import {
  useTheme,
  ACCENT_PRESETS,
  type ColorPreset,
  type ButtonRadius,
  type ThemeMode,
} from "@/components/theme-provider"
import dynamic from "next/dynamic"

// The canvas color wheel (~500 lines) only loads when the theme section needs it
const HsvColorPicker = dynamic(
  () => import("@/components/ui/hsv-color-picker").then((m) => m.HsvColorPicker),
  { ssr: false }
)


interface NotificationPref {
  id: string
  label: string
  description: string
  enabled: boolean
}

function ToggleSwitch({
  checked,
  onCheckedChange,
}: {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        checked ? "bg-primary" : "bg-muted-foreground/30"
      )}
    >
      <motion.span
        className="block h-4 w-4 rounded-full bg-white shadow-sm"
        animate={{ x: checked ? 22 : 2 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  )
}

const shortcuts = [
  { keys: ["⌘", "K"], action: "Open search" },
  { keys: ["⌘", "N"], action: "New task" },
  { keys: ["⌘", "Shift", "P"], action: "New project" },
  { keys: ["⌘", "E"], action: "Edit selected" },
  { keys: ["⌘", "Delete"], action: "Delete selected" },
  { keys: ["⌘", "/"], action: "Toggle sidebar" },
  { keys: ["⌘", "."], action: "Command palette" },
  { keys: ["Esc"], action: "Close dialog" },
]

function getInitials(firstName?: string | null, lastName?: string | null): string {
  const first = firstName?.[0] || ""
  const last = lastName?.[0] || ""
  return (first + last).toUpperCase() || "U"
}

const defaultNotifications: NotificationPref[] = [
  { id: "task_assigned", label: "Task assigned", description: "When someone assigns a task to you", enabled: true },
  { id: "task_completed", label: "Task completed", description: "When a task you created is completed", enabled: true },
  { id: "comments", label: "Comments", description: "When someone comments on your tasks", enabled: true },
  { id: "due_dates", label: "Due dates", description: "Reminders for upcoming due dates", enabled: true },
  { id: "weekly_report", label: "Weekly report", description: "Summary of your weekly productivity", enabled: true },
]

function ProfileFieldsSection({ user }: { user: NonNullable<ReturnType<typeof useUser>["user"]> }) {
  const { toast } = useToast()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [firstName, setFirstName] = React.useState(user.firstName || "")
  const [lastName, setLastName] = React.useState(user.lastName || "")
  const [isUpdatingProfile, setIsUpdatingProfile] = React.useState(false)
  const [isUploadingAvatar, setIsUploadingAvatar] = React.useState(false)
  const [isRemovingAvatar, setIsRemovingAvatar] = React.useState(false)

  const primaryEmail = user.emailAddresses?.[0]?.emailAddress || "No email"
  const initials = getInitials(user.firstName, user.lastName)

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      setIsUploadingAvatar(true)
      await user.setProfileImage({ file })
      toast("Avatar updated successfully!", "success")
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message?: string }[] }
      toast(clerkError?.errors?.[0]?.message || "Failed to update avatar", "error")
    } finally {
      setIsUploadingAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const handleRemoveAvatar = async () => {
    try {
      setIsRemovingAvatar(true)
      await user.setProfileImage({ file: null })
      toast("Avatar removed", "success")
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message?: string }[] }
      toast(clerkError?.errors?.[0]?.message || "Failed to remove avatar", "error")
    } finally {
      setIsRemovingAvatar(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsUpdatingProfile(true)
      await user.update({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      })
      toast("Profile updated successfully", "success")
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message?: string }[] }
      toast(clerkError?.errors?.[0]?.message || "Failed to update profile", "error")
    } finally {
      setIsUpdatingProfile(false)
    }
  }

  return (
    <Card variant="default">
      <CardContent className="p-6 space-y-6">
        {/* Avatar Upload Area */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-border">
          <div className="relative group">
            <Avatar className="h-24 w-24 border-2 border-primary/20 shadow-md">
              <AvatarImage src={user.imageUrl} alt={user.fullName || "User"} loading="lazy" decoding="async" />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploadingAvatar}
              className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-200 text-white cursor-pointer"
            >
              <Camera className="h-6 w-6 mb-1" />
              <span className="text-[10px] font-medium">Upload</span>
            </button>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarChange}
              accept="image/png, image/jpeg, image/webp, image/gif"
              className="hidden"
            />
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-lg text-foreground">{user.fullName || "User"}</h3>
              {user.hasImage && (
                <Badge variant="secondary" className="text-[10px]">Custom Avatar</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Supports PNG, JPG, GIF or WebP under 10MB.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                loading={isUploadingAvatar}
              >
                <Camera className="h-3.5 w-3.5" />
                Change Avatar
              </Button>
              {user.hasImage && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleRemoveAvatar}
                  loading={isRemovingAvatar}
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Profile Name & Email Form */}
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">First Name</label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="First name"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Last Name</label>
              <Input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Last name"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Email Address</label>
            <Input
              value={primaryEmail}
              disabled
              icon={<Mail className="h-4 w-4" />}
              iconRight={<Badge variant="secondary" className="text-[10px] bg-green-100 dark:bg-green-950 text-green-700 dark:text-green-300">Verified</Badge>}
            />
            <p className="text-[11px] text-muted-foreground">
              Primary email managed via Clerk authentication.
            </p>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={isUpdatingProfile}>
              <Save className="h-4 w-4" />
              Update Profile
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function SecuritySection({ user }: { user: NonNullable<ReturnType<typeof useUser>["user"]> }) {
  const { openUserProfile } = useClerk()
  const { toast } = useToast()

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showCurrent, setShowCurrent] = React.useState(false)
  const [showNew, setShowNew] = React.useState(false)
  const [isChangingPassword, setIsChangingPassword] = React.useState(false)

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      toast("New passwords do not match", "error")
      return
    }

    if (newPassword.length < 8) {
      toast("Password must be at least 8 characters long", "error")
      return
    }

    try {
      setIsChangingPassword(true)
      await user.updatePassword({
        currentPassword,
        newPassword,
      })
      toast("Password updated successfully!", "success")
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (err: unknown) {
      const clerkError = err as { errors?: { message?: string }[] }
      toast(clerkError?.errors?.[0]?.message || "Failed to update password. Check current password.", "error")
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card variant="default">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>
            Update your account password for enhanced security.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6 pt-0 space-y-4">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Current Password</label>
              <div className="relative">
                <Input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  required
                  icon={<Lock className="h-4 w-4" />}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">New Password</label>
                <div className="relative">
                  <Input
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Confirm New Password</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-[11px] text-muted-foreground">
                Minimum 8 characters with letters & numbers recommended.
              </p>
              <Button type="submit" loading={isChangingPassword}>
                <Save className="h-4 w-4" />
                Save New Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Advanced Clerk Account Security
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Manage Multi-Factor Authentication (2FA), active device sessions, and OAuth logins.
            </p>
          </div>
          <Button variant="outline" onClick={() => openUserProfile()}>
            <ExternalLink className="h-4 w-4" />
            Open Security Modal
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

function ThemeCustomizerSection() {
  const {
    mode,
    setMode,
    colorPreset,
    setColorPreset,
    customColor,
    setCustomColor,
    buttonRadius,
    setButtonRadius,
    activePrimaryColor,
  } = useTheme()

  const { toast } = useToast()

  const modes: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: "light", label: "Light", icon: <Sun className="h-4 w-4" /> },
    { id: "dark", label: "Dark", icon: <Moon className="h-4 w-4" /> },
    { id: "system", label: "System", icon: <Laptop className="h-4 w-4" /> },
  ]

  const radii: { id: ButtonRadius; label: string; radiusStyle: string }[] = [
    { id: "sm", label: "Slight", radiusStyle: "rounded-md" },
    { id: "md", label: "Medium", radiusStyle: "rounded-lg" },
    { id: "lg", label: "Extra Rounded", radiusStyle: "rounded-xl" },
    { id: "full", label: "Pill / Full", radiusStyle: "rounded-full" },
  ]

  return (
    <Card variant="default">
      <CardContent className="p-6 space-y-8">
        {/* 1. Theme Mode Switcher */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Moon className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">Appearance Mode</h3>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {modes.map((m) => {
              const isSelected = mode === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "flex flex-col items-center justify-center gap-2 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer text-sm font-medium",
                    isSelected
                      ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary"
                      : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        <Separator />

        {/* 2. Custom Accent Color Picker */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" />
              <h3 className="font-semibold text-sm text-foreground">Accent Brand Color</h3>
            </div>
            <Badge variant="secondary" className="font-mono text-[11px] uppercase">
              {activePrimaryColor}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground mb-3">
            Select a curated preset or use the interactive HSV Color Wheel below to fine-tune your custom accent color.
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 mb-5">
            {(Object.keys(ACCENT_PRESETS) as ColorPreset[]).map((presetKey) => {
              const preset = ACCENT_PRESETS[presetKey]
              const isSelected = colorPreset === presetKey
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => setColorPreset(presetKey)}
                  title={preset.label}
                  className={cn(
                    "relative flex items-center justify-center h-10 w-full rounded-xl transition-all duration-200 cursor-pointer shadow-xs",
                    isSelected ? "ring-2 ring-offset-2 ring-primary scale-105" : "hover:scale-105"
                  )}
                  style={{ backgroundColor: preset.primary }}
                >
                  {isSelected && <Check className="h-4 w-4 text-white drop-shadow-md" />}
                </button>
              )
            })}
          </div>

          {/* Interactive HSV Color Wheel Picker */}
          <div className="pt-2">
            <HsvColorPicker
              color={customColor}
              onChange={(hex) => {
                setCustomColor(hex)
                setColorPreset("custom")
              }}
              className="w-full"
            />
          </div>
        </div>

        <Separator />

        {/* 3. Button Roundness / Shape */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sliders className="h-4 w-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">Button & Control Corner Radius</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {radii.map((r) => {
              const isSelected = buttonRadius === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setButtonRadius(r.id)
                    toast(`Button shape set to ${r.label}`, "default")
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-200 cursor-pointer text-xs font-medium gap-1.5",
                    isSelected
                      ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary"
                      : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "h-4 w-12 bg-primary/70 block transition-all",
                      r.radiusStyle
                    )}
                  />
                  <span>{r.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Live UI Preview Box */}
        <div className="mt-6 p-5 rounded-2xl border border-border/80 bg-accent/40 space-y-3">
          <p className="text-xs font-semibold text-foreground tracking-tight">Live UI Preview</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="default">Primary Action</Button>
            <Button variant="outline">Outline Action</Button>
            <Button variant="secondary">Secondary</Button>
            <Badge variant="default" className="bg-primary text-primary-foreground">
              Badge Tag
            </Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const NOTIF_PREFS_KEY = "kai_notification_prefs"

export default function SettingsPage() {
  const { user } = useUser()
  const { toast } = useToast()

  const [notifications, setNotifications] = React.useState<NotificationPref[]>(defaultNotifications)

  // Load saved notification preferences on mount
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTIF_PREFS_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          const merged = defaultNotifications.map((def) => {
            const found = parsed.find((p: NotificationPref) => p.id === def.id)
            return found ? { ...def, enabled: !!found.enabled } : def
          })
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setNotifications(merged)
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const toggleNotification = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n))
    )
  }

  const handleSaveAll = () => {
    try {
      localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(notifications))
    } catch {}
    toast("Settings and preferences saved successfully!", "success")
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Account & Preferences</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your Clerk account details, password, appearance themes, and notifications.
          </p>
        </div>
        <Button onClick={handleSaveAll}>
          <Save className="h-4 w-4" />
          Save Preferences
        </Button>
      </div>

      <motion.div
        className="mt-8 space-y-8"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {/* Profile Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <User className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">User Profile & Avatar</h2>
          </div>
          {user ? (
            <ProfileFieldsSection key={user.id} user={user} />
          ) : (
            <Card variant="default">
              <CardContent className="p-6 text-sm text-muted-foreground">
                Loading profile details...
              </CardContent>
            </Card>
          )}
        </section>

        <Separator />

        {/* Security & Password Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Shield className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Security & Password</h2>
          </div>
          {user ? (
            <SecuritySection user={user} />
          ) : (
            <Card variant="default">
              <CardContent className="p-6 text-sm text-muted-foreground">
                Loading security options...
              </CardContent>
            </Card>
          )}
        </section>

        <Separator />

        {/* Appearance & Custom Theme Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Palette className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Theme & Custom Colors</h2>
          </div>
          <ThemeCustomizerSection />
        </section>

        <Separator />

        {/* Notifications Section */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Bell className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Notification Preferences</h2>
          </div>
          <Card variant="default">
            <CardContent className="divide-y divide-border p-0">
              {notifications.map((pref) => (
                <div key={pref.id} className="flex items-center justify-between px-6 py-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{pref.label}</p>
                    <p className="text-xs text-muted-foreground">{pref.description}</p>
                  </div>
                  <ToggleSwitch
                    checked={pref.enabled}
                    onCheckedChange={() => toggleNotification(pref.id)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        </section>

        <Separator />

        {/* Keyboard Shortcuts */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Keyboard className="h-4 w-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">Keyboard Shortcuts</h2>
          </div>
          <Card variant="default">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {shortcuts.map((shortcut) => (
                  <div key={shortcut.action} className="flex items-center justify-between p-2 rounded-lg bg-accent/30 border border-border/50">
                    <span className="text-xs font-medium text-foreground">{shortcut.action}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((key, i) => (
                        <React.Fragment key={i}>
                          {i > 0 && <span className="text-muted-foreground text-xs">+</span>}
                          <kbd className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md border border-border bg-card px-1.5 font-mono text-[11px] font-semibold text-foreground shadow-2xs">
                            {key}
                          </kbd>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </motion.div>
    </div>
  )
}
