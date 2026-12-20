import { createRequire } from "node:module";
import { dirname } from "node:path";
import express, { Router } from "express";
import { stringify } from "yaml";
import { env } from "../config/env.ts";
import { loadOpenApiDocument } from "./openapi.ts";

// swagger-ui-dist has no types, so resolve its folder instead of importing it.
const swaggerUiDir = dirname(
  createRequire(import.meta.url).resolve(
    "swagger-ui-dist/swagger-ui-bundle.js",
  ),
);

// Every file the page needs comes from this API, so the page works offline.
const PAGE_HTML = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Mediateka API</title>
    <link rel="icon" type="image/png" href="/docs/assets/favicon-32x32.png" />
    <link rel="stylesheet" href="/docs/assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/assets/swagger-ui-bundle.js"></script>
    <script src="/docs/init.js"></script>
  </body>
</html>
`;

// validatorUrl: null stops the request to validator.swagger.io.
const INIT_JS = `window.ui = SwaggerUIBundle({
  url: "/docs/openapi.yaml",
  dom_id: "#swagger-ui",
  validatorUrl: null,
});
`;

export const docsRouter = Router();

docsRouter.get("/", async (_req, res) => {
  // Fails with 500 when docs/openapi.yaml is missing or invalid.
  await loadOpenApiDocument(env.NODE_ENV);
  res.type("html").send(PAGE_HTML);
});

docsRouter.get("/openapi.yaml", async (_req, res) => {
  const document = await loadOpenApiDocument(env.NODE_ENV);
  res.type("application/yaml").send(stringify(document));
});

docsRouter.get("/init.js", (_req, res) => {
  res.type("js").send(INIT_JS);
});

docsRouter.use("/assets", express.static(swaggerUiDir, { index: false }));
