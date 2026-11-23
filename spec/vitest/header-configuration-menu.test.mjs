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

function items(wrapper) {
  return wrapper.findAll('[role="menuitemradio"]');
}

function itemNamed(wrapper, name) {
  return items(wrapper).find((item) => item.attributes("aria-label") === name);
}

function findTrigger(wrapper) {
  return wrapper.find('[data-testid="configuration-menu-trigger"]');
}

function panel(wrapper) {
  return wrapper.find('[role="menu"]');
}

// The mobile presentation: the same two theme choices, presented as an inline
// radiogroup rather than a popover. Both presentations are in the DOM at every
// viewport; which one a visitor sees is a CSS outcome.
function radiogroup(wrapper) {
  return wrapper.find('[role="radiogroup"]');
}

function radios(wrapper) {
  return wrapper.findAll('[role="radio"]');
}

function radioNamed(wrapper, name) {
  return radios(wrapper).find((item) => item.attributes("aria-label") === name);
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

test("activating the trigger opens a panel whose first section is headed Theme", async () => {
  const wrapper = mountMenu();
  expect(panel(wrapper).isVisible()).toBe(false);

  await openMenu(wrapper);

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(panel(wrapper).element.firstElementChild.textContent.trim()).toBe("Theme");
});

test("ArrowDown on the trigger opens the panel on the first theme icon", async () => {
  const wrapper = mountMenu();

  await findTrigger(wrapper).trigger("keydown", { key: "ArrowDown" });

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(itemNamed(wrapper, "Light theme").element).toBe(document.activeElement);
});

test("ArrowUp on the trigger opens the panel on the last theme icon", async () => {
  const wrapper = mountMenu();

  await findTrigger(wrapper).trigger("keydown", { key: "ArrowUp" });

  expect(panel(wrapper).isVisible()).toBe(true);
  expect(itemNamed(wrapper, "Dark theme").element).toBe(document.activeElement);
});

test("both theme icons render regardless of the active theme", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  const light = itemNamed(wrapper, "Light theme");
  const dark = itemNamed(wrapper, "Dark theme");
  expect(light.exists()).toBe(true);
  expect(dark.exists()).toBe(true);
  expect(light.find("svg").exists()).toBe(true);
  expect(dark.find("svg").exists()).toBe(true);
});

test("the icon matching the active theme reports aria-checked=true and the other false", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("with no stored choice and a light page the light icon is the checked one", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
});

test("a page rendering dark with no stored choice opens on the dark icon", async () => {

  document.documentElement.classList.add(DARK_CLASS);

  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(localStorage.getItem("mode")).toBe(null);
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("the Theme label and both theme icons share one row", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  const row = wrapper.find('[data-testid="theme-section"]');
  expect(row.exists()).toBe(true);
  expect(row.text().trim()).toBe("Theme");
  expect(row.findAll('[role="menuitemradio"]').length).toBe(2);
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

  expect(itemNamed(wrapper, "Dark theme").classes()).toContain("ring-links");
  expect(itemNamed(wrapper, "Light theme").classes()).not.toContain("ring-links");
});

test("the trigger's aria-expanded tracks the open state", async () => {
  const wrapper = mountMenu();

  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("false");

  await findTrigger(wrapper).trigger("click");
  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("true");

  await findTrigger(wrapper).trigger("click");
  expect(findTrigger(wrapper).attributes("aria-expanded")).toBe("false");
});

test("choosing the dark theme applies it and leaves the panel open", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Dark theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("dark");
  expect(localStorage.getItem("mode")).toBe("dark");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("choosing the light theme applies it and leaves the panel open", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Light theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("light");
  expect(localStorage.getItem("mode")).toBe("");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("switching back is immediate and the panel stays open throughout", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Dark theme").trigger("click");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
  expect(panel(wrapper).isVisible()).toBe(true);

  await itemNamed(wrapper, "Light theme").trigger("click");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("the theme choice carries the same storage contract the pre-paint script reads", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Dark theme").trigger("click");
  expect(localStorage.getItem("mode")).toBe("dark");
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);

  await itemNamed(wrapper, "Light theme").trigger("click");
  expect(localStorage.getItem("mode")).toBe("");
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("Escape closes the panel and returns focus to the trigger", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(false);
  expect(findTrigger(wrapper).element).toBe(document.activeElement);
});

test("a click outside closes the panel", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);
  expect(panel(wrapper).isVisible()).toBe(true);

  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(false);
});

test("the mobile presentation is a radiogroup of two radios", () => {
  const wrapper = mountMenu();

  expect(radiogroup(wrapper).exists()).toBe(true);
  expect(radios(wrapper).length).toBe(2);
  expect(radios(wrapper).map((radio) => radio.attributes("aria-label"))).toEqual([
    "Light theme",
    "Dark theme",
  ]);
});

test("the mobile presentation is visible without a trigger", () => {
  const wrapper = mountMenu();

  expect(radiogroup(wrapper).isVisible()).toBe(true);
});

test("the mobile radiogroup and the desktop menu are both in the DOM", () => {
  const wrapper = mountMenu();

  expect(radiogroup(wrapper).exists()).toBe(true);
  expect(panel(wrapper).exists()).toBe(true);
});

test("the mobile icon matching the active theme reports aria-checked=true and the other false", () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  expect(radioNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(radioNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("the active mobile theme icon carries the ring in the links colour and the other does not", () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  expect(radioNamed(wrapper, "Dark theme").classes()).toContain("ring-links");
  expect(radioNamed(wrapper, "Light theme").classes()).not.toContain("ring-links");
});

test("choosing a theme in the mobile radiogroup applies it", async () => {
  const wrapper = mountMenu();

  await radioNamed(wrapper, "Dark theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
  expect(localStorage.getItem("mode")).toBe("dark");
});

test("ArrowRight on the light radio moves focus to the dark radio and applies dark", async () => {
  const wrapper = mountMenu();

  await radioNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowRight" });

  expect(radioNamed(wrapper, "Dark theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
});

test("ArrowLeft on the dark radio moves focus to the light radio and applies light", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  await radioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowLeft" });

  expect(radioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("ArrowRight on the last radio wraps to the first and applies its theme", async () => {
  startWithStoredDark();
  const wrapper = mountMenu();

  await radioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowRight" });

  expect(radioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
});

test("the mobile radiogroup's ArrowDown and ArrowUp move like ArrowRight and ArrowLeft", async () => {
  const wrapper = mountMenu();

  await radioNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowDown" });
  expect(radioNamed(wrapper, "Dark theme").element).toBe(document.activeElement);

  await radioNamed(wrapper, "Dark theme").trigger("keydown", { key: "ArrowUp" });
  expect(radioNamed(wrapper, "Light theme").element).toBe(document.activeElement);
});

// The desktop row keeps ArrowDown and ArrowUp for item navigation and Tab for
// closing the panel. A single theme row serves both breakpoints, so the arrows
// it consumes for the radiogroup must leave the rest of the key model intact.
test("ArrowDown on a desktop theme icon moves focus to the other icon", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Light theme").trigger("keydown", { key: "ArrowDown" });

  expect(itemNamed(wrapper, "Dark theme").element).toBe(document.activeElement);
  expect(panel(wrapper).isVisible()).toBe(true);
});

test("Tab on a desktop theme icon closes the panel", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Light theme").trigger("keydown", { key: "Tab" });
  await nextTick();

  expect(panel(wrapper).isVisible()).toBe(false);
});
