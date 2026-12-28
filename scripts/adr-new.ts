import { appendFileSync, readFileSync } from "node:fs";
import path from "node:path";

// DEV_NOTE: `pnpm adr:new "The decision as a sentence"` appends the next entry to docs/decisions.md
const DECISIONS = path.resolve(import.meta.dirname, "../docs/decisions.md");
const title = process.argv.slice(2).join(" ").trim();
if (title === "") {
  process.stderr.write('Usage: pnpm adr:new "The decision as a sentence"\n');
  process.exit(1);
}

const count = [...readFileSync(DECISIONS, "utf8").matchAll(/^## \d{4} /gm)].length;
const id = String(count + 1).padStart(4, "0");
appendFileSync(DECISIONS, `\n## ${id} ${title} (Accepted)\n\n- <what we do>\n- Why: <one line>\n`);
process.stdout.write(`${id} added to docs/decisions.md. Fill in its lines.\n`);
