import { createServer } from "node:http";
import { readFile, lstat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = dirname(dirname(fileURLToPath(import.meta.url)));
const demoDirectory = join(projectDirectory, "demo");

// Deliberate route allowlist: repository files and future private files must
// never become accessible merely because they are placed beside the demo.
const routes = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/badges.js", ["badges.js", "text/javascript; charset=utf-8"]],
  ["/i18n.js", ["i18n.js", "text/javascript; charset=utf-8"]],
  ["/locales.js", ["locales.js", "text/javascript; charset=utf-8"]],
  ["/text.js", ["text.js", "text/javascript; charset=utf-8"]],
  ["/plus.js", ["plus.js", "text/javascript; charset=utf-8"]],
  ["/storage.js", ["storage.js", "text/javascript; charset=utf-8"]],
  ["/verification.js", ["verification.js", "text/javascript; charset=utf-8"]],
  ["/verify-page.js", ["verify-page.js", "text/javascript; charset=utf-8"]],
  ["/verify.css", ["verify.css", "text/css; charset=utf-8"]],
  ["/verify.html", ["verify.html", "text/html; charset=utf-8"]],
  ["/service.html", ["service.html", "text/html; charset=utf-8"]],
  ["/mailbox.js", ["mailbox.js", "text/javascript; charset=utf-8"]],
  ["/formatting.js", ["formatting.js", "text/javascript; charset=utf-8"]],
  ["/icon.svg", ["icon.svg", "image/svg+xml"]],
]);

export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'none'",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

function setHeaders(response) {
  response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
}

function textResponse(request, response, status, message) {
  const body = `${message}\n`;
  response.statusCode = status;
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  response.setHeader("Content-Length", Buffer.byteLength(body));
  response.end(request.method === "HEAD" ? undefined : body);
}

/**
 * Local static preview only. This server has no mail, storage, account, identity,
 * payment, or API handlers. rootDirectory is injectable for isolated tests.
 */
export function createDemoServer({ rootDirectory = demoDirectory } = {}) {
  return createServer(async (request, response) => {
    setHeaders(response);

    // Reject other hostnames, including DNS-rebinding requests to a local server.
    // The process binds IPv4 loopback only; localhost is a browser convenience.
    const host = request.headers.host ?? "";
    if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host)) {
      textResponse(request, response, 403, "Local preview only.");
      return;
    }

    if (request.method !== "GET" && request.method !== "HEAD") {
      response.setHeader("Allow", "GET, HEAD");
      textResponse(request, response, 405, "Only static preview requests are supported.");
      return;
    }

    // Avoid URL normalization: /../ and encoded traversal must not be silently
    // converted into an allowed route. Query values are ignored and never logged.
    let pathname;
    try {
      pathname = decodeURIComponent((request.url ?? "").split("?")[0]);
    } catch {
      textResponse(request, response, 400, "Invalid request path.");
      return;
    }

    const route = routes.get(pathname);
    if (!route) {
      textResponse(request, response, 404, "Preview file not found.");
      return;
    }

    const [filename, contentType] = route;
    if (pathname === "/verify.html") response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY.replace("connect-src 'none'", "connect-src https://cloudflare-dns.com"));
    try {
      const filePath = join(rootDirectory, filename);
      const stat = await lstat(filePath);
      if (!stat.isFile() || stat.isSymbolicLink()) {
        textResponse(request, response, 404, "Preview file not found.");
        return;
      }
      const content = await readFile(filePath);
      response.statusCode = 200;
      response.setHeader("Content-Type", contentType);
      response.setHeader("Content-Length", content.byteLength);
      response.end(request.method === "HEAD" ? undefined : content);
    } catch {
      // Deliberately omit filesystem paths and request data from responses/logs.
      textResponse(request, response, 404, "Preview file not found.");
    }
  });
}

// Importing this module for tests does not start a listening server.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const previewPort = Number(process.env.PORT ?? "4173");
  if (!Number.isInteger(previewPort) || previewPort < 1 || previewPort > 65535) {
    console.error("PORT must be an integer between 1 and 65535.");
    process.exitCode = 1;
  } else {
    const server = createDemoServer();
    server.on("error", (error) => {
      console.error(error.code === "EADDRINUSE"
        ? "The preview port is already in use. Stop the other server or set a different PORT."
        : "The local preview server could not start.");
      process.exitCode = 1;
    });
    server.listen(previewPort, "127.0.0.1", () => {
      console.log(`T-Mail demo: http://127.0.0.1:${previewPort}`);
      console.log("Synthetic data only. Nothing is sent. Press Ctrl+C to stop.");
    });
  }
}

