# @hono/zod-openapi Documentation Links

- [README (routes, hooks, middleware, OpenAPI 3.1)](https://github.com/honojs/middleware/tree/main/packages/zod-openapi)
- [Zod to OpenAPI: schemas, `.meta`, supported types](https://github.com/asteasolutions/zod-to-openapi)

## Good to know

- Paths are written `/{publicId}` in `createRoute`, but `app.route()` mounts with `:param`.
- A route's `middleware` runs before its request is validated.
- The handler's answer is type-checked: `c.json(data, status)` needs a declared status whose schema fits `data`.
- `body.required: true` makes a missing body a 400. A wrong `Content-Type` is a 415.
- Header names in `request.headers` must be lowercase.
- Plain `zod` works. `.meta({ id: "Name" })` names a schema in the spec, `.meta({ description })` describes it.
- Dates in a response are `z.iso.datetime()` strings, never `z.date()`: JSON has no dates.
