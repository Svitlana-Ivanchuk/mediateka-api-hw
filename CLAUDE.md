# mediateka-api

REST API for a personal media list. Node runs the `.ts` files directly; there is no build step.

## Docs

- `PRD.md`: product behaviour, business rules and open questions. Read it before you add or change an endpoint, a validation rule, or anything that touches status, rating, completion date, deletion or access. If the task depends on an open question there, or the task or the code contradicts a rule there, stop and ask the user. Each business rule there ends with `Code:` references to files and lines. When you change a file that a `Code:` reference names, update the line numbers in `PRD.md` in the same change.
- `ROADMAP.md`: planned tasks in priority order. Read it when you pick the next task or plan new work.
- `specs/`: one spec per feature. Read the feature's spec before you plan or build that feature.
- `docs/openapi.yaml`: the OpenAPI description, served at `/docs`. When an endpoint changes, update `docs/openapi.yaml` together with the code. `npm test` checks only the routes, not the fields.

## Checks

Run all of these after every change:

- `npm test`
- `npm run lint`
- `npm run typecheck`
- `npm run format:check`

If your change breaks a check, fix the code. If a check failed before your change, report it and leave it.

## Reuse these

Before you write a helper, schema or middleware, look for an existing one here and in `src/`, and extend it.

| Need                                     | Use                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Validate body, query or params           | `validate` in `src/middleware/validate.ts`                                                       |
| Require a session                        | `authenticate` in `src/middleware/authenticate.ts`                                               |
| Get the current user in a controller     | `getAuthUser(res)` in `src/middleware/authenticate.ts`                                           |
| Read, set or clear the session cookie    | `readSessionToken`, `setSessionCookie`, `clearSessionCookie` in `src/middleware/authenticate.ts` |
| Hash a session token                     | `hashToken` in `src/helpers/hash-token.ts`                                                       |
| Compute status, rating and `completedAt` | `applyCompletionRule` in `src/media/completion-rule.ts`                                          |
| Media fields in a response               | `mediaSelect` in `src/media/media.service.ts`                                                    |
| Media type, status or rating in a schema | `mediaTypeSchema`, `mediaStatusSchema`, `ratingSchema` in `src/media/media.schema.ts`            |
| Media id in the path                     | `mediaIdParamsSchema` in `src/media/media.schema.ts`                                             |
| Media create, update or list input       | `createMediaSchema`, `updateMediaSchema`, `listMediaQuerySchema` in `src/media/media.schema.ts`  |
| Register or login input                  | `registerSchema`, `loginSchema` in `src/auth/auth.schema.ts`                                     |
| Database, config, logs                   | `prisma` in `src/db/prisma.ts`, `env` in `src/config/env.ts`, `logger` in `src/logger.ts`        |

Throw errors from services with `createError` from `http-errors`, or a `ZodError` with a `path` for a field error. `errorHandler` in `src/middleware/error-handler.ts` formats both.

## Gotchas

- `validate` writes the parsed body to `req.body`, but parsed query and params to `res.locals.query` and `res.locals.params`. `req.query` and `req.params` keep the raw strings.
- `applyCompletionRule` is the only place that enforces the rating and completion date rule. The database does not enforce it, and `prisma/seed.ts` writes rows without it.
- Put `userId` in the `where` of every media query. An item of another user must give the same 404 as a missing item.
- A new `MediaItem` column stays out of responses until you add it to `mediaSelect`.
- `listMediaQuerySchema` ignores unknown query parameters, but body schemas reject unknown keys. A new filter does nothing until it is in the schema, the controller and the service.
- The `planned` default is in three places: `prisma/schema.prisma`, `createMediaSchema` and `applyCompletionRule`.
- `generated/` is gitignored Prisma output, and the app does not start without it. `npm run setup` creates it. After a change to `prisma/schema.prisma`, run `npx prisma generate`; the Zod enums come from it.
- `npm run db:reset` deletes all data in `dev.db`. Ask the user before you run it.
- `npm test` deletes `test.db`, creates it again and applies the migrations. It does not touch `dev.db`.

## Git

- When the user asks for a commit, commit directly to `main`, without a new branch.
