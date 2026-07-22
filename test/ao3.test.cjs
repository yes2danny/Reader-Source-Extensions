"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const cheerio = require("cheerio");

const projectDirectory = path.resolve(__dirname, "..");
const sourceCode = fs.readFileSync(
  path.join(projectDirectory, "dist", "ao3.js"),
  "utf8"
);
const fixture = (name) =>
  fs.readFileSync(path.join(__dirname, "fixtures", name), "utf8");

const createResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => body,
});

const loadPlugin = ({ fetchApi, settings = {} } = {}) => {
  const runtimeRequire = (packageName) => {
    if (packageName === "cheerio") return cheerio;
    if (packageName === "@libs/fetch") {
      return {
        fetchApi:
          fetchApi || (async () => createResponse(fixture("work-list.html"))),
      };
    }
    if (packageName === "@libs/filterInputs") {
      return {
        FilterTypes: {
          TextInput: "Text",
          Picker: "Picker",
          CheckboxGroup: "Checkbox",
          Switch: "Switch",
          ExcludableCheckboxGroup: "XCheckbox",
        },
      };
    }
    if (packageName === "@libs/defaultCover") {
      return { defaultCover: "fixture://default-cover" };
    }
    if (packageName === "@libs/storage") {
      return { storage: { get: (key) => settings[key] } };
    }
    throw new Error(`Unexpected runtime package: ${packageName}`);
  };
  const plugin = Function(
    "require",
    "module",
    `const exports = module.exports = {};\n${sourceCode}\nreturn exports.default;`
  )(runtimeRequire, {});
  plugin.minimumRequestIntervalMs = 0;
  return plugin;
};

test("exports the required reader source interface", () => {
  const plugin = loadPlugin();
  assert.equal(plugin.id, "archiveofourown_lnheaven");
  assert.equal(plugin.version, "0.1.3");
  assert.equal(plugin.site, "https://archiveofourown.org/");
  for (const method of [
    "popularNovels",
    "searchNovels",
    "parseNovel",
    "parseChapter",
  ]) {
    assert.equal(typeof plugin[method], "function");
  }
});

test("lists public safe works and hides restricted and adult works by default", () => {
  const plugin = loadPlugin();
  const loaded = cheerio.load(fixture("work-list.html"));
  assert.deepEqual(plugin.parseNovels(loaded), [
    {
      name: "A Quiet Test Work",
      path: "works/101",
      cover: "fixture://default-cover",
    },
  ]);
});

test("adult opt-in reveals adult public works but still hides restricted works", () => {
  const plugin = loadPlugin({ settings: { allowAdultContent: true } });
  const loaded = cheerio.load(fixture("work-list.html"));
  assert.deepEqual(
    plugin.parseNovels(loaded).map((item) => item.path),
    ["works/101", "works/103"]
  );
});

test("does not mistake AO3's normal header login form for a restricted page", async () => {
  const plugin = loadPlugin({
    fetchApi: async () => createResponse(fixture("work-list.html")),
  });
  const results = await plugin.popularNovels(1, {});
  assert.deepEqual(
    results.map((item) => item.path),
    ["works/101"]
  );
});

test("parses work metadata and chapter paths from one full-work document", () => {
  const plugin = loadPlugin();
  const novel = plugin.parseNovelDocument(
    cheerio.load(fixture("work-page.html")),
    "https://archiveofourown.org/works/101"
  );
  assert.equal(novel.name, "A Quiet Test Work");
  assert.equal(novel.author, "Example Author");
  assert.equal(novel.status, "Ongoing");
  assert.match(novel.summary, /Series:\nThe Test Shelf/);
  assert.match(novel.summary, /Rating:\nTeen And Up Audiences/);
  assert.deepEqual(
    novel.chapters.map((chapter) => [chapter.name, chapter.path]),
    [
      ["Chapter 1: Arrival", "works/101/chapters/201"],
      ["Chapter 2: Home", "works/101/chapters/202"],
    ]
  );
});

test("creates a single fallback chapter when AO3 omits a chapter link", () => {
  const plugin = loadPlugin();
  const novel = plugin.parseNovelDocument(
    cheerio.load(fixture("single-work-page.html")),
    "works/104"
  );
  assert.equal(novel.status, "Completed");
  assert.deepEqual(novel.chapters, [
    {
      name: "Single Test Work",
      path: "works/104",
      chapterNumber: 1,
      releaseTime: "2026-02-03T00:00:00.000Z",
    },
  ]);
});

test("returns one sanitized chapter and preserves readable notes and images", () => {
  const plugin = loadPlugin();
  const chapter = plugin.parseChapterDocument(
    cheerio.load(fixture("work-page.html"))
  );
  assert.match(chapter, /Opening note/);
  assert.match(chapter, /The first paragraph/);
  assert.match(chapter, /https:\/\/archiveofourown\.org\/images\/test\.png/);
  assert.doesNotMatch(chapter, /The second paragraph/);
  assert.doesNotMatch(chapter, /onclick|onerror|<script/i);
});

test("serializes requests and requests an entire work in one fetch", async () => {
  const requests = [];
  const plugin = loadPlugin({
    fetchApi: async (url) => {
      requests.push(url);
      return createResponse(fixture("work-page.html"));
    },
  });
  const novel = await plugin.parseNovel("/works/101");
  assert.equal(novel.chapters.length, 2);
  assert.equal(requests.length, 1);
  const requestUrl = new URL(requests[0]);
  assert.equal(requestUrl.pathname, "/works/101");
  assert.equal(requestUrl.searchParams.get("view_full_work"), "true");
  assert.equal(requestUrl.searchParams.has("view_adult"), false);
});

test("adds adult confirmation only after the source setting is enabled", async () => {
  const requests = [];
  const plugin = loadPlugin({
    settings: { allowAdultContent: true },
    fetchApi: async (url) => {
      requests.push(url);
      return createResponse(fixture("work-page.html"));
    },
  });
  await plugin.parseChapter("works/101/chapters/201");
  assert.equal(new URL(requests[0]).searchParams.get("view_adult"), "true");
});

test("reports adult confirmation and network failures instead of empty results", async () => {
  const adultPlugin = loadPlugin({
    fetchApi: async () => createResponse(fixture("adult-confirmation.html")),
  });
  await assert.rejects(
    adultPlugin.parseNovel("works/103"),
    /adult-content confirmation/
  );

  const limitedPlugin = loadPlugin({
    fetchApi: async () => createResponse("", 429),
  });
  await assert.rejects(limitedPlugin.searchNovels("test", 1), /rate-limiting/);

  const cloudflarePlugin = loadPlugin({
    fetchApi: async () =>
      createResponse(
        "<html><head><title>archiveofourown.org | 525: SSL handshake failed</title></head></html>",
        525
      ),
  });
  await assert.rejects(
    cloudflarePlugin.searchNovels("test", 1),
    /Cloudflare connection is temporarily failing \(525\)/
  );
});

test("supports direct AO3 work URLs without a catalog request", async () => {
  let requestCount = 0;
  const plugin = loadPlugin({
    fetchApi: async () => {
      requestCount += 1;
      return createResponse("");
    },
  });
  const result = await plugin.searchNovels(
    "https://archiveofourown.org/works/987654/chapters/123456",
    1
  );
  assert.deepEqual(result, [
    {
      name: "AO3 work 987654",
      path: "works/987654",
      cover: "fixture://default-cover",
    },
  ]);
  assert.equal(requestCount, 0);
});
