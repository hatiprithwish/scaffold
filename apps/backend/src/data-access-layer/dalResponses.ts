import * as Schemas from "@app/schemas";
import AppLogger from "@/providers/logger";

// DEV_NOTE: Logs an unexpected failure and answers the method's own response, unsuccessful, with the message
export function failed<T extends Schemas.ApiResponse>(
  response: T,
  action: Schemas.LogAction,
  message: string,
  error: unknown,
  metadata: object,
): T {
  AppLogger.error({ category: Schemas.LogCategory.DAL, action, message, error, metadata });
  response.message = message;
  return response;
}

// DEV_NOTE: Answers a row that isn't there, or isn't the user's, as not found. A warning: a 404 is not an app failure.
export function notFound<T extends Schemas.ApiResponse>(
  response: T,
  action: Schemas.LogAction,
  message: string,
  metadata: object,
): T {
  AppLogger.warn({ category: Schemas.LogCategory.DAL, action, message, metadata });
  response.message = message;
  response.code = Schemas.ApiErrorCodeEnum.NotFound;
  return response;
}
