import test from "node:test";
import assert from "node:assert/strict";
import { createDemoServer } from "../scripts/serve.mjs";

// Exercise the actual shipped entry point, rather than only a fixture server.
// A newly imported module must also be present in the server's route allowlist.
test("the shipped demo's complete static dependency graph is served locally", async () => {
  const server = createDemoServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const queue = [new URL("/", origin)];
  const visited = new Set();
  try {
    while (queue.length) {
      const url = queue.shift();
      assert.equal(url.origin, origin, `Unexpected remote asset: ${url}`);
      if (visited.has(url.pathname)) continue;
      visited.add(url.pathname);
      const response = await fetch(url);
      assert.equal(response.status, 200, `Asset not served: ${url.pathname}`);
      assert.match(response.headers.get("content-security-policy"), /connect-src 'none'/);
      const content = await response.text();
      const type = response.headers.get("content-type");
      const references = [];
      if (type.startsWith("text/html")) {
        for (const match of content.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["']/gu)) {
          references.push(match[1]);
        }
      } else if (type.startsWith("text/javascript")) {
        for (const match of content.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^;]+?\s+from\s+)?["']([^"']+)["']/gu)) {
          references.push(match[1]);
        }
      } else if (type.startsWith("text/css")) {
        for (const match of content.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/gu)) {
          if (!match[1].startsWith("data:")) references.push(match[1]);
        }
      }
      for (const reference of references) queue.push(new URL(reference, url));
    }
    assert.ok(visited.has("/app.js"), "The entry point must load the interactive application.");
    assert.ok(visited.has("/mailbox.js"), "The UI must load the tested mailbox model.");
    assert.ok(visited.has("/formatting.js"), "The UI must load the tested formatting model.");
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
