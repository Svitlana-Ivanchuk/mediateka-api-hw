# Spec: Filter the list by type

Roadmap task: "Filter the list by type" in `ROADMAP.md`. Product rules: `PRD.md`.

## Goal

A user can see only the media types they care about right now, such as only books, or books and games, so that they do not page through items of other types. Clients that do not ask for this filter keep the current list.

## Done when

### Asking for the filter

- The list of media items (`GET /media`) takes an optional query parameter `type`.
- The values of `type` are the four media types: `book`, `movie`, `series`, `game`.
- The client picks one type or several. For several types, the client repeats the parameter: `?type=book&type=game`.
- The list holds the items whose type is any of the picked types.
- The same type given more than once counts as given once: `?type=book&type=book` returns 200 and the same list as `?type=book`.
- After spaces and repeats are removed, a request holds at most as many `type` values as there are media types: four now, five when a fifth type is added. More values always include an unknown or empty one, so such a request returns the same 400 as any unknown value.
- Spaces before and after a value are removed: `type=%20book` is `book`.
- Without `type`, the list holds items of all types, as now.

### With the other parameters

- The type filter works together with the status filter: `?type=book&type=game&status=completed` returns only completed books and games.
- The filters pick the items, the sort orders them, and then the list is split into pages. This applies with and without `sort=rating`.
- `totalItems` and `totalPages` count only the items that pass the filters.
- Without `sort`, the list keeps the current order: newest items first.
- The response has the same shape and fields as now.

### Errors

- An unknown value of `type` returns 400 with a field error for `type`. This holds when the request also has known types: `?type=book&type=comic` returns 400, not a list of books.
- Values are case-sensitive: `type=Book` is an unknown value and returns 400.
- An empty value of `type` returns 400 with a field error for `type`: `?type=` and `?type=book&type=` both return 400. A value of only spaces, such as `type=%20`, is empty after the spaces are removed.
- When several values of `type` are unknown or empty, `errors.type` holds one message that names all of them: `?type=comic&type=` returns one message that names `comic` and the empty value. The message names each invalid value once, after spaces are removed, in the order of the request: `?type=comic&type=%20comic` names `comic` once.
- When other query parameters are also invalid, the response holds the errors for all of them at once: `?type=comic&status=x` returns field errors for both `type` and `status`.
- The errors use the usual error body, `{ message, errors }`.

### Docs and checks

- `docs/openapi.yaml` describes `type` on `GET /media`: its values, that it repeats for several types, and the 400 errors above.
- On the `/docs` page:
  - Trying `GET /media` without picking a type returns 200: the page does not send `type` by itself.
  - Picking one or more types sends only the picked types, as a repeated `type` parameter.
  - The API keeps the rule in Errors: an empty `type` sent by a client returns 400.
- `PRD.md` describes the filter, marked **(confirmed)**:
  - The Browse line in Main features mentions the optional type filter.
  - The List rules say: the client may pick one or several types; the type filter works together with the status filter; without the type filter the list holds all types.
- All checks in `CLAUDE.md` pass.

## Edge cases

- All four types picked: the list holds the same items as without `type`.
- A picked type has no items of the user: the list holds only items of the other picked types. With one such type, the list is empty and `totalItems` is 0.
- A comma-separated value, such as `?type=book,game`: `book,game` is not one of the four types, so it returns 400.
- A repeat that differs only by spaces, such as `?type=book&type=%20book`: after the spaces are removed both values are `book`, so it returns 200 and the same list as `?type=book`.
- A repeat next to an unknown value, such as `?type=book&type=book&type=comic`: the repeat is not an error, so it returns 400 with a message that names only `comic`.
- All four types and one more value, such as `?type=book&type=movie&type=series&type=game&type=comic`: five values after repeats are removed, so it returns 400 with a message that names only `comic`.
- The same type five times, such as `type=book` repeated five times: one value after repeats are removed, so it returns 200 and the same list as `?type=book`.
- A page past the last one: the same result as now, with `totalItems` and `totalPages` for the filtered items.
- An item changes its type: it appears under its new type and no longer under its old one.
- Items of another user never appear, with or without `type`.

## Out of scope

- Excluding types, such as "everything except games".
- Several statuses in one request. The status filter stays as now: one status, and a repeated `status` returns 400.
- The number of items of each type in the response.
- Any change to the shape or fields of the response.

## Open questions

None open. If a new question comes up while you build the feature, ask the user and record the answer here.

Answered by the user:

- Can the client pick several types in one request? Yes.
- How does the client pass several types? By repeating the parameter: `?type=book&type=game`.
- What does the same type given twice return? 200, the same list as with that type once. The server removes the repeat.
- Is there a limit on the number of `type` values? Yes: after spaces and repeats are removed, no more values than there are media types. The limit grows when a type is added. A request over the limit returns the same 400 as an unknown value; there is no separate message.
- What text does the error for unknown or empty values have? It names the invalid values and lists the allowed ones, such as `Invalid type: "comic", "". Expected one of: book, movie, series, game.`
- Does a value with spaces around a type count as that type? Yes: spaces before and after a value are removed. A value of only spaces is empty.
- When several values are invalid, how many messages does `errors.type` hold? One message that names all invalid values.
- What does an unknown type return? 400 with a field error for `type`, also next to known types. Values are case-sensitive. All errors of the request come in one response.
- What does an empty value of `type` return? 400 with a field error for `type`.
- Does the type filter work with the status filter, the rating sort and pages? Yes: filters, then sort, then pages. `totalItems` and `totalPages` count only the filtered items.
- What is out of scope? Excluding types, several statuses in one request, counts per type, changes to the response shape.
- Should `PRD.md` describe the filter when the feature is done? Yes.
