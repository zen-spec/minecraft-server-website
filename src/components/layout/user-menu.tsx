"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Settings,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/shared/user-avatar";
import { logoutAction } from "@/features/auth/actions/auth-actions";
import type { AuthenticatedUser } from "@/types/auth";
import type { PrivateMemberProfile } from "@/types/profile";

interface UserMenuProps {
  user: AuthenticatedUser;
  profile: PrivateMemberProfile | null;
}

export function UserMenu({ user, profile }: UserMenuProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const displayName = profile?.displayName || user.name || "Member";
  const username = profile?.username;

  async function handleLogout() {
    setSigningOut(true);
    const result = await logoutAction();
    setSigningOut(false);

    if (!result.ok) {
      toast.error(result.error || "Unable to sign out.");
      return;
    }

    toast.success("Signed out.");
    router.push("/");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open member account menu"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-[#2a3148] bg-[#111420] px-2.5 py-1.5 text-sm font-medium text-[#f1f3f9] transition-colors hover:border-[#4b567a] hover:bg-[#141722] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a799ff]"
        >
          <UserAvatar
            username={username || user.email}
            displayName={displayName}
            avatarUrl={profile?.avatarUrl ?? null}
            color="#6552e8"
            size="sm"
          />
          <span className="hidden xl:inline max-w-[120px] truncate text-sm font-medium text-[#f1f3f9]">
            {displayName}
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-[#adb6cf]" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="py-2">
          <div className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-semibold text-[#f1f3f9]">
              {displayName}
            </span>
            <span className="truncate font-mono text-xs font-normal text-[#8e98b5]">
              {username ? `@${username}` : user.email}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/dashboard">
            <LayoutDashboard className="h-4 w-4 text-[#a799ff]" aria-hidden="true" />
            Member Dashboard
          </Link>
        </DropdownMenuItem>
        {username ? (
          <DropdownMenuItem asChild>
            <Link href={`/members/${username}`}>
              <User className="h-4 w-4 text-[#59a6e8]" aria-hidden="true" />
              Public Profile
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/settings/profile">
            <Settings className="h-4 w-4 text-[#adb6cf]" aria-hidden="true" />
            Profile Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={signingOut} onClick={handleLogout}>
          {signingOut ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#adb6cf]" aria-hidden="true" />
          ) : (
            <LogOut className="h-4 w-4 text-[#adb6cf]" aria-hidden="true" />
          )}
          <span>{signingOut ? "Signing out..." : "Log out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
