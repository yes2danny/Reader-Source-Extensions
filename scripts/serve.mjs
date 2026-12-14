import { readFile } from "node:fs/promises";
import http from "node:http";
import { isIPv4 } from "node:net";

const port = Number(process.env.SOURCE_PORT ?? 4173);
const host = process.env.SOURCE_HOST || "127.0.0.1";
if (!Number.isInteger(port) || port < 0 || port > 65535 || !isIPv4(host) || host === "0.0.0.0") {
  throw new Error("Use a specific local IPv4 address for SOURCE_HOST and a valid SOURCE_PORT.");
}

const paths = new Set(["/.dist/plugins.min.json", "/.dist/plugins.json", "/dist/ao3.js"]);
const server = http.createServer(async (request, response) => {
  const path = request.url.split("?")[0];
  if (!paths.has(path)) {
    response.writeHead(404).end("Not found.");
    return;
  }
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    let body = await readFile(new URL(".." + path, import.meta.url));
    const json = path.endsWith(".json");
    if (json) {
      // Point the reader at this server without changing tracked release files.
      const entries = JSON.parse(body);
      for (const entry of entries) {
        const file = new URL(entry.url).pathname.split("/").pop();
        if (!paths.has("/dist/" + file)) throw new Error("Unknown plugin");
        entry.url = origin + "/dist/" + file;
      }
      body = Buffer.from(JSON.stringify(entries, null, path.endsWith(".min.json") ? 0 : 2));
    }
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Length": body.length,
      "Content-Type": (json ? "application/json" : "text/javascript") + "; charset=utf-8",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Check build output. Run npm run build first.");
  }
});

let origin;
server.listen(port, host, () => {
  origin = "http://" + host + ":" + server.address().port;
  console.log("Repository URL: " + origin + "/.dist/plugins.min.json");
});
