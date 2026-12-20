import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import type { Env } from "../config/env.ts";

export const OPENAPI_PATH = new URL("../../docs/openapi.yaml", import.meta.url);

// Shown in production instead of the demo user, which exists only in the seed.
const NEUTRAL_LOGIN_EXAMPLE = {
  email: "user@example.com",
  password: "your-password",
};

export type OpenApiDocument = Record<string, unknown>;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function useNeutralLoginExample(document: Record<string, unknown>): void {
  const components = document["components"];
  const examples = isRecord(components) ? components["examples"] : undefined;
  const login = isRecord(examples) ? examples["LoginRequest"] : undefined;
  if (!isRecord(login)) {
    throw new Error("OpenAPI document has no components.examples.LoginRequest");
  }
  login["value"] = { ...NEUTRAL_LOGIN_EXAMPLE };
}

// Reads the file on every call, so a missing or invalid file breaks only the
// docs routes, not the start of the API.
export async function loadOpenApiDocument(
  nodeEnv: Env["NODE_ENV"],
  path: URL | string = OPENAPI_PATH,
): Promise<OpenApiDocument> {
  const document: unknown = parse(await readFile(path, "utf8"));
  if (!isRecord(document) || !isRecord(document["paths"])) {
    throw new Error("OpenAPI document has no paths");
  }
  if (nodeEnv === "production") {
    useNeutralLoginExample(document);
  }
  return document;
}
