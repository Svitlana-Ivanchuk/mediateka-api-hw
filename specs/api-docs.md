# Spec: API documentation

Roadmap task: "API documentation" in `ROADMAP.md`. Product rules: `PRD.md`.

## Goal

A client developer can learn the whole API, and try every endpoint, from one page in the browser, without reading the code. The description of the API stays in step with the code.

## Done when

### The page and the file

- `GET /docs` shows a Swagger UI page.
- `GET /docs/openapi.yaml` returns the OpenAPI description of the API. It is the same description that the page shows. A client can import it into an HTTP client or a code generator.
- Both work in every environment, production included.
- Both work without a session.
- The page works without internet access. The API serves everything the page needs, and the page sends no requests to other servers.
- The OpenAPI description lives in `docs/openapi.yaml`.

### What the description covers

- Every endpoint that the API serves under `/auth` and `/media` is in the description.
- `/docs` and `/docs/openapi.yaml` themselves are not in the description.
- For each endpoint the description gives:
  - the request fields (path, query and body), with their types, limits, defaults and whether they are required;
  - the response fields;
  - every status code the endpoint can return;
  - the error body, `{ message, errors }`, where `errors` lists the messages per field;
  - one example request body, when the endpoint takes a body;
  - one example success response. For the list of media items, a page with one or two items.
- Each kind of error has one example, shared by every endpoint that returns it: 400 with a field error, 401, 404 and 409.
- Every example shows the real messages that the API returns now.
- The description explains the session: login and registration set the `session` cookie, protected endpoints need it, and without a valid session they return 401. It also states that in production the session cookie is sent only over HTTPS.
- The description states what the API does now, per `PRD.md` and the code. It does not mention the open questions of `PRD.md` and does not mark rules as "may change".
- All text in the description is in English.

### Trying requests from the page

- A reader logs in by running `POST /auth/login` on the page. The browser keeps the `session` cookie and sends it with the next requests from the page. The reader never copies or types a token.
- `POST /auth/logout` on the page ends the session the same way.
- Outside production, the login example holds the demo user: `demo@example.com` / `password123`.
- In production, the login example holds neutral values, such as `user@example.com` / `your-password`. The page and `GET /docs/openapi.yaml` both show the neutral values there.

### Keeping the description in step with the code

- `npm test` fails when the routes of the API and the routes in `docs/openapi.yaml` differ. A route is a method and a path, such as `PATCH /media/{id}`. A route in only one of the two is a failure. The check covers routes only, not fields.
- The Docs section of `CLAUDE.md` has a line: when an endpoint changes, update `docs/openapi.yaml` together with the code.
- All checks in `CLAUDE.md` pass.

## Edge cases

- A reader runs a protected endpoint on the page before login: the API returns 401, and the description lists 401 for that endpoint.
- The session expires (7 days after login) while the page is open: the next protected request returns 401; the reader logs in again.
- The demo user is absent, for example the seed was not loaded: login with the demo example returns 401. Any registered user can log in instead.
- In production over plain HTTP: login from the page returns 200, but the browser does not keep the `session` cookie, so the next protected requests return 401. The page shows no extra warning; the description of the session covers it.
- In production the neutral example credentials do not belong to a user: login with them returns 401. This is expected.
- A route is added to the API but not to `docs/openapi.yaml`, or the other way round: `npm test` fails.
- A field changes in the code but not in `docs/openapi.yaml`: no check catches it. The `CLAUDE.md` rule and review cover it.
- `docs/openapi.yaml` is missing or invalid: the API still starts and serves every other endpoint as usual. `GET /docs` and `GET /docs/openapi.yaml` return 500 with `{ "message": "Internal server error" }`, like any other internal error. `npm test` fails.

## Out of scope

- Any change to how the API behaves. A bug found in the API on the way is reported separately, not fixed here.
- Checking request or response bodies against the OpenAPI schemas.
- API versions.
- Translations of the description.
- Endpoints from later roadmap tasks (sort by rating, filter by type). Their tasks add them to the description.
- Changes to `README.md`.

## Open questions

None open. If a new question comes up while you build the feature, ask the user and record the answer here.

Answered:

- Which 401 examples? One shared example, `Unauthorized`, for the protected endpoints, and one example for `POST /auth/login`, `Invalid email or password`, so that every example shows the real message.
- Which status codes does an endpoint list? Only the codes that its own logic returns: 400 only where the endpoint validates input. The endpoints do not list 500. The general description says that malformed JSON returns 400 on any request and that an internal error returns 500.
