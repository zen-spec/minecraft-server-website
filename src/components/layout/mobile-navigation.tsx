"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, LogOut, Menu, Search } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { primaryNavLinks } from "@/data/navigation";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/features/auth/actions/auth-actions";
import type { AuthenticatedUser } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";

interface MobileNavigationProps {
  onOpenSearch: () => void;
  user: AuthenticatedUser | null;
  profile: PrivateMemberProfile | null;
}

export function MobileNavigation({
  onOpenSearch,
  user,
  profile,
}: MobileNavigationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const displayName = profile?.displayName || user?.name || "Member";

  async function handleLogout() {
    setSigningOut(true);
    const result = await logoutAction();
    setSigningOut(false);

    if (!result.ok) {
      toast.error(result.error || "Unable to sign out.");
      return;
    }

    setOpen(false);
    toast.success("Signed out.");
    router.push("/");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Open navigation menu"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#323a54] bg-[#141722] px-3 py-2 text-sm font-semibold text-[#f1f3f9] transition-colors hover:border-[#4e5980] hover:bg-[#1a1f2e] lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>Menu</span>
        </button>
      </DialogTrigger>
      <DialogContent className="left-auto right-0 top-0 h-dvh w-[calc(100%-2rem)] max-w-sm translate-x-0 translate-y-0 rounded-none rounded-l-lg border-l border-[#2a3148] p-5">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">
            LUNEX COMMUNITY
          </DialogTitle>
          <DialogDescription>
            Browse boards, schematics, showcases, and server guides.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 space-y-5">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenSearch();
            }}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-md border border-[#323a54] bg-[#141722] px-3.5 py-2 text-sm text-[#adb6cf] hover:text-[#f1f3f9]"
          >
            <Search className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
            <span>Search portal...</span>
          </button>

          <nav aria-label="Mobile navigation" className="space-y-1">
            {primaryNavLinks.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-[#6552e8] text-white"
                      : "text-[#adb6cf] hover:bg-[#141722] hover:text-[#f1f3f9]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {user ? (
            <div className="border-t border-[#242a3d] pt-4 space-y-2">
              <p className="px-1 text-xs font-semibold uppercase tracking-wider text-[#8e98b5]">
                Signed in as {displayName}
              </p>
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3.5 py-2 text-sm font-medium text-[#f1f3f9] hover:bg-[#141722]"
              >
                Member Dashboard
              </Link>
              {profile?.username ? (
                <Link
                  href={`/members/${profile.username}`}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3.5 py-2 text-sm font-medium text-[#adb6cf] hover:bg-[#141722] hover:text-[#f1f3f9]"
                >
                  Public Profile (@{profile.username})
                </Link>
              ) : null}
              <Link
                href="/settings/profile"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3.5 py-2 text-sm font-medium text-[#adb6cf] hover:bg-[#141722] hover:text-[#f1f3f9]"
              >
                Profile Settings
              </Link>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="flex min-h-11 w-full items-center gap-2 rounded-md border border-[#323a54] bg-[#141722] px-3.5 py-2 text-sm font-medium text-[#adb6cf] hover:text-[#f1f3f9]"
              >
                {signingOut ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{signingOut ? "Signing out..." : "Log out"}</span>
              </button>
            </div>
          ) : (
            <div className="border-t border-[#242a3d] pt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center justify-center rounded-md border border-[#323a54] bg-[#141722] px-3 py-2 text-sm font-semibold text-[#f1f3f9] hover:bg-[#1a1f2e]"
              >
                Log in
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-[#6552e8] px-3 py-2 text-sm font-semibold text-white hover:bg-[#7563f2]"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
