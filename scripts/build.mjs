import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const sourcePath = path.join(projectDirectory, "src", "ao3.js");
const distributionDirectory = path.join(projectDirectory, "dist");
const manifestDirectory = path.join(projectDirectory, ".dist");
const distributionPath = path.join(distributionDirectory, "ao3.js");

const sourceCode = await readFile(sourcePath, "utf8");
if (!sourceCode.includes("exports.default = new ArchiveOfOurOwn()")) {
  throw new Error("AO3 source does not export the expected plugin instance.");
}

const transpiled = ts.transpileModule(sourceCode, {
  compilerOptions: {
    allowJs: true,
    downlevelIteration: true,
    module: ts.ModuleKind.CommonJS,
    removeComments: false,
    target: ts.ScriptTarget.ES5,
  },
  fileName: "ao3.js",
  reportDiagnostics: true,
});
const buildErrors = (transpiled.diagnostics || []).filter(
  (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error
);
if (buildErrors.length > 0) {
  throw new Error(
    buildErrors
      .map((diagnostic) =>
        ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")
      )
      .join("\n")
  );
}

const configuredBaseUrl =
  process.env.SOURCE_BASE_URL?.trim() || "http://127.0.0.1:4173";
const sourceBaseUrl = new URL(configuredBaseUrl);
if (!["http:", "https:"].includes(sourceBaseUrl.protocol)) {
  throw new Error("SOURCE_BASE_URL must use HTTP or HTTPS.");
}

sourceBaseUrl.pathname = sourceBaseUrl.pathname.replace(/\/$/, "") + "/";
const sourceUrl = new URL("dist/ao3.js", sourceBaseUrl).toString();

const manifest = [
  {
    id: "archiveofourown_lnheaven",
    name: "Archive of Our Own (AO3)",
    site: "https://archiveofourown.org/",
    lang: "English",
    version: "0.1.3",
    url: sourceUrl,
    iconUrl: "https://archiveofourown.org/favicon.ico",
  },
];

await mkdir(distributionDirectory, { recursive: true });
await mkdir(manifestDirectory, { recursive: true });
await writeFile(distributionPath, transpiled.outputText);
await writeFile(
  path.join(manifestDirectory, "plugins.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);
await writeFile(
  path.join(manifestDirectory, "plugins.min.json"),
  JSON.stringify(manifest)
);

console.log(`Built ${distributionPath}`);
console.log(
  `Repository URL: ${new URL(".dist/plugins.min.json", sourceBaseUrl)}`
);
