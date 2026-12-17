import Link from "next/link";
import { footerNavigation } from "@/data/navigation";
import { siteConfig } from "@/data/site-config";
import { DiscordPlaceholderButton } from "@/components/layout/discord-placeholder-button";

export function AppFooter() {
  return (
    <footer className="border-t border-[#242a3d] bg-[#07080c] text-[#adb6cf]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-xl font-bold tracking-wider text-[#f1f3f9]">
                {siteConfig.shortWordmark}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9ba6c2]">
                Community
              </span>
            </div>
            <p className="max-w-md text-sm text-[#adb6cf]">
              {siteConfig.tagline} {siteConfig.description}
            </p>
            <div className="rounded-lg border border-[#242a3d] bg-[#0e1017] p-4 space-y-2 max-w-md">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#f1f3f9]">
                  {siteConfig.server.name}
                </span>
                <span className="font-mono text-[#59a6e8]">Java &amp; Bedrock</span>
              </div>
              <p className="font-mono text-xs text-[#9ba6c2]">
                {siteConfig.server.addressPlaceholder} (Bedrock Port{" "}
                {siteConfig.server.bedrockPortPlaceholder})
              </p>
              <p className="text-xs text-[#8e98b5]">
                Centralized placeholder configured in src/data/site-config.ts.
              </p>
            </div>
            <div>
              <DiscordPlaceholderButton />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#f1f3f9]">
                Community
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {footerNavigation.community.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="transition-colors hover:text-[#f1f3f9]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#f1f3f9]">
                Portal Tools
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {footerNavigation.resources.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="transition-colors hover:text-[#f1f3f9]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#f1f3f9]">
                Account &amp; Legal
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {footerNavigation.accountAndLegal.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="transition-colors hover:text-[#f1f3f9]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[#242a3d] pt-6 text-xs text-[#8e98b5] sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {siteConfig.legal.year} {siteConfig.legal.copyrightHolder}.{" "}
            {siteConfig.legal.affiliationNote}
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-[#f1f3f9]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#f1f3f9]">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
