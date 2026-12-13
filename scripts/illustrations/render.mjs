import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { renderSorter } from "./sorter.mjs";
import { renderLayout } from "./layout.mjs";
import { renderSubjects } from "./subjects.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const {
  values: { check, schematic, only },
} = parseArgs({
  options: {
    check: { type: "boolean" },
    schematic: { type: "string" },
    only: { type: "string", default: "all" },
  },
});
if (!["all", "sorter", "subjects", "layout", "lettering"].includes(only)) {
  throw new Error("Expected --only sorter, --only subjects, --only layout or --only lettering");
}

function python(script, ...args) {
  const file = join(here, script);
  const command = process.env.PYTHON || "uv";
  const flags = process.env.PYTHON ? [] : ["run", "--script"];
  return execFileSync(command, [...flags, file, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

const temp = await mkdtemp(join(tmpdir(), "catalog-art-"));
async function folder(path) {
  const dir = join(temp, path);
  await mkdir(dir, { recursive: true });
  return dir;
}
try {
  if (only === "all" || only === "lettering") {
    const fonts = await folder("app/fonts");
    python("lettering.py", join(fonts, "catalog-lettering.woff2"));
  }
  if (only === "all" || only === "sorter") {
    const source = schematic ? [resolve(schematic)] : [];
    const model = JSON.parse(python("schematic.py", ...source));
    const geometry = await renderSorter(await folder("public/mf005"), model);
    await writeFile(
      join(await folder("components/home"), "plates.json"),
      JSON.stringify(geometry, null, 2) + "\n",
    );
  }
  if (only === "all" || only === "subjects") {
    await renderSubjects(await folder("public/subjects"));
  }

  if (only === "all" || only === "layout") {
    await renderLayout(await folder("public/world"));
  }

  // Never modify tracked assets in check mode. Generate all requested files
  // successfully before touching the website.
  let changes = 0;
  const entries = await readdir(temp, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter((e) => e.isFile())) {
    const source = join(entry.parentPath, entry.name);
    const relative = source.slice(temp.length + 1);
    const destination = join(root, relative);
    const bytes = await readFile(source);
    const old = await readFile(destination).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (old?.equals(bytes)) continue;
    changes++;
    console.log(check ? "Different" : "Writing", relative);
    if (!check) {
      await mkdir(dirname(destination), { recursive: true });
      await writeFile(destination, bytes);
    }
  }
  if (check && changes) process.exitCode = 1;
  console.log(`${entries.filter((e) => e.isFile()).length} outputs, ${changes} changes`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
