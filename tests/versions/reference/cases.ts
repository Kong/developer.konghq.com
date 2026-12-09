import { test, expect } from "../../fixtures/index.js";
import { canonicalUrl } from "../../support/canonical.js";

export type ReferencePageCase = {
  title: string;
  path: string;
  robots: string;
  canonical?: string;
  dropdown: string[] | "none";
};

export function describeReferencePages(name: string, cases: ReferencePageCase[]): void {
  test.describe(name, () => {
    for (const { title, path, robots, canonical = path, dropdown } of cases) {
      test(`${path}: ${title}`, async ({ seo, versions }) => {
        await seo.goto(path);

        await expect.soft(seo.robots).toHaveAttribute("content", robots);
        await expect.soft(seo.canonical).toHaveAttribute("href", canonicalUrl(canonical));

        if (dropdown === "none") {
          await expect.soft(versions.anyReleasesDropdown).toHaveCount(0);
        } else {
          await expect.poll(() => versions.releaseDropdownValues()).toEqual(dropdown);
        }
      });
    }
  });
}
