import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test } from "vitest";
import { defineComponent, nextTick, ref } from "vue";
import DropdownPanel from "../../app/_assets/javascripts/components/DropdownPanel.vue";
import { useDropdown } from "../../app/_assets/javascripts/components/useDropdown.js";
import TestDropdown from "./test-dropdown.mjs";

const mounted = [];

function mountPanel(slotTemplate, props = {}) {
  const wrapper = mount(DropdownPanel, {
    props,
    slots: { default: { template: slotTemplate } },
  });
  mounted.push(wrapper);
  return wrapper;
}

// A control whose items are a mutually exclusive choice, and which opts out of
// the close-on-activation default: its item handler records the choice and never
// calls close().
const TestRadioMenu = defineComponent({
  name: "TestRadioMenu",
  components: { DropdownPanel },
  setup() {
    const dropdown = useDropdown({});
    const activated = ref([]);
    function choose(theme) {
      activated.value = [...activated.value, theme];
    }
    return { ...dropdown, activated, choose, themes: ["light", "dark"] };
  },
  template: `
    <div ref="containerRef" class="relative">
      <button
        ref="triggerRef"
        data-testid="dropdown-trigger"
        :aria-expanded="isOpen ? 'true' : 'false'"
        aria-haspopup="true"
        @click="toggle"
        @keydown="handleTriggerKeydown"
      >Settings</button>
      <DropdownPanel v-show="isOpen" role="menu">
        <li v-for="(theme, index) in themes" :key="theme" role="presentation">
          <button
            type="button"
            role="menuitemradio"
            :aria-checked="theme === 'dark' ? 'true' : 'false'"
            @click="choose(theme)"
            @keydown="handleItemKeydown($event, index)"
          >{{ theme }}</button>
        </li>
      </DropdownPanel>
    </div>`,
});

function mountRadioMenu() {
  const wrapper = mount(TestRadioMenu, { attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  while (mounted.length) mounted.pop().unmount();
});

test("a panel rendered as menu carries role=menu", () => {
  const wrapper = mountPanel('<li role="presentation"><button role="menuitem">Copy for LLM</button></li>', {
    role: "menu",
  });

  const panel = wrapper.find('[role="menu"]');
  expect(panel.exists()).toBe(true);
});

test("a panel rendered as listbox carries role=listbox", () => {
  const wrapper = mountPanel('<li role="presentation"><button role="option">Alpha</button></li>', {
    role: "listbox",
  });

  const panel = wrapper.find('[role="listbox"]');
  expect(panel.exists()).toBe(true);
});

function mountTestDropdown(props = {}) {
  const wrapper = mount(TestDropdown, { props, attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

function triggerKey(wrapper, key, options = {}) {
  const trigger = wrapper.find('[data-testid="dropdown-trigger"]');
  return trigger.trigger("keydown", { key, ...options });
}

test("Enter, Space, and ArrowDown on the trigger open the panel on the first item", async () => {
  for (const key of ["Enter", " ", "ArrowDown"]) {
    const wrapper = mountTestDropdown();
    await triggerKey(wrapper, key);
    expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);
    expect(wrapper.find('[role="option"]').element).toBe(document.activeElement);
    wrapper.unmount();
    mounted.pop();
  }
});

test("ArrowUp on the trigger opens the panel on the last item", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowUp");
  const options = wrapper.findAll('[role="option"]');
  expect(options.at(-1).element).toBe(document.activeElement);
});

test("ArrowDown and ArrowUp move focus between items and wrap at both ends", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  const options = wrapper.findAll('[role="option"]');

  await options[0].trigger("keydown", { key: "ArrowDown" });
  expect(options[1].element).toBe(document.activeElement);

  await options[1].trigger("keydown", { key: "ArrowDown" });
  expect(options[2].element).toBe(document.activeElement);

  await options[2].trigger("keydown", { key: "ArrowDown" });
  expect(options[0].element).toBe(document.activeElement);

  await options[0].trigger("keydown", { key: "ArrowUp" });
  expect(options[2].element).toBe(document.activeElement);
});

test("Tab closes the panel", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  await wrapper.find('[role="option"]').trigger("keydown", { key: "Tab" });
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
});

test("Escape closes the panel and returns focus to the trigger", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  await wrapper.find('[role="option"]').trigger("keydown", { key: "Escape" });

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[data-testid="dropdown-trigger"]').element).toBe(document.activeElement);
});

test("clicking outside closes the panel", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  document.body.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  await nextTick();

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
});

test("activating an item closes the panel", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  await wrapper.find('[role="option"]').trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
});

test("a trigger with aria-disabled stays focusable but opens no panel", async () => {
  const wrapper = mountTestDropdown({ ariaDisabled: true });
  const trigger = wrapper.find('[data-testid="dropdown-trigger"]');

  expect(trigger.attributes("aria-disabled")).toBe("true");
  expect(trigger.attributes("disabled")).toBeUndefined();
  trigger.element.focus();
  expect(trigger.element).toBe(document.activeElement);
  await trigger.trigger("click");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  for (const key of ["Enter", " ", "ArrowDown", "ArrowUp"]) {
    await trigger.trigger("keydown", { key });
    expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  }
});

test("a control that becomes unavailable closes its open panel", async () => {
  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);
  expect(wrapper.find('[role="option"]').element).toBe(document.activeElement);

  await wrapper.setProps({ ariaDisabled: true });

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  expect(wrapper.find('[data-testid="dropdown-trigger"]').attributes("aria-expanded")).toBe("false");
  expect(wrapper.find('[data-testid="dropdown-trigger"]').element).toBe(document.activeElement);
});

test("the trigger drops aria-disabled once it has selectable items", async () => {
  const wrapper = mountTestDropdown({ ariaDisabled: true });
  expect(wrapper.find('[data-testid="dropdown-trigger"]').attributes("aria-disabled")).toBe("true");

  await wrapper.setProps({ ariaDisabled: false });
  expect(wrapper.find('[data-testid="dropdown-trigger"]').attributes("aria-disabled")).toBeUndefined();

  await triggerKey(wrapper, "ArrowDown");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);
});

test("a panel given no maximum height grows to fit", () => {
  const wrapper = mountPanel('<li role="presentation"><button role="option">One</button></li>', {
    role: "listbox",
  });

  const panel = wrapper.find('[role="listbox"]');
  expect(panel.attributes("style")).toBeUndefined();
  expect(panel.classes()).not.toContain("overflow-y-auto");
});

test("a panel given a maximum height scrolls its items instead of growing", () => {
  const wrapper = mountPanel('<li role="presentation"><button role="option">One</button></li>', {
    role: "listbox",
    maxHeight: "20rem",
  });

  const panel = wrapper.find('[role="listbox"]');
  expect(panel.attributes("style")).toContain("max-height: 20rem");
  expect(panel.classes()).toContain("overflow-y-auto");
});

test("a panel of menuitemradio items opens with focus on the first item", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });

  const items = wrapper.findAll('[role="menuitemradio"]');
  expect(items).toHaveLength(2);
  expect(items[0].element).toBe(document.activeElement);
});

test("ArrowDown moves focus to the next menuitemradio item and wraps past the last", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="menuitemradio"]');

  await items[0].trigger("keydown", { key: "ArrowDown" });
  expect(items[1].element).toBe(document.activeElement);

  await items[1].trigger("keydown", { key: "ArrowDown" });
  expect(items[0].element).toBe(document.activeElement);
});

test("ArrowUp moves focus to the previous menuitemradio item", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="menuitemradio"]');

  await items[0].trigger("keydown", { key: "ArrowUp" });
  expect(items[1].element).toBe(document.activeElement);
});

test("Enter activates the focused menuitemradio item", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="menuitemradio"]');

  await items[1].trigger("keydown", { key: "Enter" });
  expect(wrapper.vm.activated).toEqual(["dark"]);
});

test("Space activates the focused menuitemradio item", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="menuitemradio"]');

  await items[0].trigger("keydown", { key: " " });
  expect(wrapper.vm.activated).toEqual(["light"]);
});

test("a menuitemradio control that opts out stays open after a choice", async () => {
  const wrapper = mountRadioMenu();
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });

  await wrapper.findAll('[role="menuitemradio"]')[1].trigger("click");

  expect(wrapper.vm.activated).toEqual(["dark"]);
  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
});
