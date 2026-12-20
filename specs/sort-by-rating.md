# Spec: Sort the list by rating

Roadmap task: "Sort the list by rating" in `ROADMAP.md`. Product rules: `PRD.md`.

## Goal

A user can see their media list ordered by rating, best or worst first, so that they find their favourite or least liked items without paging through the whole list. Clients that do not ask for this order keep the current order.

## Done when

### Asking for the order

- The list of media items (`GET /media`) takes two optional query parameters: `sort` and `order`.
- `sort=rating` asks for sorting by rating. `rating` is the only value of `sort`.
- `order` gives the direction of the rating sort: `order=desc` puts the highest rating first, `order=asc` puts the lowest rating first.
- With `sort=rating` and without `order`, the list goes from the highest rating to the lowest, as with `order=desc`.
- Without `sort` and without `order`, the list keeps the current order: newest items first.

### The order of the items

- Items without a rating come after all rated items, in both directions. They are items that are not completed, and completed items that have no rating.
- Items with the same rating come newest first, in both directions. The group of items without a rating comes newest first too.
- The same request on unchanged data returns the same order every time, so pages do not repeat or skip items.

### With the filter and pages

- The rating sort works together with the status filter and with pages. The status filter picks the items, the sort orders them, and then the list is split into pages as now.
- `totalItems` and `totalPages` count the same items with and without the sort.
- The response has the same shape and fields as now.

### Errors

- An unknown value of `sort` returns 400 with a field error for `sort`.
- An unknown value of `order` returns 400 with a field error for `order`.
- `order` without `sort` returns 400 with a field error for `order`, also when another query parameter is invalid: `?status=x&order=asc` returns field errors for both `status` and `order`.
- Values are case-sensitive: `sort=Rating` or `order=DESC` is an unknown value and returns 400.
- A repeated `sort` or `order`, such as `sort=rating&sort=rating`, returns 400 with a field error for that parameter, even when the values are the same.
- The errors use the usual error body, `{ message, errors }`.

### Docs and checks

- `docs/openapi.yaml` describes `sort` and `order` on `GET /media`: their values, the default direction, and the 400 errors above.
- On the `/docs` page, trying `GET /media` without picking `sort` or `order` returns 200: the page does not send `order` by itself.
- `PRD.md` describes the sort, marked **(confirmed)**:
  - The Browse line in Main features mentions the optional sort by rating.
  - The List rules say: the client may ask for the rating sort, and without it the list goes newest first; the default direction is highest rating first, and the client may pick the other direction; items without a rating always come last; items with the same rating come newest first.
- All checks in `CLAUDE.md` pass.

## Edge cases

- The user has no rated items: with `sort`, the list holds the same items as without it, newest first.
- The status filter is `planned` or `in_progress`: no item has a rating, so with `sort` the list goes newest first.
- The status filter is `completed`: completed items without a rating come after the rated ones.
- An item leaves completed: per `PRD.md` it loses its rating, so with `sort` it moves to the group without a rating.
- A page past the last one: the same result as without `sort`.
- Items of another user never appear, with or without `sort`.
- An unknown `order` without `sort`, such as `?order=up`: 400, and `errors.order` holds two messages, the unknown value and the missing `sort`.
- An unknown `sort` with a valid `order`, such as `?sort=x&order=asc`: 400 with an error for `sort` only, because `sort` is present.

## Out of scope

- Sorting by any field other than rating, such as title, type, status or completion date.
- Sorting by more than one field at once.
- A change to the default order (newest first).
- Using `order` to reverse the default order. A later task may add it; until then `order` without `sort` is an error.
- Filtering by type. It is a separate roadmap task.

## Open questions

None open. If a new question comes up while you build the feature, ask the user and record the answer here.

Answered by the user:

- Is the rating sort the default? No. It applies only when the client asks for it.
- Who picks the direction? The client. The default is highest rating first.
- Where do items without a rating go? After all rated items, in both directions.
- How are items with the same rating ordered? Newest first.
- Does the sort work with the status filter and pages? Yes: filter, then sort, then pages.
- What does an unknown value of `sort` or `order` return? 400 with the name of the field.
- How does the client pass the direction? In a separate parameter, `order`, so that a later task can reuse it.
- What does `order` without `sort` return? 400 with a field error for `order`.
- Is the `order` error reported when another parameter is also invalid? Yes, all errors come in one response.
- What are the values? `sort=rating`; `order=desc` and `order=asc`.
- Do the values ignore letter case? No. `sort=Rating` is an unknown value and returns 400.
- What does a repeated parameter return? 400 with a field error for that parameter.
- Should `PRD.md` describe the sort when the feature is done? Yes.
