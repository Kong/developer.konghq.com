import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";
import { seedAuthStorage, signedInDefaults, type SignedInOptions } from "./signed-in.js";
import { baseURL } from "../support/base-url.js";
import { INDEX_PATH, type SkillsIndex } from "../support/agent-skills.js";
import { MANIFEST_PATH, type ArdManifest } from "../support/ard.js";
import { ArdPage } from "../pages/ard.page.js";
import { EntityExamplePage } from "../pages/entity-example.page.js";
import { HowToPage } from "../pages/how-to.page.js";
import { SeoPage } from "../pages/seo.page.js";
import { SnippetPage } from "../pages/snippet.page.js";
import { VersionsPage } from "../pages/versions.page.js";

export { expect };
export { authStorage, seedAuthStorage, signedInDefaults } from "./signed-in.js";
export type { ControlPlane, SignedInOptions } from "./signed-in.js";

export type Fixtures = {
  signedIn: SignedInOptions;
  signedInPage: Page;
  ard: ArdPage;
  entityExample: EntityExamplePage;
  howTo: HowToPage;
  seo: SeoPage;
  snippets: SnippetPage;
  versions: VersionsPage;
};

export type WorkerFixtures = {
  apiContext: APIRequestContext;
  skillsIndex: SkillsIndex;
  ardManifest: ArdManifest;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  signedIn: [signedInDefaults, { option: true }],

  signedInPage: async ({ page, signedIn }, use) => {
    await seedAuthStorage(page, signedIn);
    await use(page);
  },

  ard: async ({ page }, use) => {
    await use(new ArdPage(page));
  },

  entityExample: async ({ page }, use) => {
    await use(new EntityExamplePage(page));
  },

  howTo: async ({ page }, use) => {
    await use(new HowToPage(page));
  },

  seo: async ({ page }, use) => {
    await use(new SeoPage(page));
  },

  snippets: async ({ page }, use) => {
    await use(new SnippetPage(page));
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

  ardManifest: [
    async ({ apiContext }, use) => {
      const response = await apiContext.get(MANIFEST_PATH);
      await expect(response).toBeOK();
      await use((await response.json()) as ArdManifest);
    },
    { scope: "worker" },
  ],
});
