import { test, expect } from "@playwright/test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readTarGz } from "./helpers/tar.js";

const INDEX_PATH = "/.well-known/agent-skills/index.json";
const SCHEMA_URL = "https://schemas.agentskills.io/discovery/0.2.0/schema.json";
const NAME_RULE = /^(?!-)(?!.*--)[a-z0-9-]{1,64}(?<!-)$/;
const DIGEST_RULE = /^sha256:[0-9a-f]{64}$/;
const PLUGINS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  "../app/.repos/ai-marketplace/plugins",
);

function listFiles(directory, prefix = "") {
  return readdirSync(directory).flatMap((entry) => {
    const relative = prefix ? `${prefix}/${entry}` : entry;
    return statSync(join(directory, entry)).isDirectory()
      ? listFiles(join(directory, entry), relative)
      : [relative];
  });
}

function readExpectedSkills() {
  return readdirSync(PLUGINS_DIR)
    .map((plugin) => join(PLUGINS_DIR, plugin, "skills"))
    .filter((skillsDir) => statSync(skillsDir, { throwIfNoEntry: false })?.isDirectory())
    .flatMap((skillsDir) =>
      readdirSync(skillsDir)
        .filter((name) => statSync(join(skillsDir, name)).isDirectory())
        .map((name) => {
          const files = listFiles(join(skillsDir, name));
          const onlySkillMd = files.length === 1 && files[0] === "SKILL.md";
          return { name, files, type: onlySkillMd ? "skill-md" : "archive" };
        }),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

function frontmatterName(markdown) {
  const block = markdown.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  return block.match(/^name:\s*["']?([^"'\n]+?)["']?\s*$/m)?.[1];
}

const sha256 = (bytes) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;

const expectedSkills = readExpectedSkills();
const archiveSkill = expectedSkills.find((skill) => skill.type === "archive");

async function fetchIndex(request) {
  const response = await request.get(INDEX_PATH);
  expect(response.status()).toBe(200);
  return response.json();
}

test.describe("index", () => {
  test("GET returns 200 with application/json", async ({ request }) => {
    const response = await request.get(INDEX_PATH);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
  });

  test("HEAD returns 200 with application/json", async ({ request }) => {
    const response = await request.head(INDEX_PATH);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
  });

  test("declares the v0.2.0 schema", async ({ request }) => {
    const index = await fetchIndex(request);
    expect(index.$schema).toBe(SCHEMA_URL);
  });

  test("lists exactly the skills in the skills repo", async ({ request }) => {
    const index = await fetchIndex(request);
    expect(index.skills.map((entry) => entry.name).sort()).toEqual(
      expectedSkills.map((skill) => skill.name),
    );
  });
});

test.describe("skill artifacts", () => {
  for (const skill of expectedSkills) {
    test(skill.name, async ({ request }) => {
      const index = await fetchIndex(request);
      const entry = index.skills.find((candidate) => candidate.name === skill.name);
      expect(entry).toBeDefined();

      expect(entry.type).toBe(skill.type);
      expect(entry.name).toMatch(NAME_RULE);
      expect(entry.description.length).toBeGreaterThanOrEqual(1);
      expect(entry.description.length).toBeLessThanOrEqual(1024);
      expect(entry.digest).toMatch(DIGEST_RULE);
      expect(entry.url).toBe(
        skill.type === "skill-md"
          ? `/.well-known/agent-skills/${skill.name}/SKILL.md`
          : `/.well-known/agent-skills/${skill.name}.tar.gz`,
      );

      const expectedContentType = skill.type === "skill-md" ? /^text\/markdown/ : /^application\/gzip/;
      const head = await request.head(entry.url);
      expect(head.status()).toBe(200);
      expect(head.headers()["content-type"]).toMatch(expectedContentType);

      const response = await request.get(entry.url);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toMatch(expectedContentType);
      if (skill.type === "archive") {
        expect(response.headers()["content-encoding"]).toBeUndefined();
      }

      const body = await response.body();
      expect(sha256(body)).toBe(entry.digest);

      if (skill.type === "skill-md") {
        expect(frontmatterName(body.toString("utf8"))).toBe(entry.name);
        return;
      }

      const entries = readTarGz(body);
      const skillMd = entries.find((tarEntry) => tarEntry.path === "SKILL.md");
      expect(skillMd).toBeDefined();
      expect(frontmatterName(skillMd.content.toString("utf8"))).toBe(entry.name);
      expect(entries.map((tarEntry) => tarEntry.path).sort()).toEqual([...skill.files].sort());
      for (const tarEntry of entries) {
        expect(tarEntry.path.startsWith("/")).toBe(false);
        expect(tarEntry.path.split("/")).not.toContain("..");
        expect(tarEntry.type).toBe("0");
      }
    });
  }
});

test.describe("unknown artifacts", () => {
  test("the v0.1.0 index returns 404", async ({ request }) => {
    const response = await request.get("/.well-known/skills/index.json");
    expect(response.status()).toBe(404);
  });

  test("an unknown skill returns 404", async ({ request }) => {
    const response = await request.get("/.well-known/agent-skills/does-not-exist/SKILL.md");
    expect(response.status()).toBe(404);
  });

  test("an unknown archive returns 404", async ({ request }) => {
    const response = await request.get("/.well-known/agent-skills/does-not-exist.tar.gz");
    expect(response.status()).toBe(404);
  });

  test("a supporting file of an archive skill returns 404", async ({ request }) => {
    const supportingFile = archiveSkill.files.find((file) => file !== "SKILL.md");
    const response = await request.get(
      `/.well-known/agent-skills/${archiveSkill.name}/${supportingFile}`,
    );
    expect(response.status()).toBe(404);
  });
});
