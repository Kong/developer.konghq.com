import { test as base, expect, type APIRequestContext, type Page } from "@playwright/test";
import { seedAuthStorage, signedInDefaults, type SignedInOptions } from "./signed-in.js";
import { baseURL } from "../support/base-url.js";
import { INDEX_PATH, type SkillsIndex } from "../support/agent-skills.js";
import { MANIFEST_PATH, type ArdManifest } from "../support/ard.js";
import { ArdPage } from "../pages/ard.page.js";
import { ConfigurationMenuComponent } from "../components/configuration-menu.component.js";
import { EntityExamplePage } from "../pages/entity-example.page.js";
import { RegionMarkingComponent } from "../components/region-marking.component.js";
import { SnippetsComponent } from "../components/snippets.component.js";
import { HowToPage } from "../pages/how-to.page.js";
import { PolicyExamplePage } from "../pages/policy-example.page.js";
import { SeoPage } from "../pages/seo.page.js";
import { VersionsPage } from "../pages/versions.page.js";

export { expect };
export { authStorage, seedAuthStorage, signedInDefaults } from "./signed-in.js";
export type { ControlPlane, SignedInOptions } from "./signed-in.js";

const thirdPartyOverlays =
  /api\.consentjs\.datagrail\.io|assets\.adobedtm\.com|adobedc\.demdex\.net|data\.adobedc\.net/;

export type Fixtures = {
  blockThirdPartyOverlays: void;
  signedIn: SignedInOptions;
  signedInPage: Page;
  ard: ArdPage;
  configMenu: ConfigurationMenuComponent;
  entityExample: EntityExamplePage;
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
  ardManifest: ArdManifest;
};

export const test = base.extend<Fixtures, WorkerFixtures>({
  blockThirdPartyOverlays: [
    async ({ page }, use) => {
      await page.route(thirdPartyOverlays, (route) => route.abort());
      await use();
    },
    { auto: true },
  ],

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

  ardManifest: [
    async ({ apiContext }, use) => {
      const response = await apiContext.get(MANIFEST_PATH);
      await expect(response).toBeOK();
      await use((await response.json()) as ArdManifest);
    },
    { scope: "worker" },
  ],
});
