"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { notificationsMock } from "@/data/notifications";
import type { NotificationItem } from "@/types";

export function NotificationMenu() {
  const [items, setItems] = useState<NotificationItem[]>(notificationsMock);
  const unreadCount = items.filter((item) => item.unread).length;

  function markAllRead() {
    setItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    toast.success("Notifications marked as read (prototype state)");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : "Notifications"
          }
          className="relative inline-flex h-11 w-11 items-center justify-center rounded-lg border border-transparent text-[#adb6cf] transition-colors hover:border-[#2d3550] hover:bg-[#171a26] hover:text-[#f1f3f9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a594ff]"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 ? (
            <span className="absolute right-2 top-2 flex h-2 w-2 rounded-full bg-[#a594ff]" />
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-2">
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0 text-xs font-semibold text-[#f1f3f9]">
            Notifications (Sample)
          </DropdownMenuLabel>
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#a594ff] hover:bg-[#171a26]"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark read
            </button>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs text-[#8e98b5]">
            No notifications right now.
          </div>
        ) : (
          <div className="space-y-1">
            {items.map((item) => (
              <DropdownMenuItem key={item.id} asChild className="p-0">
                <Link
                  href={item.href}
                  onClick={() =>
                    setItems((prev) =>
                      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
                    )
                  }
                  className="flex w-full flex-col items-start gap-1 rounded-lg px-3 py-2.5"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f1f3f9] line-clamp-1">
                      {item.title}
                    </span>
                    {item.unread ? (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-[#5eb2ff]"
                        aria-label="Unread"
                      />
                    ) : null}
                  </div>
                  <p className="text-xs text-[#adb6cf] line-clamp-2">
                    {item.description}
                  </p>
                  <span className="text-[11px] text-[#8e98b5]">{item.time}</span>
                </Link>
              </DropdownMenuItem>
            ))}
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href="/dashboard"
            className="w-full justify-center text-xs font-semibold text-[#a594ff]"
          >
            View all in Dashboard
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
