const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const path = require("node:path");

test("serve local plugin on the actual port without modifying release files", { timeout: 10000 }, async t => {
  const root = path.resolve(__dirname, "..");
  const child = spawn(process.execPath, ["scripts/serve.mjs"], {
    cwd: root, env: { ...process.env, SOURCE_PORT: "0", SOURCE_HOST: "127.0.0.1" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  t.after(() => child.kill());
  const [line] = await once(child.stdout, "data");
  const { origin } = new URL(line.toString().trim().split(" ").pop());
  for (const name of ["plugins.json", "plugins.min.json"]) {
    const file = path.join(root, ".dist", name);
    const before = readFileSync(file);
    const url = origin + "/.dist/" + name;
    const result = await fetch(url + "?refresh=1");
    const [plugin] = await result.json();
    assert.equal(plugin.url, origin + "/dist/ao3.js");
    assert.equal((await fetch(url, { method: "HEAD" })).headers.get("content-length"), result.headers.get("content-length"));
    assert.equal(await (await fetch(plugin.url)).text(), readFileSync(path.join(root, "dist/ao3.js"), "utf8"));
    assert.deepEqual(readFileSync(file), before);
    assert.equal((await fetch(url, { method: "POST" })).status, 405);
  }
  assert.equal((await fetch(origin + "/package.json")).status, 404);
});
