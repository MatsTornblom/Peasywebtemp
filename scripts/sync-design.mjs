// Copies the shared design (tokens.css, components.css) from the platform repository and records where it came
// from. Usage:  node scripts/sync-design.mjs
// The copy in src/css/design/ is never edited by hand: change the original in ../peasyphone/packages/design.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { FILES, copyDir, hasSource, lockPath, sha, sourceDir } from "./design-files.mjs";

if (!hasSource()) {
  console.error(`Cannot find the design source in ${sourceDir}.\nCheck out Isak2004/peasyphone next to this repository (../peasyphone).`);
  process.exit(1);
}
const git = (...args) => execFileSync("git", ["-C", join(sourceDir, ".."), ...args], { encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const dirty = git("status", "--porcelain", "--", ".") !== "";
if (dirty) console.warn("Warning: packages/design has uncommitted changes. Commit them first, so the copy can be traced.");

mkdirSync(copyDir, { recursive: true });
const files = {};
for (const f of FILES) {
  copyFileSync(join(sourceDir, f), join(copyDir, f));
  files[f] = sha(join(copyDir, f));
}
writeFileSync(lockPath, JSON.stringify({ source: "Isak2004/peasyphone packages/design/src", commit, uncommittedChanges: dirty, files }, null, 2) + "\n");
console.log(`Copied ${FILES.join(", ")} from commit ${commit.slice(0, 7)}${dirty ? " (with uncommitted changes)" : ""}.`);
