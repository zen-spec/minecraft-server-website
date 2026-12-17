import { cn } from "@/lib/utils";

interface UserAvatarProps {
  username: string;
  displayName?: string;
  avatarUrl?: string | null;
  color?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const sizeClasses: Record<NonNullable<UserAvatarProps["size"]>, string> = {
  sm: "h-7 w-7 text-xs rounded-md",
  md: "h-9 w-9 text-sm rounded-lg",
  lg: "h-12 w-12 text-base rounded-lg",
  xl: "h-20 w-20 text-2xl rounded-xl",
};

export function UserAvatar({
  username,
  displayName,
  avatarUrl,
  color = "#6552e8",
  size = "md",
  className,
}: UserAvatarProps) {
  const source = (displayName || username || "L").trim();
  const initials = source.slice(0, 2).toUpperCase();

  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: avatarUrl ? undefined : color }}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center overflow-hidden border border-white/15 bg-[#141722] font-display font-bold tracking-wide text-white",
        sizeClasses[size],
        className
      )}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt=""
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </span>
  );
}
