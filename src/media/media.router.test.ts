import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Created in this order, so the later ones are newer.
  async function createItems(): Promise<void> {
    const items = [
      { title: "Three old", status: "completed", rating: 3 },
      { title: "Unrated old", status: "planned" },
      { title: "Five", status: "completed", rating: 5 },
      { title: "Completed unrated", status: "completed" },
      { title: "Three new", status: "completed", rating: 3 },
      { title: "Unrated new", status: "in_progress" },
    ];
    for (const item of items) {
      await agent.post("/media").send({ type: "book", ...item });
    }
  }

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  it("puts the highest rating first by default and unrated items last", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual([
      "Five",
      "Three new",
      "Three old",
      "Unrated new",
      "Completed unrated",
      "Unrated old",
    ]);
  });

  it("sorts the same way with order=desc", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating&order=desc");

    expect(titles(res)).toEqual([
      "Five",
      "Three new",
      "Three old",
      "Unrated new",
      "Completed unrated",
      "Unrated old",
    ]);
  });

  it("puts the lowest rating first with order=asc and unrated items last", async () => {
    await createItems();

    const res = await agent.get("/media?sort=rating&order=asc");

    expect(titles(res)).toEqual([
      "Three new",
      "Three old",
      "Five",
      "Unrated new",
      "Completed unrated",
      "Unrated old",
    ]);
  });

  it("works with the status filter and pages", async () => {
    await createItems();

    const res = await agent.get(
      "/media?status=completed&sort=rating&page=2&perPage=2",
    );

    expect(titles(res)).toEqual(["Three old", "Completed unrated"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 4,
      totalPages: 2,
    });
  });

  it.each([
    ["an unknown value", "sort=title"],
    ["a value in another case", "sort=Rating"],
    ["a repeated parameter", "sort=rating&sort=rating"],
  ])("rejects sort: %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.sort");
  });

  it.each([
    ["an unknown value", "sort=rating&order=up"],
    ["a value in another case", "sort=rating&order=DESC"],
    ["order without sort", "order=asc"],
    ["a repeated parameter", "sort=rating&order=asc&order=asc"],
  ])("rejects order: %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.order");
  });

  it("reports order without sort together with another invalid parameter", async () => {
    const res = await agent.get("/media?status=unknown&order=asc");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.status");
    expect(res.body).toHaveProperty("errors.order");
  });
});

describe("GET /media filtered by type", () => {
  // Created in this order, so the later ones are newer.
  async function createItems(): Promise<void> {
    const items = [
      { title: "Old book", type: "book", status: "completed", rating: 2 },
      { title: "Movie", type: "movie" },
      { title: "Game", type: "game", status: "completed", rating: 5 },
      { title: "Series", type: "series" },
      { title: "New book", type: "book", status: "completed", rating: 4 },
      { title: "Planned book", type: "book" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item);
    }
  }

  const ALL_NEWEST_FIRST = [
    "Planned book",
    "New book",
    "Series",
    "Game",
    "Movie",
    "Old book",
  ];

  function titles(res: request.Response): string[] {
    return (res.body as { items: { title: string }[] }).items.map(
      (item) => item.title,
    );
  }

  it("returns only items of one type, newest first", async () => {
    await createItems();

    const res = await agent.get("/media?type=book");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Planned book", "New book", "Old book"]);
    expect(res.body).toMatchObject({ totalItems: 3, totalPages: 1 });
  });

  it("returns items of any of several types", async () => {
    await createItems();

    const res = await agent.get("/media?type=movie&type=game");

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Game", "Movie"]);
  });

  it.each([
    ["without type", ""],
    ["with all four types", "type=book&type=movie&type=series&type=game"],
  ])("returns items of all types %s", async (_case, query) => {
    await createItems();

    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(ALL_NEWEST_FIRST);
  });

  it.each([
    ["a repeated type", "type=book&type=book"],
    ["a repeat that differs by spaces", "type=book&type=%20book%20"],
    ["a type repeated five times", "type=book&".repeat(5).slice(0, -1)],
  ])("counts %s once", async (_case, query) => {
    await createItems();

    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Planned book", "New book", "Old book"]);
  });

  it("returns an empty list for a type without items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media?type=game");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ items: [], totalItems: 0 });
  });

  it("works with the status filter, the rating sort and pages", async () => {
    await createItems();

    const res = await agent.get(
      "/media?type=book&type=game&status=completed&sort=rating&page=2&perPage=2",
    );

    expect(res.status).toBe(200);
    expect(titles(res)).toEqual(["Old book"]);
    expect(res.body).toMatchObject({
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it.each([
    ["an unknown value next to a known one", "type=book&type=comic"],
    ["a value in another case", "type=Book"],
    ["an empty value", "type="],
    ["an empty value next to a known one", "type=book&type="],
    ["a value of only spaces", "type=%20"],
    ["a comma-separated value", "type=book,game"],
  ])("rejects type: %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
  });

  it("names all invalid values in one message", async () => {
    const res = await agent.get("/media?type=comic&type=");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      message:
        'type: Invalid type: "comic", "". Expected one of: book, movie, series, game.',
      errors: {
        type: [
          'Invalid type: "comic", "". Expected one of: book, movie, series, game.',
        ],
      },
    });
  });

  it.each([
    ["next to a repeat", "type=book&type=book&type=comic"],
    [
      "next to all four types",
      "type=book&type=movie&type=series&type=game&type=comic",
    ],
  ])("names only the unknown value %s", async (_case, query) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type", [
      'Invalid type: "comic". Expected one of: book, movie, series, game.',
    ]);
  });

  it("reports type together with another invalid parameter", async () => {
    const res = await agent.get("/media?type=comic&status=unknown");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
    expect(res.body).toHaveProperty("errors.status");
  });

  it("lists only the user's own items of the type", async () => {
    await agent.post("/media").send({ title: "Mine", type: "book" });
    const other = request.agent(app);
    await other
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await other.post("/media").send({ title: "Theirs", type: "book" });

    const res = await agent.get("/media?type=book");

    expect(titles(res)).toEqual(["Mine"]);
    expect(res.body).toMatchObject({ totalItems: 1 });
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
