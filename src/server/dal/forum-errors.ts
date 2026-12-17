import "server-only";
import { logServerError } from "@/lib/logging/server-logger";

export type ForumErrorCode =
  | "SCHEMA_MISSING"
  | "DUPLICATE"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "LOCKED"
  | "DEPTH_EXCEEDED"
  | "VALIDATION"
  | "UNKNOWN";

export class ForumRepositoryError extends Error {
  public readonly code: ForumErrorCode;
  public readonly correlationId?: string;

  constructor(
    message: string,
    code: ForumErrorCode,
    correlationId?: string
  ) {
    super(message);
    this.name = "ForumRepositoryError";
    this.code = code;
    this.correlationId = correlationId;
  }
}

export function translateForumDbError(
  err: {
    code?: string;
    message?: string;
    details?: string | null;
    hint?: string | null;
  },
  operation: string,
  httpStatus?: number | null
): never {
  const code = err.code ?? "";
  const msg = (err.message ?? "").toLowerCase();

  let mappedCode: ForumErrorCode = "UNKNOWN";
  let publicMessage =
    "Unable to complete the forum request right now. Please try again.";

  if (code === "42P01" || code === "PGRST205" || code === "PGRST202") {
    mappedCode = "SCHEMA_MISSING";
    publicMessage =
      "Forum database tables or functions are not migrated yet. Apply migration 003 first.";
  } else if (code === "23505" || msg.includes("duplicate key")) {
    mappedCode = "DUPLICATE";
    publicMessage = "A conflicting record already exists.";
  } else if (
    code === "42501" ||
    msg.includes("row-level security") ||
    msg.includes("forbidden")
  ) {
    mappedCode = "FORBIDDEN";
    publicMessage = "You do not have permission to perform this action.";
  } else if (msg.includes("locked")) {
    mappedCode = "LOCKED";
    publicMessage = "This discussion is locked and cannot be modified.";
  } else if (msg.includes("depth")) {
    mappedCode = "DEPTH_EXCEEDED";
    publicMessage = "Maximum reply nesting depth has been reached.";
  } else if (
    code === "23514" ||
    code === "23503" ||
    code === "P0001"
  ) {
    mappedCode = "VALIDATION";
    publicMessage = "The submitted forum data did not meet validation rules.";
  }

  const correlationId = logServerError({
    scope: "dal.forum",
    operation,
    code: mappedCode,
    pgCode: code || undefined,
    httpStatus: httpStatus ?? null,
    message: err.message,
    details: err.details,
    hint: err.hint,
  });

  throw new ForumRepositoryError(publicMessage, mappedCode, correlationId);
}
