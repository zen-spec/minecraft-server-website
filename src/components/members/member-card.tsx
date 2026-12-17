import Link from "next/link";
import type { MemberProfile } from "@/types";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";

export function MemberCard({ member }: { member: MemberProfile }) {
  return (
    <article className="rounded-xl border border-[#242a3f] bg-[#11131c] p-5 transition-colors hover:border-[#3c4669]">
      <div className="flex items-start gap-3.5">
        <UserAvatar
          username={member.username}
          displayName={member.displayName}
          color={member.avatarColor}
          size="lg"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[#f1f3f9]">
              <Link
                href={`/members/${member.username}`}
                className="hover:text-[#a594ff]"
              >
                {member.displayName}
              </Link>
            </h3>
            <Badge tone="violet">{member.role}</Badge>
          </div>
          <p className="mt-0.5 font-mono text-xs text-[#8e98b5]">
            IGN: {member.minecraftIgn} ({member.edition})
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm text-[#adb6cf] line-clamp-2">{member.bio}</p>

      <div className="mt-4 flex items-center justify-between border-t border-[#242a3f] pt-3 text-xs text-[#8e98b5] tabular-nums">
        <span>{member.stats.schematics} schematics</span>
        <span>{member.stats.discussions} discussions</span>
        <span className="font-semibold text-[#f1f3f9]">
          {member.reputation} rep
        </span>
      </div>
    </article>
  );
}
