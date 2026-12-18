import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test } from "vitest";
import { nextTick } from "vue";
import ConfigurationMenu from "../../app/_assets/javascripts/apps/ConfigurationMenu.vue";
import { DARK_CLASS } from "../../app/_assets/javascripts/theme.js";

const mounted = [];

function mountMenu() {
  const wrapper = mount(ConfigurationMenu, { attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

function panel(wrapper) {
  return wrapper.find('[role="group"]');
}

function regionSection(wrapper) {
  return wrapper.find('[data-testid="region-section"]');
}

function themeSection(wrapper) {
  return wrapper.find('[data-testid="theme-section"]');
}

function divider(wrapper) {
  return panel(wrapper).find('[data-testid="menu-divider"]');
}

function precedes(a, b) {
  return (a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function desktopRadios(wrapper) {
  return themeSection(wrapper).findAll('[role="radio"]');
}

function desktopRadioNamed(wrapper, name) {
  return desktopRadios(wrapper).find((radio) => radio.attributes("aria-label") === name);
}

function findTrigger(wrapper) {
  return wrapper.find('[data-testid="configuration-menu-trigger"]');
}

// The mobile presentation: the same two theme choices, presented as an inline
// radiogroup rather than a popover. Both presentations are in the DOM at every
// viewport; which one a visitor sees is a CSS outcome.
function mobileRadiogroup(wrapper) {
  return wrapper.findAll('[role="radiogroup"]').find((group) => !panel(wrapper).element.contains(group.element));
}

function mobileRadios(wrapper) {
  return mobileRadiogroup(wrapper).findAll('[role="radio"]');
}

function mobileRadioNamed(wrapper, name) {
  return mobileRadios(wrapper).find((radio) => radio.attributes("aria-label") === name);
}

async function openMenu(wrapper) {
  await findTrigger(wrapper).trigger("click");
}

// What the pre-paint script in default.html leaves for a visitor whose stored
// choice is dark: the class, the inline property, and the `mode` key.
function startWithStoredDark() {
  localStorage.setItem("mode", "dark");
  document.documentElement.classList.add(DARK_CLASS);
  document.documentElement.style.setProperty("color-scheme", "dark");
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove(DARK_CLASS);
  document.documentElement.style.removeProperty("color-scheme");
});

afterEach(() => {
  while (mounted.length) mounted.pop().unmount();
});

test("the trigger renders and its accessible name identifies it as the settings control", () => {
  const wrapper = mountMenu();
  const trigger = findTrigger(wrapper);

  expect(trigger.exists()).toBe(true);
  expect(trigger.attributes("aria-label")).toMatch(/settings/i);
  expect(trigger.attributes("aria-haspopup")).toBe("true");
});

test("activating the trigger opens the popover whose first section is headed Region", async () => {
  const wrapper = mountMenu();
  expect(panel(wrapper).isVisible()).toBe(false);

  await openMenu(wrapper);

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(regionSection(wrapper).text()).toContain("Region");
  expect(panel(wrapper).element.firstElementChild.textContent).toContain("Region");
});

test("the Region section renders before the Theme section", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(regionSection(wrapper).exists()).toBe(true);
  expect(themeSection(wrapper).exists()).toBe(true);
  expect(precedes(regionSection(wrapper), themeSection(wrapper))).toBe(true);
});

test("a full-width divider renders between the Region and Theme rows", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  const rule = divider(wrapper);
  expect(rule.exists()).toBe(true);
  expect(precedes(regionSection(wrapper), rule)).toBe(true);
  expect(precedes(rule, themeSection(wrapper))).toBe(true);
  expect(rule.classes()).toEqual(expect.arrayContaining(["border-t", "border-primary"]));
});

test("the mobile presentation draws a divider between the Region and Theme rows", () => {
  const wrapper = mountMenu();

  const mobileDivider = wrapper
    .findAll('[data-testid="menu-divider"]')
    .find((rule) => !panel(wrapper).element.contains(rule.element));
  expect(mobileDivider).toBeDefined();
  expect(mobileDivider.classes()).toEqual(expect.arrayContaining(["border-t", "border-primary"]));

  const mobileRegion = wrapper
    .findAll('[data-testid="region-section"]')
    .find((section) => !panel(wrapper).element.contains(section.element));
  expect(precedes(mobileRegion, mobileDivider)).toBe(true);
  expect(precedes(mobileDivider, mobileRadiogroup(wrapper))).toBe(true);
});

test("ArrowDown on the trigger opens the popover without moving focus to an item", async () => {
  const wrapper = mountMenu();
  findTrigger(wrapper).element.focus();

  await findTrigger(wrapper).trigger("keydown", { key: "ArrowDown" });

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(findTrigger(wrapper).element).toBe(document.activeElement);
});

test("ArrowUp on the trigger opens the popover without moving focus to an item", async () => {
  const wrapper = mountMenu();
  findTrigger(wrapper).element.focus();

  await findTrigger(wrapper).trigger("keydown", { key: "ArrowUp" });

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(findTrigger(wrapper).element).toBe(document.activeElement);
});

test("the popover is a named group and not a menu", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(panel(wrapper).exists()).toBe(true);
  expect(panel(wrapper).attributes("role")).toBe("group");
  expect(panel(wrapper).attributes("aria-label")).toBeTruthy();
  expect(wrapper.find('[role="menu"]').exists()).toBe(false);
});

test("no element in the popover carries a menu item role", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(wrapper.find('[role="menuitem"]').exists()).toBe(false);
  expect(wrapper.find('[role="menuitemradio"]').exists()).toBe(false);
  expect(wrapper.find('[role="menuitemcheckbox"]').exists()).toBe(false);
});

test("the desktop theme row is a radiogroup of two radios", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(themeSection(wrapper).attributes("role")).toBe("radiogroup");
  expect(desktopRadios(wrapper).length).toBe(2);
});

test("both theme icons render regardless of the active theme", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  const light = desktopRadioNamed(wrapper, "Light theme");
  const dark = desktopRadioNamed(wrapper, "Dark theme");
  expect(light.exists()).toBe(true);
  expect(dark.exists()).toBe(true);
  expect(light.find("svg").exists()).toBe(true);
  expect(dark.find("svg").exists()).toBe(true);
});

test("the icon matching the active theme reports aria-checked=true and the other false", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(desktopRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(desktopRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("with no stored choice and a light page the light icon is the checked one", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(desktopRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(desktopRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
});

test("a page rendering dark with no stored choice opens on the dark icon", async () => {
  document.documentElement.classList.add(DARK_CLASS);

  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(localStorage.getItem("mode")).toBe(null);
  expect(desktopRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(desktopRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("the Theme label and both theme icons share one row", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  const row = themeSection(wrapper);
  expect(row.exists()).toBe(true);
  expect(row.text().trim().startsWith("Theme")).toBe(true);
  expect(row.findAll('[role="radio"]').length).toBe(2);
});

test("neither theme choice renders a drawn check mark", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(wrapper.findAll('[data-testid="theme-check"]').length).toBe(0);
});

test("the active theme icon carries the ring in the links colour and the other does not", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(desktopRadioNamed(wrapper, "Dark theme").classes()).toContain("ring-links");
  expect(desktopRadioNamed(wrapper, "Light theme").classes()).not.toContain("ring-links");
});

test("the trigger's aria-expanded tracks the open state", async () => {
  const wrapper = mountMenu();

  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("false");

  await findTrigger(wrapper).trigger("click");
  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("true");

  await findTrigger(wrapper).trigger("click");
  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("false");
});

test("choosing the dark theme applies it and leaves the popover open", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Dark theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("dark");
  expect(localStorage.getItem("mode")).toBe("dark");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("choosing the light theme applies it and leaves the popover open", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Light theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("light");
  expect(localStorage.getItem("mode")).toBe("");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("switching back is immediate and the popover stays open throughout", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Dark theme").trigger("click");
  expect(desktopRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(desktopRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
  expect(panel(wrapper).isVisible()).toBe(true);

  await desktopRadioNamed(wrapper, "Light theme").trigger("click");
  expect(desktopRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(desktopRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("the theme choice carries the same storage contract the pre-paint script reads", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Dark theme").trigger("click");
  expect(localStorage.getItem("mode")).toBe("dark");
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);

  await desktopRadioNamed(wrapper, "Light theme").trigger("click");
  expect(localStorage.getItem("mode")).toBe("");
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("Escape closes the popover and returns focus to the trigger", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(false);
  expect(findTrigger(wrapper).element).toBe(document.activeElement);
});

test("a click outside closes the popover", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);
  expect(panel(wrapper).isVisible()).toBe(true);

  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(false);
});

test("Tab reaches the region control and then the theme controls without closing the popover", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await findTrigger(wrapper).trigger("keydown", { key: "Tab" });
  expect(panel(wrapper).isVisible()).toBe(true);

  const regionTrigger = wrapper.find('[data-testid="region-trigger"]');
  expect(regionTrigger.exists()).toBe(true);
  expect(regionTrigger.attributes("tabindex")).toBeUndefined();

  await regionTrigger.trigger("keydown", { key: "Tab" });
  expect(panel(wrapper).isVisible()).toBe(true);

  for (const radio of desktopRadios(wrapper)) {
    expect(radio.attributes("tabindex")).toBeUndefined();
  }
});

test("the mobile presentation is a radiogroup of two radios", () => {
  const wrapper = mountMenu();

  expect(mobileRadiogroup(wrapper).exists()).toBe(true);
  expect(mobileRadios(wrapper).length).toBe(2);
  expect(mobileRadios(wrapper).map((radio) => radio.attributes("aria-label"))).toEqual([
    "Light theme",
    "Dark theme",
  ]);
});

test("the mobile presentation is visible without a trigger", () => {
  const wrapper = mountMenu();

  expect(mobileRadiogroup(wrapper).isVisible()).toBe(true);
});

test("the mobile radiogroup and the desktop popover are both in the DOM", () => {
  const wrapper = mountMenu();

  expect(mobileRadiogroup(wrapper).exists()).toBe(true);
  expect(panel(wrapper).exists()).toBe(true);
});

test("the mobile icon matching the active theme reports aria-checked=true and the other false", () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  expect(mobileRadioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(mobileRadioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("the active mobile theme icon carries the ring in the links colour and the other does not", () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  expect(mobileRadioNamed(wrapper, "Dark theme").classes()).toContain("ring-links");
  expect(mobileRadioNamed(wrapper, "Light theme").classes()).not.toContain("ring-links");
});

test("choosing a theme in the mobile radiogroup applies it", async () => {
  const wrapper = mountMenu();

  await mobileRadioNamed(wrapper, "Dark theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
  expect(localStorage.getItem("mode")).toBe("dark");
});

test("ArrowRight on the light radio moves focus to the dark radio and applies dark", async () => {
  const wrapper = mountMenu();

  await mobileRadioNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowRight" });

  expect(mobileRadioNamed(wrapper, "Dark theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
});

test("ArrowLeft on the dark radio moves focus to the light radio and applies light", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  await mobileRadioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowLeft" });

  expect(mobileRadioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("ArrowRight on the last radio wraps to the first and applies its theme", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  await mobileRadioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowRight" });

  expect(mobileRadioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("the mobile radiogroup's ArrowDown and ArrowUp move like ArrowRight and ArrowLeft", async () => {
  const wrapper = mountMenu();

  await mobileRadioNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowDown" });
  expect(mobileRadioNamed(wrapper, "Dark theme").element).toBe(document.activeElement);

  await mobileRadioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowUp" });
  expect(mobileRadioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
});

// The desktop row keeps ArrowDown and ArrowUp for item navigation. A single theme
// row serves both breakpoints, so the arrows it consumes for the radiogroup must
// leave the rest of the key model intact.
test("ArrowDown on a desktop theme icon moves focus to the other icon", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowDown" });

  expect(desktopRadioNamed(wrapper, "Dark theme").element).toBe(document.activeElement);
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("Tab on a desktop theme icon leaves the popover open", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await desktopRadioNamed(wrapper, "Light theme").trigger("keydown", { key: "Tab" });
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(true);
});
