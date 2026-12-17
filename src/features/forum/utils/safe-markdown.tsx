import React from "react";

function isSafeLinkUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function extractPlainTextExcerpt(markdown: string, maxLen = 180): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^[#>\-*+\d.]+\s+/gm, "")
    .replace(/[*_~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (plain.length <= maxLen) {
    return plain;
  }
  return `${plain.slice(0, maxLen - 3).trimEnd()}...`;
}

function renderInlineTokens(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenPattern =
    /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenPattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key}
          className="rounded border border-[#2d3550] bg-[#141722] px-1.5 py-0.5 font-mono text-[0.85em] text-[#c5baff]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong key={key} className="font-semibold text-[#f1f3f9]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em key={key} className="italic text-[#d9e0f2]">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeLinkUrl(linkMatch[2])) {
        const href = linkMatch[2].trim();
        const isExternal = href.startsWith("http");
        parts.push(
          <a
            key={key}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer nofollow" : undefined}
            className="text-[#5eb2ff] underline underline-offset-2 hover:text-[#a594ff]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        parts.push(token);
      }
    } else {
      parts.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

/**
 * Renders user-authored Markdown as pure React JSX nodes.
 * Disallows raw HTML execution and never uses dangerouslySetInnerHTML.
 */
export function SafeMarkdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre
          key={`code-${blocks.length}`}
          className="overflow-x-auto rounded-lg border border-[#242a3d] bg-[#0a0c12] p-4 font-mono text-xs leading-relaxed text-[#d9e0f2]"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    if (!line.trim()) {
      i++;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const key = `h-${blocks.length}`;
      if (level === 1) {
        blocks.push(
          <h2 key={key} className="font-display text-xl font-bold text-[#f1f3f9] pt-2">
            {renderInlineTokens(text, key)}
          </h2>
        );
      } else if (level === 2) {
        blocks.push(
          <h3 key={key} className="font-display text-lg font-bold text-[#f1f3f9] pt-2">
            {renderInlineTokens(text, key)}
          </h3>
        );
      } else {
        blocks.push(
          <h4 key={key} className="text-base font-semibold text-[#f1f3f9] pt-1">
            {renderInlineTokens(text, key)}
          </h4>
        );
      }
      i++;
      continue;
    }

    if (line.trim().startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      const key = `quote-${blocks.length}`;
      blocks.push(
        <blockquote
          key={key}
          className="border-l-2 border-[#6552e8] bg-[#141722] px-4 py-2.5 text-sm italic text-[#c3cbe0]"
        >
          {renderInlineTokens(quoteLines.join(" "), key)}
        </blockquote>
      );
      continue;
    }

    if (/^[-*+]\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      const key = `ul-${blocks.length}`;
      blocks.push(
        <ul key={key} className="list-disc space-y-1.5 pl-6 text-sm sm:text-base text-[#d9e0f2]">
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`}>{renderInlineTokens(item, `${key}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line.trim())) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      const key = `ol-${blocks.length}`;
      blocks.push(
        <ol key={key} className="list-decimal space-y-1.5 pl-6 text-sm sm:text-base text-[#d9e0f2]">
          {items.map((item, idx) => (
            <li key={`${key}-${idx}`}>{renderInlineTokens(item, `${key}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("> ") &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    const key = `p-${blocks.length}`;
    blocks.push(
      <p key={key} className="text-sm sm:text-base leading-7 text-[#d9e0f2]">
        {renderInlineTokens(paraLines.join(" "), key)}
      </p>
    );
  }

  return <div className="space-y-4 break-words">{blocks}</div>;
}
