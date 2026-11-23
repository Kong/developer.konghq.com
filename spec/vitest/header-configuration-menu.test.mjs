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

async function openMenu(wrapper) {
  await wrapper.find('[data-testid="configuration-menu-trigger"]').trigger("click");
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
  const trigger = wrapper.find('[data-testid="configuration-menu-trigger"]');

  expect(trigger.exists()).toBe(true);
  expect(trigger.attributes("aria-label")).toMatch(/settings/i);
  expect(trigger.attributes("aria-haspopup")).toBe("true");
});

test("activating the trigger opens a panel whose first section is headed Theme", async () => {
  const wrapper = mountMenu();
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(false);

  await openMenu(wrapper);

  const panel = wrapper.find('[role="menu"]');
  expect(panel.isVisible()).toBe(true);
  expect(panel.element.firstElementChild.textContent.trim()).toBe("Theme");
});

test("both theme icons render regardless of the active theme", async () => {
  localStorage.setItem("mode", "dark");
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
  localStorage.setItem("mode", "dark");
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
});

test("with no stored choice the light icon is the checked one", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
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
  localStorage.setItem("mode", "dark");
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(wrapper.findAll('[data-testid="theme-check"]').length).toBe(0);
});

test("the active theme icon carries the ring in the links colour and the other does not", async () => {
  localStorage.setItem("mode", "dark");
  const wrapper = mountMenu();
  await openMenu(wrapper);

  expect(itemNamed(wrapper, "Dark theme").classes()).toContain("ring-links");
  expect(itemNamed(wrapper, "Light theme").classes()).not.toContain("ring-links");
});

test("the trigger's aria-expanded tracks the open state", async () => {
  const wrapper = mountMenu();
  const trigger = wrapper.find('[data-testid="configuration-menu-trigger"]');

  expect(trigger.attributes("aria-expanded")).toBe("false");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("true");

  await trigger.trigger("click");
  expect(trigger.attributes("aria-expanded")).toBe("false");
});

test("choosing the dark theme applies it and leaves the panel open", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Dark theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("dark");
  expect(localStorage.getItem("mode")).toBe("dark");
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
});

test("choosing the light theme applies it and leaves the panel open", async () => {
  localStorage.setItem("mode", "dark");
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Light theme").trigger("click");

  expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
  expect(document.documentElement.style.getPropertyValue("color-scheme")).toBe("light");
  expect(localStorage.getItem("mode")).toBe("");
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
});

test("switching back is immediate and the panel stays open throughout", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  await itemNamed(wrapper, "Dark theme").trigger("click");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("false");
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);

  await itemNamed(wrapper, "Light theme").trigger("click");
  expect(itemNamed(wrapper, "Light theme").attributes("aria-checked")).toBe("true");
  expect(itemNamed(wrapper, "Dark theme").attributes("aria-checked")).toBe("false");
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
});

test("Escape closes the panel and returns focus to the trigger", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(wrapper.find('[role="menu"]').isVisible()).toBe(false);
  expect(wrapper.find('[data-testid="configuration-menu-trigger"]').element).toBe(document.activeElement);
});

test("a click outside closes the panel", async () => {
  const wrapper = mountMenu();
  await openMenu(wrapper);
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);

  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();

  expect(wrapper.find('[role="menu"]').isVisible()).toBe(false);
});
