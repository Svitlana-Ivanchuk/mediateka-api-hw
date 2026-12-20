# User actions: sequence diagram

The diagram shows only what the code does now.

```mermaid
sequenceDiagram
    autonumber
    actor U as User (curl)
    participant A as Router + middleware
    participant C as Controller
    participant S as Service
    participant D as SQLite (Prisma)

    Note over U,D: Register
    U->>A: POST /auth/register {email, password}
    A->>A: validate(registerSchema)
    A->>C: register
    C->>S: authService.register
    S->>D: create User and Session
    alt email is taken
        S-->>U: 409 Email is already taken
    else success
        C-->>U: 201 {id, email} + session cookie
    end

    Note over U,D: Log in
    U->>A: POST /auth/login {email, password}
    C->>S: authService.login
    S->>D: find User, compare password, create Session
    alt wrong email or password
        S-->>U: 401 Invalid email or password
    else success
        C-->>U: 200 {id, email} + session cookie
    end

    Note over U,D: Session check (the same for every /media route)
    U->>A: GET /auth/me + cookie
    A->>S: authenticate, findUserBySessionToken
    S->>D: find Session by hash, delete it if expired
    alt no session or expired session
        A-->>U: 401 Unauthorized
    else valid session
        C-->>U: 200 {id, email}
    end

    Note over U,D: Add an item
    U->>A: POST /media {title, type, status?, rating?}
    C->>S: mediaService.create
    S->>S: applyCompletionRule
    S->>D: create MediaItem
    C-->>U: 201 item or 400

    Note over U,D: List items
    U->>A: GET /media?status=...&page=...&perPage=...
    S->>D: findMany and count with userId
    C-->>U: 200 {items, page, perPage, totalItems, totalPages}

    Note over U,D: View one item
    U->>A: GET /media/:id
    S->>D: findFirst by id and userId
    C-->>U: 200 item or 404

    Note over U,D: Edit or complete an item
    U->>A: PATCH /media/:id {status: completed, rating: 5}
    S->>D: getById
    S->>S: applyCompletionRule
    S->>D: update by id and userId
    C-->>U: 200 item, 400 or 404

    Note over U,D: Delete an item
    U->>A: DELETE /media/:id
    S->>D: deleteMany by id and userId
    C-->>U: 204 or 404

    Note over U,D: Log out
    U->>A: POST /auth/logout + cookie
    S->>D: delete Session
    C-->>U: 204 + clear cookie
```
