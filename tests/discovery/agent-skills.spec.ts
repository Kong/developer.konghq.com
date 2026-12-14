import { test, expect } from "../fixtures/index.js";
import {
  DIGEST_RULE,
  INDEX_PATH,
  NAME_RULE,
  SCHEMA_URL,
  findEntry,
  frontmatterName,
  readExpectedSkills,
  sha256,
} from "../support/agent-skills.js";
import { readTarGz } from "../support/tar.js";

const expectedSkills = readExpectedSkills();

test.describe("index", () => {
  test("GET returns 200 with application/json", async ({ request }) => {
    const response = await request.get(INDEX_PATH);
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
  });

  test("HEAD returns 200 with application/json", async ({ request }) => {
    const response = await request.head(INDEX_PATH);
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toMatch(/^application\/json/);
  });

  test("declares the v0.2.0 schema", async ({ skillsIndex }) => {
    expect(skillsIndex.$schema).toBe(SCHEMA_URL);
  });

  test("lists exactly the skills in the skills repo", async ({ skillsIndex }) => {
    expect(skillsIndex.skills.map((entry) => entry.name).sort()).toEqual(
      expectedSkills.map((skill) => skill.name),
    );
  });
});

test.describe("skill artifacts", () => {
  for (const skill of expectedSkills) {
    const expectedContentType = skill.type === "skill-md" ? /^text\/markdown/ : /^application\/gzip/;

    test.describe(skill.name, () => {
      test("has a valid index entry", async ({ skillsIndex }) => {
        const entry = findEntry(skillsIndex, skill.name);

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
      });

      test("serves the artifact with the right headers", async ({ request, skillsIndex }) => {
        const { url } = findEntry(skillsIndex, skill.name);

        const head = await request.head(url);
        await expect(head).toBeOK();
        expect(head.headers()["content-type"]).toMatch(expectedContentType);

        const response = await request.get(url);
        await expect(response).toBeOK();
        expect(response.headers()["content-type"]).toMatch(expectedContentType);
        if (skill.type === "archive") {
          expect(response.headers()["content-encoding"]).toBeUndefined();
        }
      });

      test("serves bytes that match the index digest", async ({ request, skillsIndex }) => {
        const entry = findEntry(skillsIndex, skill.name);
        const response = await request.get(entry.url);

        expect(sha256(await response.body())).toBe(entry.digest);
      });

      if (skill.type === "skill-md") {
        test("names the skill in its frontmatter", async ({ request, skillsIndex }) => {
          const entry = findEntry(skillsIndex, skill.name);
          const response = await request.get(entry.url);

          expect(frontmatterName(await response.text())).toBe(entry.name);
        });
      } else {
        test("holds a SKILL.md that names the skill", async ({ request, skillsIndex }) => {
          const entry = findEntry(skillsIndex, skill.name);
          const response = await request.get(entry.url);
          const skillMd = readTarGz(await response.body()).find(
            (tarEntry) => tarEntry.path === "SKILL.md",
          );

          expect(skillMd).toBeDefined();
          expect(frontmatterName(skillMd?.content.toString("utf8") ?? "")).toBe(entry.name);
        });

        test("holds exactly the skill files as regular relative paths", async ({
          request,
          skillsIndex,
        }) => {
          const response = await request.get(findEntry(skillsIndex, skill.name).url);
          const entries = readTarGz(await response.body());

          expect(entries.map((tarEntry) => tarEntry.path).sort()).toEqual([...skill.files].sort());
          for (const tarEntry of entries) {
            expect(tarEntry.path.startsWith("/")).toBe(false);
            expect(tarEntry.path.split("/")).not.toContain("..");
            expect(tarEntry.type).toBe("0");
          }
        });
      }
    });
  }
});
