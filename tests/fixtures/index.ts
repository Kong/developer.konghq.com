import { test as base, expect, type Page } from "@playwright/test";
import { seedAuthStorage, signedInDefaults, type SignedInOptions } from "./signed-in.js";
import { baseURL } from "../support/base-url.js";
import { INDEX_PATH, type SkillsIndex } from "../support/agent-skills.js";
import { HowToPage } from "../pages/how-to.page.js";
import { SeoPage } from "../pages/seo.page.js";
import { VersionsPage } from "../pages/versions.page.js";

export { expect };
export { authStorage, seedAuthStorage, signedInDefaults } from "./signed-in.js";
export type { ControlPlane, SignedInOptions } from "./signed-in.js";

export type Fixtures = {
  signedIn: SignedInOptions;
  signedInPage: Page;
  howTo: HowToPage;
  seo: SeoPage;
  versions: VersionsPage;
};

export type WorkerFixtures = {
  skillsIndex: SkillsIndex;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  signedIn: [signedInDefaults, { option: true }],

  signedInPage: async ({ page, signedIn }, use) => {
    await seedAuthStorage(page, signedIn);
    await use(page);
  },

  howTo: async ({ page }, use) => {
    await use(new HowToPage(page));
  },

  seo: async ({ page }, use) => {
    await use(new SeoPage(page));
  },

  versions: async ({ page }, use) => {
    await use(new VersionsPage(page));
  },

  skillsIndex: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext({ baseURL });
      const response = await context.get(INDEX_PATH);
      await expect(response).toBeOK();
      await use((await response.json()) as SkillsIndex);
      await context.dispose();
    },
    { scope: "worker" },
  ],
});
