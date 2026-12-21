# Mediateka: product requirements

## Product

Mediateka is a REST API to keep a personal list of books, movies, series and games: what to start, what is in progress and what is completed. There is no frontend; clients are `curl` or any HTTP client.

It is a learning project. It has no real users, and all data is fictional.

## Main features

- Account: register, log in, log out, see the current user.
- Media list: add, view, edit and delete items.
- Browse: newest items first, in pages, with an optional status filter, an optional type filter and an optional sort by rating.
- Completion: rate a completed item and see when it was completed.

## Business rules

Rules marked **(confirmed)** were confirmed by the product owner. The others describe what the code does now.

### Accounts and access

- An email belongs to one account. Letter case does not matter. Code: `src/auth/auth.schema.ts:3`, `prisma/schema.prisma:26`, `src/auth/auth.service.ts:47-53`.
- A password has at least 8 characters. Code: `src/auth/auth.schema.ts:7`.
- Registration also logs the user in. Code: `src/auth/auth.service.ts:45`, `src/auth/auth.controller.ts:16`.
- A session lasts 7 days from login; activity does not extend it. Logout ends only the current session. Code: `src/auth/auth.service.ts:9`, `src/auth/auth.service.ts:32`, `src/auth/auth.service.ts:73-75`.
- An expired session is deleted when the client uses it, and the request gets 401. Code: `src/auth/auth.service.ts:91-94`, `src/middleware/authenticate.ts:42-44`.
- The media list, every media item and the current user need a session. Code: `src/media/media.router.ts:14`, `src/auth/auth.router.ts:12`.
- Logout needs no session. It always succeeds. Code: `src/auth/auth.controller.ts:29-35`.
- A failed login does not say whether the email or the password is wrong. Code: `src/auth/auth.service.ts:62-68`.
- A user sees and changes only their own items. An item of another user looks like it does not exist. Code: `src/media/media.service.ts:70-74`, `src/media/media.service.ts:95-101`, `src/media/media.service.ts:132`, `src/media/media.service.ts:148-153`.

### Media items

- An item has a title (1 to 100 characters) and a type: book, movie, series or game. Code: `src/media/media.schema.ts:7`, `prisma/schema.prisma:11-16`.
- Spaces at the start and end of a title are removed. The length counts without them. Code: `src/media/media.schema.ts:7`.
- The status is planned, in progress or completed. A new item is planned by default. Any status can change to any other. Code: `prisma/schema.prisma:18-22`, `prisma/schema.prisma:46`, `src/media/media.schema.ts:14`, `src/media/completion-rule.ts:20`.
- A rating is a whole number from 1 to 5. Only a completed item can have one. Code: `src/media/media.schema.ts:9`, `src/media/completion-rule.ts:22-31`.
- A completed item may have no rating. An edit without a rating keeps the current one. Code: `src/media/completion-rule.ts:38`, `src/media/completion-rule.ts:43`.
- The server sets the completion date when an item becomes completed. The client cannot set or change it. **(confirmed)** Code: `src/media/completion-rule.ts:43`, `src/media/media.schema.ts:11-16`, `src/media/media.schema.ts:18-24`.
- When an item leaves completed, its rating and completion date are deleted permanently. This rule is under review: see Open questions. Code: `src/media/completion-rule.ts:32`.
- An edit that keeps an item completed keeps its completion date. Code: `src/media/completion-rule.ts:35-41`.
- An edit must change at least one field. Code: `src/media/media.schema.ts:25-29`.
- A request with an unknown field is rejected. Code: `src/media/media.schema.ts:11`, `src/media/media.schema.ts:19`, `src/auth/auth.schema.ts:5`, `src/auth/auth.schema.ts:10`.
- A deleted item is deleted permanently. Code: `src/media/media.service.ts:147-153`.
- Days and months are counted in UTC. **(confirmed)** No feature uses this yet.

### List

- A page has 20 items by default and 100 at most. Code: `src/media/media.schema.ts:63-64`.
- The list gives the total number of items and pages. Code: `src/media/media.service.ts:85-91`.
- The client may pick one or several types to see only items of those types. **(confirmed)** Code: `src/media/media.schema.ts:38-57`, `src/media/media.service.ts:73`.
- An unknown type in the filter is rejected. The error names the valid types. Code: `src/media/media.schema.ts:46-55`.
- The type filter works together with the status filter. **(confirmed)** Code: `src/media/media.service.ts:70-74`.
- Without the type filter, the list holds items of all types. **(confirmed)** Code: `src/media/media.service.ts:73`.
- The client may ask to sort the list by rating. Without it, the newest items come first. **(confirmed)** Code: `src/media/media.schema.ts:65`, `src/media/media.service.ts:39-56`.
- The rating sort puts the highest rating first by default. The client may pick the lowest first instead. **(confirmed)** Code: `src/media/media.schema.ts:66`, `src/media/media.service.ts:51`.
- The sort direction works only together with the rating sort. Code: `src/media/media.schema.ts:68-75`.
- Items without a rating always come last in the rating sort. **(confirmed)** Code: `src/media/media.service.ts:51`.
- Items with the same rating come newest first. **(confirmed)** Code: `src/media/media.service.ts:52`.

## Open questions

| Question                                                                                                                                                                                                                                                  | What the code does now                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Can a user have two items with the same title and type?                                                                                                                                                                                                   | Allows it.                                                    |
| Can a user remove the rating of a completed item, or is a rating required?                                                                                                                                                                                | The rating is optional. It can be changed but not removed.    |
| Can a deleted item be restored?                                                                                                                                                                                                                           | Deletes it permanently.                                       |
| Are more statuses needed, for example "dropped"?                                                                                                                                                                                                          | Has three statuses.                                           |
| Are limits needed, for example on login attempts or items per user?                                                                                                                                                                                       | Has none.                                                     |
| When an item leaves completed, should it keep its last rating and completion date, so that the user sees the last result before a re-read? Proposal: keep them; a new completion replaces them. This conflicts with "Only a completed item can have one". | Deletes them permanently.                                     |
| Should router tests cover these cases: logout without a cookie, an expired session, a rating on an item that is not completed, unknown fields in the body?                                                                                                | Handles them, but no router test checks them.                 |
| Can a user change their password?                                                                                                                                                                                                                         | Has no endpoint for it.                                       |
| Can a user delete their account?                                                                                                                                                                                                                          | Has no endpoint for it.                                       |
| Can a user log out of all sessions at once?                                                                                                                                                                                                               | Has no endpoint for it. Logout ends only the current session. |
