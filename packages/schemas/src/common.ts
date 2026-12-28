import { z } from "zod";

// DEV_NOTE: Why a call failed, when the caller must tell it apart. Absent on success and on an unexpected error (500).
// Utility.statusFor turns a Repo's code into a status: a new one gets its case there.
export enum ApiErrorCodeEnum {
  NotFound = "NOT_FOUND",
  // Answered by the router itself (providers/openApi.ts), always with 400
  ValidationFailed = "VALIDATION_FAILED",
}

// DEV_NOTE: The envelope every route answers with. Response shapes are Zod, not interfaces: the OpenAPI spec is
// generated from them, and .meta({ id }) names each one there.
export const ZApiResponse = z
  .object({
    isSuccess: z.boolean(),
    message: z.string().optional(),
    code: z.enum(ApiErrorCodeEnum).optional(),
  })
  .meta({ id: "ApiResponse" });
export type ApiResponse = z.infer<typeof ZApiResponse>;

// A 400: each field that broke a rule, never the value that was sent
export const ZValidationErrorResponse = ZApiResponse.extend({
  issues: z.array(z.object({ path: z.string(), message: z.string() })),
}).meta({ id: "ValidationErrorResponse" });
export type ValidationErrorResponse = z.infer<typeof ZValidationErrorResponse>;

// The path param of every route that addresses one row
export const ZPublicIdParam = z.object({ publicId: z.string().min(1).max(64) });
