import { OpenAPIHono } from "@hono/zod-openapi";
import type AppContext from "@/config/AppContext";
import AppLogger from "@/providers/logger";
import * as Schemas from "@app/schemas";

// DEV_NOTE: The routes are the API documentation. Every router comes from createRouter() and every route from
// createRoute(), so the schemas that validate a request are the ones the spec shows.
export default class OpenApiProvider {
  static readonly SECURITY_SCHEME = "ClerkAuth";
  static readonly SECURITY = [{ [OpenApiProvider.SECURITY_SCHEME]: [] }];

  // DEV_NOTE: No server URL: it differs per environment, and the generated file must not
  static readonly DOCUMENT_CONFIG = {
    openapi: "3.1.0",
    info: { title: "scaffold API", version: "1.0.0" },
  };

  // DEV_NOTE: A router that answers an invalid request with 400 and the fields that broke a rule
  static createRouter() {
    return new OpenAPIHono<AppContext>({
      defaultHook: (result, c) => {
        if (result.success) return;
        AppLogger.warn({
          category: Schemas.LogCategory.Route,
          action: Schemas.LogAction.ValidateRequest,
          message: "Request failed validation",
          metadata: { method: c.req.method, path: c.req.path, target: result.target },
        });
        const response: Schemas.ValidationErrorResponse = {
          isSuccess: false,
          message: "Invalid request",
          code: Schemas.ApiErrorCodeEnum.ValidationFailed,
          issues: result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        };
        return c.json(response, 400);
      },
    });
  }

  static json<T>(schema: T, description: string) {
    return { content: { "application/json": { schema } }, description };
  }

  static body<T>(schema: T) {
    return { content: { "application/json": { schema } }, required: true };
  }

  // DEV_NOTE: What every signed-in route can answer besides success. Utility.statusFor picks between them.
  static readonly ERROR_RESPONSES = {
    400: OpenApiProvider.json(
      Schemas.ZValidationErrorResponse,
      "`issues` names each invalid field.",
    ),
    401: OpenApiProvider.json(Schemas.ZApiResponse, "Not signed in."),
    404: OpenApiProvider.json(Schemas.ZApiResponse, "Missing, deleted, or another user's."),
    500: OpenApiProvider.json(Schemas.ZApiResponse, "Unexpected error."),
  };
}
