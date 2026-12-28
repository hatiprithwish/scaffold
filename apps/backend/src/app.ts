import { honoLogger } from "@logtape/hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import OpenApiProvider from "@/providers/openApi";
import withDb from "@/middlewares/DbMiddleware";
import AppLogger, { withRequestContext } from "@/providers/logger";
import AuthRoutes from "@/routes/AuthRoutes";
import UsersRoutes from "@/routes/UserRoutes";
import NotesRoutes from "@/routes/NotesRoutes";
import * as Schemas from "@app/schemas";
import Constants from "@/config/Constants";

// DEV_NOTE: The HTTP app: middleware, routers and the OpenAPI spec. index.ts wraps it in the Worker's handlers.
const app = OpenApiProvider.createRouter();

app.use((c, next) =>
  cors({
    origin: (origin) => {
      const allowed = c.env.ALLOWED_CORS_ORIGIN.split(",");
      return allowed.includes(origin) ? origin : null;
    },
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "x-request-id"],
    exposeHeaders: ["x-request-id"],
    maxAge: 7200,
    credentials: true,
  })(c, next),
);
app.use(requestId({ headerName: "x-request-id" }));

app.use(async (c, next) => {
  await withRequestContext(c.get("requestId"), next);
});

app.use(
  honoLogger({
    category: [Constants.APP_NAME, Schemas.LogCategory.Middleware],
    level: "info",
  }),
);

app.use(withDb);

// DEV_NOTE: Anything a route or middleware throws. Answers the usual envelope, which is what apiClient parses.
app.onError((error, c) => {
  AppLogger.error({
    category: Schemas.LogCategory.Route,
    action: Schemas.LogAction.HandleRequest,
    message: "Unhandled error",
    error,
    metadata: { method: c.req.method, path: c.req.path },
  });
  return c.json({ isSuccess: false, message: "Something went wrong" }, 500);
});

app.route("/auth", AuthRoutes);
app.route("/users", UsersRoutes);
app.route("/notes", NotesRoutes);

// DEV_NOTE: The spec of every route above, public. The same document is committed as apps/backend/openapi.json;
// tests/openapi.test.ts fails when they differ.
app.openAPIRegistry.registerComponent("securitySchemes", OpenApiProvider.SECURITY_SCHEME, {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
  description: "A Clerk session token",
});
app.doc31("/openapi.json", OpenApiProvider.DOCUMENT_CONFIG);

export default app;
