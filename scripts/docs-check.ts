import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

// DEV_NOTE: `pnpm docs:check` (pre-commit and CI). Stale docs mislead an AI more than missing ones, so this fails when
// a rule doc names a repo path or a pnpm script that doesn't exist, or when docs/decisions.md is out of order.
const ROOT = path.resolve(import.meta.dirname, "..");
const DOCS = ["CLAUDE.md", "README.md", "docs/ux.md", "docs/decisions.md"];
const REPO_PATH = /^(apps|packages|docs|scripts|llm-context|\.github)\/[^\s<>*$]*$/;
// Gitignored: on a developer's machine, never on a fresh checkout
const LOCAL_ONLY = [".env", ".dev.vars"];
const PNPM_BUILT_INS = ["install", "add", "exec", "dlx"];

const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

function codeIn(text: string): string[] {
  const fenced = [...text.matchAll(/^```\w*\n([\s\S]*?)^```/gm)].flatMap((m) => m[1].split("\n"));
  const inline = [...text.replace(/^```[\s\S]*?^```/gm, "").matchAll(/`([^`\n]+)`/g)];
  return [...fenced, ...inline.map((m) => m[1])];
}

function scriptsByPackage(): Map<string, Set<string>> {
  const files = ["apps", "packages"].flatMap((group) =>
    readdirSync(path.join(ROOT, group)).map((dir) => path.join(group, dir, "package.json")),
  );
  const found = new Map<string, Set<string>>();
  for (const file of ["package.json", ...files]) {
    if (!existsSync(path.join(ROOT, file))) continue;
    const { name, scripts } = JSON.parse(read(file)) as { name: string; scripts?: object };
    found.set(file === "package.json" ? "" : name, new Set(Object.keys(scripts ?? {})));
  }
  return found;
}

function docProblems(): string[] {
  const scripts = scriptsByPackage();
  const problems: string[] = [];
  for (const doc of DOCS) {
    for (const code of codeIn(read(doc))) {
      const isMissing = REPO_PATH.test(code) && !existsSync(path.join(ROOT, code));
      if (isMissing && !LOCAL_ONLY.includes(path.basename(code))) {
        problems.push(`${doc} names ${code}, which doesn't exist`);
      }
      const command = code.match(/\bpnpm (?:--filter (\S+) )?([a-z][\w:-]*)/);
      if (!command || PNPM_BUILT_INS.includes(command[2])) continue;
      if (!scripts.get(command[1] ?? "")?.has(command[2])) {
        problems.push(`${doc} runs \`${command[0]}\`, which isn't a script`);
      }
    }
  }
  return problems;
}

function decisionProblems(): string[] {
  const headings = [...read("docs/decisions.md").matchAll(/^## (.*)$/gm)].map((m) => m[1]);
  return headings.flatMap((heading, index) => {
    const id = String(index + 1).padStart(4, "0");
    const status = heading.match(/^(\d{4}) .+ \((?:Accepted|Superseded by (\d{4}))\)$/);
    if (!status || status[1] !== id) {
      return [`docs/decisions.md: expected "${id} <title> (Accepted)", found "${heading}"`];
    }
    const later = Number(status[2] ?? headings.length);
    return later < index + 1 || later > headings.length || status[2] === id
      ? [`docs/decisions.md: ${id} is superseded by ${status[2]}, which isn't a later entry`]
      : [];
  });
}

const problems = [...docProblems(), ...decisionProblems()];
if (problems.length > 0) {
  process.stderr.write(`docs:check failed:\n${problems.map((p) => `- ${p}`).join("\n")}\n`);
  process.exit(1);
}
process.stdout.write("docs: ok\n");
