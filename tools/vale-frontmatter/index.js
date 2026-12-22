import fs from "fs/promises";
import { glob } from "tinyglobby";
import matter from "@11ty/gray-matter";
import path from "path";
import { fileURLToPath } from "url";

async function pathExists(path) {
  try {
    await fs.access(path);
    return true;
  } catch (e) {
    return false;
  }
}

async function prepareMarkdownFilesForVale() {
  const filesParam = process.argv.slice(2)[0] || "app/**/*.md";
  let pattern;

  if (await pathExists(path.resolve("../../", filesParam))) {
    pattern = [`${filesParam}/**/*.md`];
  } else {
    try {
      pattern = JSON.parse(filesParam);
    } catch (e) {
      console.log("Invalid path, defaulting to app/**/*.md");
      pattern = ["app/**/*.md"];
    }
  }
  let files = await glob(pattern, { cwd: "../../" });

  const frontmatterKeys = await fs.readFile(
    `../../.github/styles/frontmatter/Keys.txt`,
    "utf-8"
  );

  const frontmatterDictionary = await fs.readFile(
    `../../.github/styles/frontmatter/Dictionary.txt`,
    "utf-8"
  );

  const keys = frontmatterKeys
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const frontmatterExceptions = frontmatterDictionary
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  for (const path of files) {
    console.log(`Processing: ${path}`);
    const contents = await fs.readFile(`../../${path}`, "utf-8");
    if (contents) {
      const parsed = matter(contents);
      let frontmatter = parsed.matter;

      if (frontmatter) {
        for (const key of keys) {
          const keyRegex = new RegExp(`^\\s*${key}:.*$`, "gm");

          frontmatter = frontmatter.replace(keyRegex, "");
        }

        for (const word of frontmatterExceptions) {
          frontmatter = frontmatter.replaceAll(word, "");
        }

        // Remove comments
        frontmatter = frontmatter.replaceAll(new RegExp("^#.*$", "gm"), "");

        await fs.writeFile(`../../${path}`, frontmatter, "utf-8");
      }
    }
    console.log("Done.");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    prepareMarkdownFilesForVale();
  } catch (e) {
    console.log(e);
  }
}

export default prepareMarkdownFilesForVale;
