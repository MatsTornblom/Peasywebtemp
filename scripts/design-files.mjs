// Shared by sync-design.mjs and check-design.mjs.
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const FILES = ["tokens.css", "components.css"];
export const copyDir = join(root, "src", "css", "design");
export const lockPath = join(root, "design.lock.json");
// The original lives in the platform repository, normally checked out next to this one.
export const sourceDir = join(root, "..", "peasyphone", "packages", "design", "src");

// Line endings are ignored: Git on Windows may check the files out with CRLF.
export const sha = (file) => createHash("sha256").update(readFileSync(file, "utf8").replace(/\r\n/g, "\n")).digest("hex");
export const hasSource = () => FILES.every((f) => existsSync(join(sourceDir, f)));
export const readLock = () => (existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : null);
