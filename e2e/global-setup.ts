import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const userData = join(import.meta.dirname, "..", "data");

function snapshot(): string {
  if (!existsSync(userData)) return "";
  return readdirSync(userData, { recursive: true, encoding: "utf8" })
    .filter((name) => !name.endsWith(".DS_Store"))
    .sort()
    .map((name) => {
      const { size, mtimeMs } = statSync(join(userData, name));
      return `${name} ${size} ${mtimeMs}`;
    })
    .join("\n");
}

/** Fails the run when a test started Claude or touched my own data folder. */
export default function globalSetup() {
  const before = snapshot();
  return () => {
    const claudeCalled = existsSync(join(process.env.QUARRY_DATA_DIR!, "claude-was-called"));
    rmSync(process.env.QUARRY_DATA_DIR!, { recursive: true, force: true });
    if (claudeCalled) throw new Error("The tests started Claude.");
    if (snapshot() !== before) throw new Error("The tests changed the data/ folder of the repository.");
  };
}
