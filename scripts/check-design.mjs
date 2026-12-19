// Checks the copy of the shared design. Usage:
//   node scripts/check-design.mjs            fails if a file in src/css/design/ differs from design.lock.json
//                                            (it was edited by hand). Runs in every build.
//   node scripts/check-design.mjs --source   also fails if the original in ../peasyphone has moved on
//                                            (then run: node scripts/sync-design.mjs).
import { join } from "node:path";
import { existsSync } from "node:fs";
import { FILES, copyDir, hasSource, readLock, sha, sourceDir } from "./design-files.mjs";

const problems = [];
const lock = readLock();
if (!lock) problems.push("design.lock.json is missing: run node scripts/sync-design.mjs");
for (const f of FILES) {
  const file = join(copyDir, f);
  if (!existsSync(file)) { problems.push(`${f} is missing in src/css/design/`); continue; }
  if (lock && sha(file) !== lock.files[f]) problems.push(`${f} was changed by hand. Change the original in ../peasyphone/packages/design and run node scripts/sync-design.mjs`);
}
if (process.argv.includes("--source")) {
  if (!hasSource()) problems.push(`cannot compare: no design source in ${sourceDir}`);
  else for (const f of FILES) if (lock && sha(join(sourceDir, f)) !== lock.files[f]) problems.push(`${f} in the platform repository differs from the copy: run node scripts/sync-design.mjs`);
}
if (problems.length) {
  console.error("Design check failed:\n- " + problems.join("\n- "));
  process.exit(1);
}
console.log(`Design copy is as recorded${lock ? ` (source commit ${lock.commit.slice(0, 7)})` : ""}.`);
