import request from "supertest";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";
import { isRecord, loadOpenApiDocument } from "./openapi.ts";

const HTTP_METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);

// Express keeps no public list of routes, so this walks the router stack.
// It reads `route` and `rawPath` of router 2.x layers.
function collectRoutes(stack: unknown, prefix: string): string[] {
  if (!Array.isArray(stack)) {
    throw new Error("Express router stack not found");
  }
  return stack.flatMap((layer: unknown): string[] => {
    if (!isRecord(layer)) {
      return [];
    }
    const route = layer["route"];
    if (isRecord(route) && typeof route["path"] === "string") {
      const path = route["path"];
      const methods = isRecord(route["methods"]) ? route["methods"] : {};
      return Object.keys(methods)
        .filter((method) => method !== "_all")
        .map((method) => `${method.toUpperCase()} ${prefix}${path}`);
    }
    const handle = layer["handle"];
    const mountPath = layer["rawPath"];
    if (
      typeof handle === "function" &&
      "stack" in handle &&
      typeof mountPath === "string"
    ) {
      return collectRoutes(handle.stack, `${prefix}${mountPath}`);
    }
    return [];
  });
}

function normalizePath(route: string): string {
  // "/media/:id" -> "/media/{id}"; "/auth/" -> "/auth".
  const converted = route.replace(/:(\w+)/g, "{$1}");
  return converted.length > 1 ? converted.replace(/\/+$/, "") : converted;
}

function appRoutes(): string[] {
  const routes = collectRoutes(app.router.stack, "").map((route) => {
    const [method, path = ""] = route.split(" ");
    return `${method} ${normalizePath(path)}`;
  });
  return [...new Set(routes)]
    .filter((route) => !/^\S+ \/docs(\/|$)/.test(route))
    .sort();
}

async function documentRoutes(): Promise<string[]> {
  const document = await loadOpenApiDocument("test");
  const paths = document["paths"];
  if (!isRecord(paths)) {
    throw new Error("OpenAPI document has no paths");
  }
  return Object.entries(paths)
    .flatMap(([path, item]) =>
      Object.keys(isRecord(item) ? item : {})
        .filter((key) => HTTP_METHODS.has(key))
        .map((method) => `${method.toUpperCase()} ${path}`),
    )
    .sort();
}

describe("docs/openapi.yaml", () => {
  it("has the same routes as the API", async () => {
    const routes = appRoutes();

    expect(routes).toContain("PATCH /media/{id}");
    expect(await documentRoutes()).toEqual(routes);
  });

  it("shows the demo user in the login example outside production", async () => {
    const document = await loadOpenApiDocument("development");

    expect(document).toMatchObject({
      components: {
        examples: {
          LoginRequest: {
            value: { email: "demo@example.com", password: "password123" },
          },
        },
      },
    });
  });

  it("shows neutral values in the login example in production", async () => {
    const document = await loadOpenApiDocument("production");

    expect(document).toMatchObject({
      components: {
        examples: {
          LoginRequest: {
            value: { email: "user@example.com", password: "your-password" },
          },
        },
      },
    });
  });

  it("fails to load a missing file", async () => {
    await expect(
      loadOpenApiDocument("test", "docs/missing.yaml"),
    ).rejects.toThrow();
  });
});

describe("GET /docs", () => {
  it("returns the Swagger UI page without a session", async () => {
    const res = await request(app).get("/docs");

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain('id="swagger-ui"');
  });

  it("loads every file of the page from the API", async () => {
    const res = await request(app).get("/docs");
    const urls = [...res.text.matchAll(/(?:src|href)="([^"]+)"/g)].map(
      (match) => match[1] ?? "",
    );

    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url).toMatch(/^\/docs\//);
      expect((await request(app).get(url)).status).toBe(200);
    }
  });

  it("turns off the Swagger validator", async () => {
    const res = await request(app).get("/docs/init.js");

    expect(res.status).toBe(200);
    expect(res.text).toContain("validatorUrl: null");
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns the OpenAPI description without a session", async () => {
    const res = await request(app).get("/docs/openapi.yaml");

    expect(res.status).toBe(200);
    expect(res.type).toBe("application/yaml");
    expect(parse(res.text)).toEqual(await loadOpenApiDocument("test"));
  });
});
