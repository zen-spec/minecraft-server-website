"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { primaryNavLinks } from "@/data/navigation";
import { siteConfig } from "@/data/site-config";
import { cn } from "@/lib/utils";
import { NotificationMenu } from "@/components/layout/notification-menu";
import { UserMenu } from "@/components/layout/user-menu";
import { SearchDialog } from "@/components/layout/search-dialog";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import type { AuthenticatedUser } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";

interface AppHeaderProps {
  initialUser: AuthenticatedUser | null;
  initialProfile: PrivateMemberProfile | null;
  isAuthLoading?: boolean;
}

export function AppHeader({
  initialUser,
  initialProfile,
  isAuthLoading = false,
}: AppHeaderProps) {
  const pathname = usePathname();
  const [searchOpen, setSearchOpen] = useState(false);

  const isAuthenticated = Boolean(initialUser);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#242a3d] bg-[#08090d]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 xl:gap-6 min-w-0">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-md py-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
            >
              <span
                aria-hidden="true"
                className="grid h-6 w-6 grid-cols-2 grid-rows-2 gap-0.5 rounded-[3px] border border-[#323a54] bg-[#141722] p-1"
              >
                <span className="bg-[#6d5ae6]" />
                <span className="bg-[#2c334a]" />
                <span className="bg-[#2c334a]" />
                <span className="bg-[#59a6e8]" />
              </span>
              <span className="flex items-baseline gap-1.5">
                <span className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f1f3f9]">
                  {siteConfig.shortWordmark}
                </span>
                <span className="hidden sm:inline text-xs font-semibold uppercase tracking-[0.16em] text-[#9ba6c2]">
                  Community
                </span>
              </span>
            </Link>

            <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-0.5 xl:gap-1">
              {primaryNavLinks.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-md px-2 xl:px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[#141722] text-[#f1f3f9] border border-[#323a54]"
                        : "text-[#9ba6c2] hover:bg-[#111420] hover:text-[#f1f3f9]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search community (Ctrl+K)"
              className="inline-flex h-11 w-11 sm:w-auto lg:w-11 xl:w-auto shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-[#2a3148] bg-[#111420] sm:px-3 lg:px-0 xl:px-3 text-sm text-[#adb6cf] transition-colors hover:border-[#4b567a] hover:bg-[#141722] hover:text-[#f1f3f9]"
            >
              <Search className="h-4 w-4 shrink-0 text-[#59a6e8]" aria-hidden="true" />
              <span className="hidden sm:inline lg:hidden xl:inline">Search</span>
              <kbd className="hidden xl:inline-block whitespace-nowrap rounded border border-[#2a3148] bg-[#0e1017] px-1.5 py-0.5 font-mono text-[11px] text-[#8e98b5]">
                Ctrl K
              </kbd>
            </button>

            {isAuthLoading ? (
              <div
                aria-hidden="true"
                className="hidden md:flex shrink-0 items-center gap-2 border-l border-[#242a3d] pl-2.5"
              >
                <span className="h-10 w-24 rounded-md bg-[#141722] animate-pulse" />
              </div>
            ) : isAuthenticated && initialUser ? (
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <NotificationMenu />
                <div className="hidden sm:block">
                  <UserMenu user={initialUser} profile={initialProfile} />
                </div>
              </div>
            ) : (
              <div className="hidden md:flex shrink-0 items-center gap-1.5 xl:gap-2 border-l border-[#242a3d] pl-2 xl:pl-2.5">
                <Link
                  href="/login"
                  className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md px-2.5 xl:px-3 py-2 text-sm font-medium text-[#adb6cf] transition-colors hover:bg-[#141722] hover:text-[#f1f3f9]"
                >
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-md bg-[#6552e8] px-3 xl:px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#7563f2]"
                >
                  Register
                </Link>
              </div>
            )}

            <MobileNavigation
              onOpenSearch={() => setSearchOpen(true)}
              user={initialUser}
              profile={initialProfile}
            />
          </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
