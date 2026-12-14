import { createHash } from "node:crypto";
import { readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const INDEX_PATH = "/.well-known/agent-skills/index.json";
export const SCHEMA_URL = "https://schemas.agentskills.io/discovery/0.2.0/schema.json";
export const NAME_RULE = /^(?!-)(?!.*--)[a-z0-9-]{1,64}(?<!-)$/;
export const DIGEST_RULE = /^sha256:[0-9a-f]{64}$/;

const PLUGINS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../app/.repos/ai-marketplace/plugins",
);

export type SkillType = "skill-md" | "archive";

export type ExpectedSkill = {
  name: string;
  files: string[];
  type: SkillType;
};

export type IndexEntry = {
  name: string;
  type: string;
  description: string;
  digest: string;
  url: string;
};

export type SkillsIndex = {
  $schema: string;
  skills: IndexEntry[];
};

function listFiles(directory: string, prefix = ""): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry}` : entry;
    return statSync(join(directory, entry)).isDirectory()
      ? listFiles(join(directory, entry), relative)
      : [relative];
  });
}

export function readExpectedSkills(): ExpectedSkill[] {
  return readdirSync(PLUGINS_DIR)
    .map((plugin) => join(PLUGINS_DIR, plugin, "skills"))
    .filter((skillsDir) => statSync(skillsDir, { throwIfNoEntry: false })?.isDirectory())
    .flatMap((skillsDir) =>
      readdirSync(skillsDir)
        .filter((name) => statSync(join(skillsDir, name)).isDirectory())
        .map((name): ExpectedSkill => {
          const files = listFiles(join(skillsDir, name));
          const onlySkillMd = files.length === 1 && files[0] === "SKILL.md";
          return { name, files, type: onlySkillMd ? "skill-md" : "archive" };
        }),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function findEntry(index: SkillsIndex, name: string): IndexEntry {
  const entry = index.skills.find((candidate) => candidate.name === name);
  if (!entry) throw new Error(`"${name}" is missing from the skills index`);
  return entry;
}

export function frontmatterName(markdown: string): string | undefined {
  const block = markdown.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  return block.match(/^name:\s*["']?([^"'\n]+?)["']?\s*$/m)?.[1];
}

export function sha256(bytes: Buffer): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}
