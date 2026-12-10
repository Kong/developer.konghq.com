import type { Locator, Page } from "@playwright/test";

export type EntityExampleFormat =
  | "deck"
  | "admin-api"
  | "konnect-api"
  | "kic"
  | "terraform"
  | "kongctl";

export type VariableDeclaration = {
  name: string;
  type: string;
};

const POLICY_BLOCK = ".entity-example:has(.select-target):not([data-follow-target])";
const VARIABLE_DECLARATION = /variable "([^"]+)" \{\s*type = (\w+)/g;

export class EntityExampleBlock {
  private readonly visibleTarget: Locator;
  private readonly terraformCopies: Locator;

  constructor(root: Locator) {
    // A block renders one copy of every format panel per target, and only the selected target's
    // copy is visible, so this selects the panel the reader sees.
    this.visibleTarget = root.locator(".entity-example-target-panel:visible");
    this.terraformCopies = root.locator('.entity-example-format-panel[data-format="terraform"]');
  }

  private panel(format: EntityExampleFormat): Locator {
    return this.visibleTarget.locator(`.entity-example-format-panel[data-format="${format}"]`);
  }

  async codeBlocks(format: EntityExampleFormat): Promise<string[]> {
    return this.panel(format).locator("pre code").allTextContents();
  }

  private async declarations(): Promise<VariableDeclaration[]> {
    const texts = await this.terraformCopies.allTextContents();
    const declarations = texts.flatMap((text) =>
      [...text.matchAll(VARIABLE_DECLARATION)].map((match) => ({
        name: match[1] ?? "",
        type: match[2] ?? "",
      })),
    );

    return [...new Map(declarations.map((declaration) => [declaration.name, declaration])).values()];
  }

  async variableTypes(): Promise<Record<string, string>> {
    return Object.fromEntries(
      (await this.declarations()).map((declaration) => [declaration.name, declaration.type]),
    );
  }
}

export class EntityExamplePage {
  readonly policy: EntityExampleBlock;
  private readonly environmentVariables: Locator;

  constructor(private readonly page: Page) {
    this.policy = new EntityExampleBlock(page.locator(POLICY_BLOCK).first());
    this.environmentVariables = page.locator("h3#environment-variables + ul");
  }

  async goto(path: string): Promise<void> {
    await this.page.goto(path);
  }

  async environmentVariableNames(): Promise<string[]> {
    return this.environmentVariables.locator("code").allTextContents();
  }
}
