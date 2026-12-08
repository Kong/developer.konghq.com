import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";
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

export type MeshPatches = { v2: string; current: string };

export type WorkerFixtures = {
  apiContext: APIRequestContext;
  skillsIndex: SkillsIndex;
  meshPatches: MeshPatches;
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

  apiContext: [
    async ({ playwright }, use) => {
      const context = await playwright.request.newContext({ baseURL });
      await use(context);
      await context.dispose();
    },
    { scope: "worker" },
  ],

  skillsIndex: [
    async ({ apiContext }, use) => {
      const response = await apiContext.get(INDEX_PATH);
      await expect(response).toBeOK();
      await use((await response.json()) as SkillsIndex);
    },
    { scope: "worker" },
  ],

  meshPatches: [
    async ({ apiContext }, use) => {
      const [v2, current] = await Promise.all(
        ["/mesh/v2/latest_version/", "/mesh/latest_version/"].map(async (path) => {
          const response = await apiContext.get(path);
          await expect(response).toBeOK();
          return (await response.text()).trim();
        }),
      );
      await use({ v2, current });
    },
    { scope: "worker" },
  ],
});
