import type { Page } from "@playwright/test";

export type ControlPlane = { id: string; name: string };

export type SignedInOptions = {
  sub: string;
  email: string;
  preferredName: string;
  organizationName: string;
  controlPlanes: ControlPlane[];
  activeControlPlaneId: string | null;
};

export const signedInDefaults: SignedInOptions = {
  sub: "user-123",
  email: "ada@example.com",
  preferredName: "Ada Lovelace",
  organizationName: "Kong",
  controlPlanes: [],
  activeControlPlaneId: null,
};

const TOKEN_STORAGE_KEY = "oidc_id_token";
const PREFERRED_NAME_STORAGE_KEY = "oidc_preferred_name";
const ORGANIZATION_NAME_STORAGE_KEY = "oidc_organization_name";
const CONTROL_PLANES_STORAGE_KEY = "oidc_control_planes";

function unsignedToken(sub: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub, email, exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url");
  return `header.${payload}.signature`;
}

export function authStorage(options: SignedInOptions): Record<string, string> {
  const {
    sub,
    email,
    preferredName,
    organizationName,
    controlPlanes,
    activeControlPlaneId,
  } = options;

  return {
    [TOKEN_STORAGE_KEY]: unsignedToken(sub, email),
    [PREFERRED_NAME_STORAGE_KEY]: preferredName,
    [ORGANIZATION_NAME_STORAGE_KEY]: organizationName,
    [CONTROL_PLANES_STORAGE_KEY]: JSON.stringify({
      sub,
      items: controlPlanes,
      activeId: activeControlPlaneId,
      error: false,
    }),
  };
}

export async function seedAuthStorage(page: Page, options: SignedInOptions): Promise<void> {
  await page.addInitScript((storage: Record<string, string>) => {
    for (const [key, value] of Object.entries(storage)) {
      localStorage.setItem(key, value);
    }
  }, authStorage(options));
}
