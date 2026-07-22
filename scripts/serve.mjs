import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const port = Number.parseInt(process.env.SOURCE_PORT || "4173", 10);
const allowedFiles = new Map([
  ["/.dist/plugins.min.json", [".dist", "plugins.min.json"]],
  ["/.dist/plugins.json", [".dist", "plugins.json"]],
  ["/dist/ao3.js", ["dist", "ao3.js"]],
]);

const server = http.createServer(async (request, response) => {
  const requestUrl = new URL(
    request.url || "/",
    `http://${request.headers.host}`
  );
  const relativeParts = allowedFiles.get(requestUrl.pathname);
  if (!relativeParts) {
    console.log(`${request.method || "GET"} ${requestUrl.pathname} 404`);
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found.");
    return;
  }

  const filePath = path.join(projectDirectory, ...relativeParts);
  try {
    const fileStat = await stat(filePath);
    console.log(`${request.method || "GET"} ${requestUrl.pathname} 200`);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Length": fileStat.size,
      "Content-Type": requestUrl.pathname.endsWith(".json")
        ? "application/json; charset=utf-8"
        : "text/javascript; charset=utf-8",
    });
    createReadStream(filePath).pipe(response);
  } catch {
    console.log(`${request.method || "GET"} ${requestUrl.pathname} 404`);
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Build output not found. Run npm run build first.");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Reader source server: http://127.0.0.1:${port}`);
});
