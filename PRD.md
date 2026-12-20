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

- An email belongs to one account. Letter case does not matter.
- A password has at least 8 characters.
- Registration also logs the user in.
- A session lasts 7 days from login; activity does not extend it. Logout ends only the current session.
- A failed login does not say whether the email or the password is wrong.
- A user sees and changes only their own items. An item of another user looks like it does not exist.

### Media items

- An item has a title (1 to 100 characters) and a type: book, movie, series or game.
- The status is planned, in progress or completed. A new item is planned by default. Any status can change to any other.
- A rating is a whole number from 1 to 5. Only a completed item can have one.
- The server sets the completion date when an item becomes completed. The client cannot set or change it. **(confirmed)**
- When an item leaves completed, its rating and completion date are deleted permanently. This rule is under review: see Open questions.
- An edit that keeps an item completed keeps its completion date.
- Days and months are counted in UTC. **(confirmed)** No feature uses this yet.

### List

- A page has 20 items by default and 100 at most.
- The client may pick one or several types to see only items of those types. **(confirmed)**
- The type filter works together with the status filter. **(confirmed)**
- Without the type filter, the list holds items of all types. **(confirmed)**
- The client may ask to sort the list by rating. Without it, the newest items come first. **(confirmed)**
- The rating sort puts the highest rating first by default. The client may pick the lowest first instead. **(confirmed)**
- Items without a rating always come last in the rating sort. **(confirmed)**
- Items with the same rating come newest first. **(confirmed)**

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
