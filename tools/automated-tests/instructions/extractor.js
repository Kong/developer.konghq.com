import { chromium } from "playwright";
import fs from "fs/promises";
import path from "path";
import { dump } from "js-yaml";
import { visitedOrigins } from "../dev-server-target.js";

import { prependProxyIpExport } from "./proxy-ip.js";
import { parseRetryCount } from "./retry.js";

class NonFirstSeriesPageError extends Error {}

async function copyFromClipboard(page) {
  return await page.evaluate(() => navigator.clipboard.readText());
}

async function revealHiddenTabPanel(elem) {
  // Content inside an inactive {% navtab %} panel is hidden via a "hidden"
  // class until its tab is clicked, so Playwright's isVisible() reports
  // false even though the instruction should still be extracted.
  const panel = elem.locator("xpath=ancestor::*[@role='tabpanel'][1]");

  if ((await panel.count()) === 0) {
    return;
  }

  const isHidden = await panel.evaluate((el) => el.classList.contains("hidden"));
  if (!isHidden) {
    return;
  }

  const panelId = await panel.getAttribute("data-id");
  // Use elem.page() rather than a passed-in page/locator, since callers
  // (e.g. extractPrereqsBlocks) sometimes scope their "page" param to a
  // subtree that doesn't contain the tab's trigger button.
  await elem.page().locator(`[aria-controls="${panelId}"]`).click();
}

async function extractPrereqsBlocks(page) {
  // We extract instructions from codeblocks that have data-test-prereq='block'.
  // As an alternative, the prereq (accordion-item) could have the data-test-prereqs set,
  // and we could extract all the codeblocks it contains.
  const instructions = [];
  const blocks = await page.locator("[data-test-prereq]").all();

  for (const elem of blocks) {
    await revealHiddenTabPanel(elem);
    if (await elem.isVisible()) {
      const instruction = await elem.getAttribute("data-test-prereq");

      if (instruction === "block") {
        const copy = await elem.locator(".copy-action");
        await copy.click();

        const copiedText = await copyFromClipboard(page);
        instructions.push(copiedText);
      } else {
        try {
          const json = JSON.parse(instruction);
          instructions.push(json);
        } catch (error) {
          console.error(
            "There was an error parsing the prereq instruction:",
            error,
          );
        }
      }
    }
  }
  return instructions;
}

async function extractPrereqs(page, platform) {
  const blocks = [];
  // Handle the accordion gracefully, we need to click on each item (visible ones only).
  let prerequisites = await page
    .locator('[data-test-id="prereqs"] > *')
    .all();

  // Filter prerequisites by data-deployment-topology == platform or attribute not set
  prerequisites = await Promise.all(prerequisites.map(async (prereq) => {
    const topology = await prereq.getAttribute("data-deployment-topology");
    return (topology === platform || topology === null) ? prereq : null;
  })).then(results => results.filter(p => p !== null));


  for (const i in prerequisites) {
    const prereq = prerequisites[i];
    if (await prereq.isVisible()) {
      const trigger = prereq.locator(".accordion-trigger");
      // Only click items that are actually closed. The children of the
      // prereqs container include hidden test-marker divs, so the first
      // *accordion* item can sit at any container index: clicking its
      // trigger by index alone would toggle the default-open item closed.
      const expanded = await prereq.getAttribute("aria-expanded");
      if (i >= 1 && expanded !== "true") {
        await trigger.click();
      }
      await revealAccordionPanels(prereq);

      const extractedBlocks = await extractPrereqsBlocks(prereq);
      blocks.push(...extractedBlocks);
    }
  }

  return { blocks };
}

// The accordion binds its click handler on DOMContentLoaded, but pages are
// loaded with waitUntil: "domcontentloaded" and clicked immediately, so the
// handler may not be bound yet when the trigger click lands. A click on an
// unbound trigger leaves the panel hidden, and every [data-test-prereq] block
// inside is then silently skipped — the generated instruction file loses the
// how-to's prerequisite commands (e.g. the Kafka compose stack), which only
// surfaces later as a test failing on a missing docker network. Reveal the
// item's panels directly instead of trusting the click.
async function revealAccordionPanels(item) {
  await item
    .locator(".accordion-panel")
    .evaluateAll((panels) =>
      panels.forEach((panel) => {
        panel.classList.remove("hidden");
        panel.hidden = false;
      }),
    );
}

async function extractCleanupBlocks(elem) {
  const instructions = [];
  const blocks = await elem.locator("[data-test-cleanup]").all();

  for (const block of blocks) {
    await revealHiddenTabPanel(block);
    if (await block.isVisible()) {
      const instruction = await block.getAttribute("data-test-cleanup");

      if (instruction === "block") {
        const copy = await block.locator(".copy-action");
        await copy.click();

        const copiedText = await copyFromClipboard(block);
        instructions.push(copiedText);
      } else {
        try {
          const json = JSON.parse(instruction);
          instructions.push(json);
        } catch (error) {
          console.error(
            "There was an error parsing the cleanup instruction:",
            error,
          );
        }
      }
    }
  }
  return instructions;
}

async function extractCleanup(page) {
  // Like extractPrereqs, cleanup items live in an accordion where only the
  // first item is open by default (see data-default="0" in
  // components/cleanup.html), so later items must be clicked open before
  // their [data-test-cleanup] blocks become visible.
  const instructions = [];
  const items = await page.locator('[data-test-id="cleanup"] > *').all();

  for (const i in items) {
    const item = items[i];
    if (await item.isVisible()) {
      const trigger = item.locator(".accordion-trigger");
      if (i >= 1) {
        await trigger.click();
      }
      await revealAccordionPanels(item);

      const extractedBlocks = await extractCleanupBlocks(item);
      instructions.push(...extractedBlocks);
    }
  }

  return instructions;
}

async function extractSetup(page) {
  // Fetch all elements that have data-test-setup and copy its value.
  const instructions = [];

  const elem = await page
    .locator(
      ".prerequisites > [data-deployment-topology][data-test-setup]:not(.hidden),.prerequisites > :not(.hidden) [data-test-setup]",
    )
    .first();
  const instruction = await elem.getAttribute("data-test-setup");

  try {
    const json = JSON.parse(instruction);
    instructions.push(json);
  } catch (error) {
    // Not a json, for products/platforms that don't have versions.
    instructions.push(instruction);
  }

  return instructions;
}

async function extractSteps(page, config, product) {
  const instructions = [];
  const steps = await page.locator("[data-test-step]").all();

  for (const elem of steps) {
    // Blocks inside the FAQ section are examples for readers, not test steps:
    // their variables are absent from the test environment.
    if (await elem.evaluate((el) => el.closest("#faqs") !== null)) {
      continue;
    }

    await revealHiddenTabPanel(elem);
    if (await elem.isVisible()) {
      let step;
      if (config.extractInstructionsAs && config.extractInstructionsAs !== "default") {
        step = config.extractInstructionsAs;
      } else {
        step = await elem.evaluate((el) => el.dataset.testStep);
      }

      if (step === "block") {
        // copy code block
        const copy = await elem.locator(".copy-action");
        await copy.click();

        let copiedText = await copyFromClipboard(page);

        copiedText = prependProxyIpExport(copiedText, product);

        const retryCount = await elem.getAttribute("data-test-retry-count");
        const retry = parseRetryCount(retryCount);
        if (retry !== null) {
          // The runner (retry.js) repeats the command with exponential
          // backoff, so readers see only the plain fence on the page.
          instructions.push({ command: copiedText, retry_count: retry });
        } else if (retryCount !== null) {
          console.error(
            `Warning: invalid data-test-retry-count "${retryCount}" on a step; extracting it without retries.`,
          );
          instructions.push(copiedText);
        } else {
          instructions.push(copiedText);
        }
      } else {
        // validation-type step
        const parsedInstruction = JSON.parse(step);

        instructions.push(parsedInstruction);
      }
    }
  }
  return instructions;
}

export function deriveProduct(setup, products) {
  // The setup config tells us the product:
  // - Object like {"gateway": "3.9"} -> product is the key (e.g., "gateway")
  // - String like "operator" -> product is the string itself
  // - String like "konnect" -> product must be derived from the products list
  if (!Array.isArray(setup) || setup.length === 0) {
    throw new Error("deriveProduct: 'setup' must be a non-empty array.");
  }

  const setupEntry = setup[0];

  if (setupEntry == null) {
    // This can happen if data-test-setup is missing and JSON.parse(null) was used.
    throw new Error(
      "deriveProduct: 'setup[0]' is null or undefined. Ensure data-test-setup is present and valid.",
    );
  }

  if (typeof setupEntry === "object") {
    // e.g., {"gateway": "3.9"} -> "gateway"
    const keys = Object.keys(setupEntry);
    if (keys.length === 0) {
      throw new Error(
        "deriveProduct: 'setup[0]' object must have at least one key.",
      );
    }
    return keys[0];
  }

  if (typeof setupEntry !== "string") {
    throw new Error(
      `deriveProduct: Unsupported type for 'setup[0]': ${typeof setupEntry}. Expected object or string.`,
    );
  }
  // String value
  if (setupEntry === "konnect") {
    // For konnect, determine the product from the products list. A recognised
    // product wins, so a Mesh page never derives as Gateway: the instruction
    // file is named after the product, and a wrong name selects a Gateway
    // runtime that reports a pass against the wrong data plane.
    // Special case for ai-gateway v1
    if (products.includes("ai-gateway") && products.includes("gateway")) {
      return "gateway";
    } else if (products.includes("ai-gateway")) {
      return "ai-gateway";
    } else if (products.includes("event-gateway")) {
      return "event-gateway";
    } else if (products.includes("mesh")) {
      return "mesh";
    } else if (products.includes("operator")) {
      return "operator";
    }
    // No known product in the list. Name the file after what the page
    // declares rather than falling back to Gateway, which would run the page
    // against the wrong runtime and still report a pass.
    return products[0] ?? "gateway";
  }
  // e.g., "operator"
  return setupEntry;
}

async function selectPlatform(page, platform) {
  const toggleSwitch = page.locator("aside .switch__slider");

  if ((await toggleSwitch.count()) > 0) {
    const option = page.locator(`aside .switch input[value="${platform}"]`);
    if (!(await option.isChecked())) {
      await toggleSwitch.click();
    }
    await option.check();
  }
}

async function writeInstructionsToFile(url, config, platform, product, instructions) {
  const instructionsFile = path.join(
    config.instructionsDir,
    url.pathname,
    platform,
    `${product}.yaml`,
  );
  const instructionsDir = path.dirname(instructionsFile);
  await fs.mkdir(instructionsDir, { recursive: true });

  await fs.writeFile(instructionsFile, dump(instructions), "utf-8");

  return instructionsFile;
}

export async function extractInstructionsFromURL(uri, config, context) {
  const url = new URL(uri);
  let timeout = 0;
  const page = await context.newPage();

  try {
    console.log(`Extracting instructions from: ${url}`);
    await page.goto(url.toString(), { waitUntil: "domcontentloaded" });

    if ((await page.locator("[data-test-series-prev]").count()) > 0) {
      throw new NonFirstSeriesPageError(
        `${url} is not the first page of its series. Target the series' first how-to instead.`
      );
    }

    const productsString = await page
      .locator("[data-test-products]")
      .getAttribute("data-test-products");

    const products = productsString
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item !== "");

    let worksOn = await page
      .locator('meta[name="algolia:works_on"]')
      .getAttribute("content");

    const platforms = worksOn.split(",").sort();

    // Fetch product specific config. The first product is always the main one
    const productConfig = config.products[products[0]] || {};

    // Tracks whether `page` is currently on the series' first page (`url`).
    // It starts there (the goto above), but a previous platform's series
    // walk (below) leaves it on the series' last page, so later platforms
    // need to navigate back before extracting.
    let pageIsAtSeriesStart = true;

    for (const platform of platforms) {
      if (!pageIsAtSeriesStart) {
        await page.goto(url.toString(), { waitUntil: "domcontentloaded" });
        pageIsAtSeriesStart = true;
      }
      await selectPlatform(page, platform);

      const title = await page.locator("h1").textContent();
      const howToUrl = `${config.productionUrl}${url.pathname}`;

      const name = `[${title}](${howToUrl}) [${platform}]`;
      const setup = await extractSetup(page);
      const product = deriveProduct(setup, products);
      const prereqs = await extractPrereqs(page, platform);
      const steps = await extractSteps(page, productConfig, product);
      const cleanup = await extractCleanup(page);

      while ((await page.locator("[data-test-series-next]").count()) > 0) {
        await page.locator("[data-test-series-next]").click();
        await page.waitForLoadState("domcontentloaded");
        pageIsAtSeriesStart = false;
        // The platform toggle persists across page loads via localStorage
        // (see ToggleSwitchManager), but we reassert it explicitly here so
        // extraction doesn't depend on that persistence working as expected.
        await selectPlatform(page, platform);

        // data-test-setup is intentionally not read on series continuation pages: the
        // series' setup/product/version come from the first page only.
        const continuationPrereqs = await extractPrereqs(page, platform);
        steps.push(...continuationPrereqs.blocks);
        steps.push(...(await extractSteps(page, productConfig, product)));
        cleanup.push(...(await extractCleanup(page)));
      }

      const instructionsFile = await writeInstructionsToFile(
        url,
        config,
        platform,
        product,
        {
          name,
          setup,
          products,
          prereqs,
          steps,
          cleanup,
        },
      );

      console.log(
        `  Instructions extracted successfully to ${instructionsFile}`,
      );

      // On some machines, we need to wait before extracting the instructions
      if (process.env.AUTOMATED_TESTS_EXTRACTION_TIMEOUT) {
        timeout = parseInt(process.env.AUTOMATED_TESTS_EXTRACTION_TIMEOUT, 10);
      }
      const promise = new Promise((resolve) => {
        setTimeout(() => {
          resolve();
        }, timeout);
      });
      await promise;
    }
  } catch (error) {
    if (error instanceof NonFirstSeriesPageError) {
      throw error;
    }
    console.error("There was an error extracting the instructions:", error);
  } finally {
    await page.close();
  }
}

export async function generateInstructionFiles(
  urlsToTest,
  config,
  { haltOnSeriesError = true } = {},
) {
  // Computed before the browser launches, so a malformed --urls value
  // fails before any browser work.
  const origins = visitedOrigins(urlsToTest);

  const browser = await chromium.launch({
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--enable-clipboard",
      "--disable-web-security",
      "--disable-features=VizDisplayCompositor",
    ],
  });

  try {
    const context = await browser.newContext();
    for (const origin of origins) {
      await context.grantPermissions(
        ["clipboard-read", "clipboard-write"],
        { origin },
      );
    }

    for (const uri of urlsToTest) {
      try {
        await extractInstructionsFromURL(uri, config, context);
      } catch (error) {
        if (error instanceof NonFirstSeriesPageError && !haltOnSeriesError) {
          console.error(error.message);
          continue;
        }
        throw error;
      }
    }
  } finally {
    browser.close();
  }
}
