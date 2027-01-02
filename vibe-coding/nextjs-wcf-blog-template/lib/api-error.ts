import { NextResponse } from "next/server";
import type { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";

/**
 * Shared error envelope + mappers (Constitution V, contracts/api.md).
 * All API routes return `error: { code, message }` with an appropriate status.
 */

export const ERRORS = {
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  INTERNAL: "INTERNAL_ERROR",
  TAG_IN_USE: "TAG_IN_USE",
  CATEGORY_IN_USE: "CATEGORY_IN_USE",
} as const;

export type ErrorCode = (typeof ERRORS)[keyof typeof ERRORS];

export function apiError(code: ErrorCode, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** Map a Prisma known error to the correct status code. */
export function prismaErrorToResponse(error: PrismaClientKnownRequestError, fallback: string) {
  switch (error.code) {
    case "P2002":
      return apiError(ERRORS.CONFLICT, "Record with that value already exists.", 409);
    case "P2003":
      return apiError(ERRORS.CONFLICT, fallback, 409);
    case "P2025":
      return apiError(ERRORS.NOT_FOUND, "Record not found.", 404);
    default:
      return apiError(ERRORS.INTERNAL, "Unexpected database error.", 500);
  }
}

/** Generic catch-all for unexpected errors — no stack leak. */
export function unexpectedError(message = "An unexpected error occurred.") {
  return apiError(ERRORS.INTERNAL, message, 500);
}
