import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { request as httpRequest } from "node:http";
import { mkdtemp, mkdir, writeFile, symlink, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createDemoServer } from "../scripts/serve.mjs";

let temporaryDirectory;
let server;
let port;

before(async () => {
  temporaryDirectory = await mkdtemp(join(tmpdir(), "tmail-test-"));
  const demo = join(temporaryDirectory, "demo");
  await mkdir(demo);
  await writeFile(join(demo, "index.html"), "<!doctype html><title>Local test preview</title>");
  await writeFile(join(demo, "styles.css"), "body { color: navy; }");
  await writeFile(join(demo, "app.js"), "export const synthetic = true;");
  await writeFile(join(demo, "i18n.js"), "export const text = 'नमस्ते 🌍';");
  await writeFile(join(demo, "locales.js"), "export const languages = ['en', 'hi', 'ar'];");
  await writeFile(join(demo, "text.js"), "export const sample = '👩🏽‍💻';");
  await writeFile(join(demo, "mailbox.js"), "export const transport = false;");
  await writeFile(join(demo, "formatting.js"), "export const rawHtml = false;");
  await writeFile(join(demo, "secret.txt"), "NEVER_EXPOSE_THIS");
  await writeFile(join(temporaryDirectory, "private.txt"), "NEVER_EXPOSE_THIS");
  await symlink(join(temporaryDirectory, "private.txt"), join(demo, "icon.svg"));
  server = createDemoServer({ rootDirectory: demo });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  port = server.address().port;
});

after(async () => {
  if (server) {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

function request(path, { method = "GET", host } = {}) {
  return new Promise((resolve, reject) => {
    const call = httpRequest({
      hostname: "127.0.0.1", port, path, method,
      headers: { Host: host ?? `127.0.0.1:${port}` },
    }, (response) => {
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () => resolve({
        status: response.statusCode,
        headers: response.headers,
        body: Buffer.concat(chunks).toString("utf8"),
      }));
    });
    call.on("error", reject);
    call.end();
  });
}

test("serves the local demo with restrictive privacy and browser headers", async () => {
  const response = await request("/");
  assert.equal(response.status, 200);
  assert.match(response.headers["content-type"], /^text\/html/);
  assert.match(response.body, /Local test preview/);
  assert.match(response.headers["content-security-policy"], /connect-src 'none'/);
  assert.match(response.headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.match(response.headers["content-security-policy"], /form-action 'none'/);
  assert.equal(response.headers["referrer-policy"], "no-referrer");
  assert.equal(response.headers["cache-control"], "no-store");
  assert.equal(response.headers["x-content-type-options"], "nosniff");
  assert.equal(response.headers["x-frame-options"], "DENY");
  assert.equal(response.headers["set-cookie"], undefined);
  assert.equal(response.headers["access-control-allow-origin"], undefined);
});

test("serves supported scripts and style assets, without reflecting query contents", async () => {
  const script = await request("/app.js?private=SHOULD_NOT_BE_REFLECTED");
  assert.equal(script.status, 200);
  assert.match(script.headers["content-type"], /^text\/javascript/);
  assert.doesNotMatch(script.body, /SHOULD_NOT_BE_REFLECTED/);
  const stylesheet = await request("/styles.css");
  assert.equal(stylesheet.status, 200);
  assert.match(stylesheet.headers["content-type"], /^text\/css/);
  for (const path of ["/i18n.js", "/locales.js", "/text.js", "/mailbox.js", "/formatting.js"]) {
    const module = await request(path);
    assert.equal(module.status, 200);
    assert.match(module.headers["content-type"], /^text\/javascript/);
  }
});

test("HEAD returns headers without a body", async () => {
  const response = await request("/", { method: "HEAD" });
  assert.equal(response.status, 200);
  assert.ok(Number(response.headers["content-length"]) > 0);
  assert.equal(response.body, "");
});

test("repository files, dotfiles, arbitrary demo files and traversal paths stay private", async () => {
  const blocked = [
    "/.git/config", "/.env", "/README.md", "/package.json", "/scripts/serve.mjs",
    "/docs/PRIVACY.md", "/secret.txt", "/../private.txt", "/%2e%2e/private.txt",
    "/%2e%2e%2fprivate.txt", "/%252e%252e/private.txt", "/%2e%2e%5cprivate.txt",
    "/app.js/../private.txt", "/app.js%00", "//app.js",
  ];
  for (const path of blocked) {
    const response = await request(path);
    assert.equal(response.status, 404, path);
    assert.doesNotMatch(response.body, /NEVER_EXPOSE_THIS/);
    assert.doesNotMatch(response.body, /tmail-test-/);
  }
});

test("allowlisted filenames cannot expose symlink targets", async () => {
  const response = await request("/icon.svg");
  assert.equal(response.status, 404);
  assert.doesNotMatch(response.body, /NEVER_EXPOSE_THIS/);
});

test("no mail, account, identity, payment or upload endpoints accept data", async () => {
  for (const path of ["/", "/send", "/api/send", "/login", "/verify", "/checkout", "/upload"]) {
    const response = await request(path, { method: "POST" });
    assert.equal(response.status, 405, path);
    assert.equal(response.headers.allow, "GET, HEAD");
  }
});

test("malformed percent encoding produces a generic 400 response", async () => {
  const response = await request("/%zz");
  assert.equal(response.status, 400);
  assert.doesNotMatch(response.body, /URIError|stack|file:\/\//);
});

test("foreign Host headers are rejected and localhost is permitted", async () => {
  assert.equal((await request("/", { host: "attacker.example" })).status, 403);
  assert.equal((await request("/", { host: `localhost:${port}` })).status, 200);
});
