import { z } from "zod";

// DEV_NOTE: Why a call failed, when the caller must tell it apart. Absent on success and on an unexpected error (500).
// Utility.statusFor turns it into a status: a new code gets its case there.
export enum ApiErrorCodeEnum {
  NotFound = "NOT_FOUND",
}

export interface ApiResponse {
  isSuccess: boolean;
  message?: string;
  code?: ApiErrorCodeEnum;
}

// The path param of every route that addresses one row
export const ZPublicIdParam = z.object({ publicId: z.string().min(1).max(64) });
