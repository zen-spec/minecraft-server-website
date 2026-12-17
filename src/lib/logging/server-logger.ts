import "server-only";
import { randomUUID } from "node:crypto";

export interface ServerLogContext {
  scope: string;
  operation: string;
  code?: string;
  pgCode?: string;
  httpStatus?: number | null;
  details?: string | null;
  hint?: string | null;
  message?: string;
}

const SENSITIVE_PATTERN =
  /(sb_secret_[a-zA-Z0-9._-]+|eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}|Bearer\s+[^\s]+|password\s*[:=]\s*[^\s]+)/gi;

function redactSensitiveText(value: string | null | undefined): string | null {
  if (!value) return null;
  return value.replace(SENSITIVE_PATTERN, "[REDACTED]");
}

export function createCorrelationId(): string {
  return randomUUID().slice(0, 8);
}

/**
 * Emits structured server-only diagnostic logs with a correlation ID.
 * Never logs passwords, tokens, secret keys, or returns DB internals to clients.
 */
export function logServerError(context: ServerLogContext): string {
  const correlationId = createCorrelationId();
  const payload = {
    timestamp: new Date().toISOString(),
    level: "error",
    correlationId,
    scope: context.scope,
    operation: context.operation,
    code: context.code ?? "UNKNOWN",
    pgCode: context.pgCode ?? null,
    httpStatus: context.httpStatus ?? null,
    message: redactSensitiveText(context.message),
    details: redactSensitiveText(context.details),
    hint: redactSensitiveText(context.hint),
  };

  console.error(JSON.stringify(payload));
  return correlationId;
}
