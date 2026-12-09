import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test } from "vitest";
import { defineComponent, nextTick } from "vue";
import RegionConfig from "../../app/_assets/javascripts/apps/RegionConfig.vue";
import { useDropdown } from "../../app/_assets/javascripts/components/useDropdown.js";

const REGIONS = ["au", "eu", "us", "in", "sg"];

const mounted = [];

function mountRegion(props = { regions: REGIONS }) {
  const wrapper = mount(RegionConfig, { props, attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

function trigger(wrapper) {
  return wrapper.find('[data-testid="region-trigger"]');
}

function listbox(wrapper) {
  return wrapper.find('[role="listbox"]');
}

function options(wrapper) {
  return wrapper.findAll('[role="option"]');
}

function optionNamed(wrapper, code) {
  return options(wrapper).find((option) => option.text().trim() === code);
}

async function openList(wrapper) {
  await trigger(wrapper).trigger("click");
}

const Host = defineComponent({
  name: "RegionConfigHost",
  components: { RegionConfig },
  props: { regions: { type: Array, default: () => REGIONS } },
  setup() {
    const outer = useDropdown({ itemFocus: false });
    return { ...outer };
  },
  template: `
    <div ref="containerRef" class="relative">
      <button
        ref="triggerRef"
        type="button"
        data-testid="outer-trigger"
        :aria-expanded="isOpen ? 'true' : 'false'"
        @click="toggle"
        @keydown="handleTriggerKeydown"
      >Settings</button>
      <div v-show="isOpen" role="group" aria-label="Site settings">
        <RegionConfig :regions="regions" />
        <button type="button" role="radio" aria-label="Light theme" data-testid="sibling-control">Light</button>
      </div>
    </div>`,
});

function mountHost() {
  const wrapper = mount(Host, { attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  while (mounted.length) mounted.pop().unmount();
});

test("the Region label and the control share one row", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  const row = wrapper.find('[data-testid="region-section"]');
  expect(row.exists()).toBe(true);
  expect(row.text()).toContain("Region");
  expect(row.find('[data-testid="region-trigger"]').exists()).toBe(true);
  expect(row.find('[role="listbox"]').exists()).toBe(true);
});

test("the list offers the region codes it is given", async () => {
  const wrapper = mountRegion({ regions: ["au", "eu", "us", "in", "sg"] });
  await openList(wrapper);

  expect(options(wrapper).map((option) => option.text().trim())).toEqual([
    "au",
    "eu",
    "us",
    "in",
    "sg",
  ]);
});

test("the list renders exactly the codes it is given, with no built-in list", async () => {
  const wrapper = mountRegion({ regions: ["uk", "jp"] });
  await openList(wrapper);

  expect(options(wrapper).map((option) => option.text().trim())).toEqual(["uk", "jp"]);
  for (const code of REGIONS) {
    expect(optionNamed(wrapper, code)).toBeUndefined();
  }
});

test("the current region's option reports aria-selected=true and the others false", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  expect(optionNamed(wrapper, "us").attributes("aria-selected")).toBe("true");
  for (const code of ["au", "eu", "in", "sg"]) {
    expect(optionNamed(wrapper, code).attributes("aria-selected")).toBe("false");
  }
});

test("the trigger shows the current region, defaulting to us", () => {
  const wrapper = mountRegion();
  expect(trigger(wrapper).text().trim()).toBe("us");
});

test("a stored region is shown on mount", () => {
  localStorage.setItem("preferredRegion", "in");
  const wrapper = mountRegion();

  expect(trigger(wrapper).text().trim()).toBe("in");
});

test("the list's accessible name identifies it as the region choice", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  expect(listbox(wrapper).attributes("aria-label")).toMatch(/region/i);
  expect(trigger(wrapper).attributes("aria-label")).toMatch(/region/i);
});

test("choosing a region stores it and marks the new option", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  await optionNamed(wrapper, "eu").trigger("click");

  expect(localStorage.getItem("preferredRegion")).toBe("eu");
  expect(optionNamed(wrapper, "eu").attributes("aria-selected")).toBe("true");
  expect(optionNamed(wrapper, "us").attributes("aria-selected")).toBe("false");
  expect(trigger(wrapper).text().trim()).toBe("eu");
});

test("choosing a region dispatches exactly one region:change on document", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);
  const seen = [];
  const listener = (event) => seen.push(event);
  document.addEventListener("region:change", listener);

  await optionNamed(wrapper, "eu").trigger("click");

  document.removeEventListener("region:change", listener);
  expect(seen).toHaveLength(1);
});

test("the region:change event carries the chosen code", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);
  const seen = [];
  const listener = (event) => seen.push(event.detail?.region);
  document.addEventListener("region:change", listener);

  await optionNamed(wrapper, "sg").trigger("click");

  document.removeEventListener("region:change", listener);
  expect(seen).toEqual(["sg"]);
});

test("choosing a region still shows it and still stores it beside the event", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  await optionNamed(wrapper, "in").trigger("click");

  expect(trigger(wrapper).text().trim()).toBe("in");
  expect(optionNamed(wrapper, "in").attributes("aria-selected")).toBe("true");
  expect(localStorage.getItem("preferredRegion")).toBe("in");
});

test("the trigger's aria-expanded tracks the open state", async () => {
  const wrapper = mountRegion();

  expect(trigger(wrapper).attributes("aria-expanded")).toBe("false");

  await openList(wrapper);
  expect(trigger(wrapper).attributes("aria-expanded")).toBe("true");
  expect(listbox(wrapper).isVisible()).toBe(true);

  await trigger(wrapper).trigger("click");
  expect(trigger(wrapper).attributes("aria-expanded")).toBe("false");
  expect(listbox(wrapper).isVisible()).toBe(false);
});

test("Escape closes the list", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);
  expect(listbox(wrapper).isVisible()).toBe(true);

  await optionNamed(wrapper, "us").trigger("keydown", { key: "Escape" });

  expect(listbox(wrapper).isVisible()).toBe(false);
  expect(trigger(wrapper).attributes("aria-expanded")).toBe("false");
});

test("opening the region list keeps the surrounding panel open", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);

  await wrapper.find('[data-testid="region-trigger"]').trigger("click");

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);
});

test("Escape closes the region list before the surrounding panel", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  await wrapper.find('[data-testid="region-trigger"]').trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  await wrapper.findAll('[role="option"]')[0].trigger("keydown", { key: "Escape" });

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(wrapper.find('[role="group"]').isVisible()).toBe(false);
});

test("choosing a region closes the list and keeps the surrounding panel open", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  await wrapper.find('[data-testid="region-trigger"]').trigger("click");

  await wrapper.findAll('[role="option"]').find((option) => option.text().trim() === "eu").trigger("click");

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);
  expect(localStorage.getItem("preferredRegion")).toBe("eu");
});

test("Escape with focus on the region trigger closes only the list", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  await wrapper.find('[data-testid="region-trigger"]').trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  await wrapper.find('[data-testid="region-trigger"]').trigger("keydown", { key: "Escape" });
  await nextTick();

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(wrapper.find('[role="group"]').isVisible()).toBe(false);
});

test("choosing a region with the keyboard returns focus to the trigger", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  const option = optionNamed(wrapper, "eu");
  option.element.focus();
  await option.trigger("keydown", { key: "Enter" });

  expect(trigger(wrapper).element).toBe(document.activeElement);
  expect(localStorage.getItem("preferredRegion")).toBe("eu");
});

test("moving focus out of the region control closes its list and leaves the panel open", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  const regionTrigger = wrapper.find('[data-testid="region-trigger"]');
  regionTrigger.element.focus();
  await regionTrigger.trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  wrapper.find('[data-testid="sibling-control"]').element.focus();
  await nextTick();

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(wrapper.find('[role="group"]').isVisible()).toBe(false);
});

test("moving focus between the trigger and its options keeps the list open", async () => {
  const wrapper = mountRegion();
  await openList(wrapper);

  const option = options(wrapper)[0];
  option.element.focus();
  await nextTick();
  expect(listbox(wrapper).isVisible()).toBe(true);

  trigger(wrapper).element.focus();
  await nextTick();
  expect(listbox(wrapper).isVisible()).toBe(true);
});

test("Escape closes only the list when focus sits outside the region control", async () => {
  const wrapper = mountHost();
  await wrapper.find('[data-testid="outer-trigger"]').trigger("click");
  await wrapper.find('[data-testid="region-trigger"]').trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  await nextTick();

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[role="group"]').isVisible()).toBe(true);
});

