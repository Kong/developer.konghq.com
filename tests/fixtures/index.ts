import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";
import { seedAuthStorage, signedInDefaults, type SignedInOptions } from "./signed-in.js";
import { baseURL } from "../support/base-url.js";
import { INDEX_PATH, type SkillsIndex } from "../support/agent-skills.js";
import { ConfigurationMenuComponent } from "../components/configuration-menu.component.js";
import { RegionMarkingComponent } from "../components/region-marking.component.js";
import { SnippetsComponent } from "../components/snippets.component.js";
import { HowToPage } from "../pages/how-to.page.js";
import { PolicyExamplePage } from "../pages/policy-example.page.js";
import { SeoPage } from "../pages/seo.page.js";
import { VersionsPage } from "../pages/versions.page.js";

export { expect };
export { authStorage, seedAuthStorage, signedInDefaults } from "./signed-in.js";
export type { ControlPlane, SignedInOptions } from "./signed-in.js";

export type Fixtures = {
  signedIn: SignedInOptions;
  signedInPage: Page;
  configMenu: ConfigurationMenuComponent;
  howTo: HowToPage;
  policyExample: PolicyExamplePage;
  regions: RegionMarkingComponent;
  seo: SeoPage;
  snippets: SnippetsComponent;
  versions: VersionsPage;
};

export type WorkerFixtures = {
  apiContext: APIRequestContext;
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

  configMenu: async ({ page }, use) => {
    await use(new ConfigurationMenuComponent(page));
  },

  seo: async ({ page }, use) => {
    await use(new SeoPage(page));
  },

  policyExample: async ({ page }, use) => {
    await use(new PolicyExamplePage(page));
  },

  regions: async ({ page }, use) => {
    await use(new RegionMarkingComponent(page));
  },

  snippets: async ({ page }, use) => {
    await use(new SnippetsComponent(page));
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
});
