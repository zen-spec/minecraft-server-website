import "server-only";
import { logServerError } from "@/lib/logging/server-logger";

export type SchematicErrorCode =
  | "SCHEMA_MISSING"
  | "DUPLICATE"
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "INVALID_FILE"
  | "VALIDATION"
  | "RATE_LIMITED"
  | "UNKNOWN";

export class SchematicRepositoryError extends Error {
  public readonly code: SchematicErrorCode;
  public readonly correlationId?: string;

  constructor(
    message: string,
    code: SchematicErrorCode,
    correlationId?: string
  ) {
    super(message);
    this.name = "SchematicRepositoryError";
    this.code = code;
    this.correlationId = correlationId;
  }
}

export function translateSchematicDbError(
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

  let mappedCode: SchematicErrorCode = "UNKNOWN";
  let publicMessage =
    "Unable to complete the schematic request right now. Please try again.";

  if (code === "42P01" || code === "PGRST205" || code === "PGRST202") {
    mappedCode = "SCHEMA_MISSING";
    publicMessage =
      "Schematic database tables or functions are not migrated yet. Apply migration 004 first.";
  } else if (code === "23505" || msg.includes("duplicate key")) {
    mappedCode = "DUPLICATE";
    publicMessage = "A conflicting schematic record or report already exists.";
  } else if (
    code === "42501" ||
    msg.includes("row-level security") ||
    msg.includes("forbidden")
  ) {
    mappedCode = "FORBIDDEN";
    publicMessage = "You do not have permission to perform this action.";
  } else if (code === "23514" || code === "22P02" || code === "23503") {
    mappedCode = "VALIDATION";
    publicMessage = "Submitted schematic metadata did not pass validation checks.";
  } else if (msg.includes("size") || msg.includes("extension") || msg.includes("format")) {
    mappedCode = "INVALID_FILE";
    publicMessage = "The uploaded schematic or preview file did not meet validation rules.";
  }

  const correlationId = logServerError({
    scope: "dal.schematics",
    operation,
    code: mappedCode,
    pgCode: code || undefined,
    httpStatus: httpStatus ?? null,
    message: err.message ?? "Unknown schematic database error",
    details: err.details ?? null,
    hint: err.hint ?? null,
  });

  throw new SchematicRepositoryError(publicMessage, mappedCode, correlationId);
}
