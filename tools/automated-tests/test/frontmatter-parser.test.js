import test from "node:test";
import assert from "node:assert/strict";
import matter from "@11ty/gray-matter";

const DOC = "---\ntitle: Duplicate page\npublished: false\n---\n\nBody text.\n";
const MALFORMED = "---\ntitle: x\nitems: [1, 2\n---\nbody\n";

test("a repeated identical input keeps its raw frontmatter block", () => {
  const first = matter(DOC);
  const second = matter(DOC);

  assert.equal(second.matter, first.matter);
  assert.deepEqual(second.data, first.data);
  assert.equal(second.content, first.content);
});

test("malformed YAML throws on every call, not only the first", () => {
  assert.throws(() => matter(MALFORMED));
  assert.throws(() => matter(MALFORMED));
});
