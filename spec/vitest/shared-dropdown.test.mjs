import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test } from "vitest";
import { defineComponent, nextTick, ref } from "vue";
import DropdownItem from "../../app/_assets/javascripts/components/DropdownItem.vue";
import DropdownPanel from "../../app/_assets/javascripts/components/DropdownPanel.vue";
import { useDropdown } from "../../app/_assets/javascripts/components/useDropdown.js";
import TestDropdown from "./test-dropdown.mjs";

const mounted = [];

function mountPanel(slotTemplate, props = {}) {
  const wrapper = mount(DropdownPanel, {
    props,
    slots: {
      default: { components: { DropdownItem }, template: slotTemplate },
    },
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
  props: {
    itemRole: { type: String, default: "menuitemradio" },
    panelRole: { type: String, default: "menu" },
    itemFocus: { type: Boolean, default: true },
  },
  setup(props) {
    const dropdown = useDropdown({ itemFocus: props.itemFocus });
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
      <DropdownPanel v-show="isOpen" :role="panelRole">
        <li v-for="(theme, index) in themes" :key="theme" role="presentation">
          <button
            type="button"
            :role="itemRole"
            :aria-checked="theme === 'dark' ? 'true' : 'false'"
            @click="choose(theme)"
            @keydown="handleItemKeydown($event, index)"
          >{{ theme }}</button>
        </li>
      </DropdownPanel>
    </div>`,
});

function mountRadioMenu(props = {}) {
  const wrapper = mount(TestRadioMenu, { props, attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  while (mounted.length) mounted.pop().unmount();
});

test("a panel rendered as menu carries role=menu with menuitem items", () => {
  const wrapper = mountPanel(
    '<DropdownItem role="menuitem" label="Copy for LLM" /><DropdownItem role="menuitem" label="View as Markdown" />',
    { role: "menu" },
  );

  const panel = wrapper.find('[role="menu"]');
  expect(panel.exists()).toBe(true);
  const items = panel.findAll('[role="menuitem"]');
  expect(items).toHaveLength(2);
  expect(items[0].text()).toBe("Copy for LLM");
  expect(items[1].text()).toBe("View as Markdown");
});

test("a panel rendered as listbox carries role=listbox with option items", () => {
  const wrapper = mountPanel(
    '<DropdownItem role="option" label="Alpha" /><DropdownItem role="option" label="Beta" />',
    { role: "listbox" },
  );

  const panel = wrapper.find('[role="listbox"]');
  expect(panel.exists()).toBe(true);
  const items = panel.findAll('[role="option"]');
  expect(items).toHaveLength(2);
  expect(items[0].text()).toBe("Alpha");
  expect(items[1].text()).toBe("Beta");
});

test("an item given no role emits no role attribute", () => {
  const wrapper = mountPanel('<DropdownItem label="No role item" />', { role: "listbox" });

  const item = wrapper.find("li > *");
  expect(item.text()).toBe("No role item");
  expect(item.attributes("role")).toBeUndefined();
});

test("an item with an icon and a description renders both", () => {
  const wrapper = mountPanel(
    `<DropdownItem role="menuitem" label="Copy for LLM" description="Copy page as Markdown for LLMs">
      <template #icon><svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg></template>
    </DropdownItem>`,
    { role: "menu" },
  );

  const item = wrapper.find('[role="menuitem"]');
  expect(item.text()).toContain("Copy for LLM");
  expect(item.text()).toContain("Copy page as Markdown for LLMs");
  expect(item.find("svg").exists()).toBe(true);
});

test("an item with neither an icon nor a description renders only its label", () => {
  const wrapper = mountPanel('<DropdownItem role="option" label="Bare item" />', { role: "listbox" });

  const item = wrapper.find('[role="option"]');
  expect(item.text()).toBe("Bare item");
  expect(item.find("svg").exists()).toBe(false);
  expect(item.findAll("span")).toHaveLength(1);
});

test("a selected item carries aria-selected=true and a visible checkmark", () => {
  const wrapper = mountPanel('<DropdownItem role="option" label="Alpha" :selected="true" />', { role: "listbox" });

  const item = wrapper.find('[role="option"]');
  expect(item.attributes("aria-selected")).toBe("true");
  const checkmark = item.findAll("svg").at(-1);
  expect(checkmark.classes()).not.toContain("invisible");
});

test("an unselected item carries aria-selected=false and its checkmark occupies no visible space", () => {
  const wrapper = mountPanel('<DropdownItem role="option" label="Beta" :selected="false" />', { role: "listbox" });

  const item = wrapper.find('[role="option"]');
  expect(item.attributes("aria-selected")).toBe("false");
  const checkmark = item.findAll("svg").at(-1);
  expect(checkmark.classes()).toContain("invisible");
});

test("an item without a selection concept emits no aria-selected", () => {
  const wrapper = mountPanel('<DropdownItem role="menuitem" label="Copy for LLM" />', { role: "menu" });

  const item = wrapper.find('[role="menuitem"]');
  expect(item.attributes("aria-selected")).toBeUndefined();
  expect(item.findAll("svg")).toHaveLength(0);
});

test("selecting a different item marks the new one and unmarks the old", async () => {
  const wrapper = mount(
    {
      components: { DropdownPanel, DropdownItem },
      props: ["activeId"],
      template: `
        <DropdownPanel role="listbox">
          <DropdownItem role="option" label="Alpha" :selected="activeId === 'cp-1'" />
          <DropdownItem role="option" label="Beta" :selected="activeId === 'cp-2'" />
        </DropdownPanel>`,
    },
    { props: { activeId: "cp-1" }, attachTo: document.body },
  );
  mounted.push(wrapper);

  const mark = (label) => wrapper.findAll('[role="option"]').find((item) => item.text() === label);
  expect(mark("Alpha").attributes("aria-selected")).toBe("true");
  expect(mark("Beta").attributes("aria-selected")).toBe("false");
  expect(mark("Alpha").findAll("svg").at(-1).classes()).not.toContain("invisible");

  await wrapper.setProps({ activeId: "cp-2" });

  expect(mark("Beta").attributes("aria-selected")).toBe("true");
  expect(mark("Beta").findAll("svg").at(-1).classes()).not.toContain("invisible");
  expect(mark("Alpha").attributes("aria-selected")).toBe("false");
  expect(mark("Alpha").findAll("svg").at(-1).classes()).toContain("invisible");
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

test("clicking outside closes the panel even when the clicked element stops propagation", async () => {
  const stopper = document.createElement("button");
  stopper.type = "button";
  stopper.addEventListener("click", (event) => event.stopPropagation());
  document.body.appendChild(stopper);

  const wrapper = mountTestDropdown();
  await triggerKey(wrapper, "ArrowDown");
  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(true);

  stopper.click();
  await nextTick();

  expect(wrapper.find('[role="listbox"]').isVisible()).toBe(false);
  stopper.remove();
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
  const wrapper = mountPanel('<DropdownItem role="option" label="One" />', { role: "listbox" });

  const panel = wrapper.find('[role="listbox"]');
  expect(panel.attributes("style")).toBeUndefined();
  expect(panel.classes()).not.toContain("overflow-y-auto");
});

test("a panel given a maximum height scrolls its items instead of growing", () => {
  const wrapper = mountPanel('<DropdownItem role="option" label="One" />', {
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

test("a panel of radio items opens with focus on the first item", async () => {
  const wrapper = mountRadioMenu({ itemRole: "radio", panelRole: "radiogroup" });
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });

  const items = wrapper.findAll('[role="radio"]');
  expect(items).toHaveLength(2);
  expect(items[0].element).toBe(document.activeElement);
});

test("ArrowDown moves focus to the next radio item and wraps past the last", async () => {
  const wrapper = mountRadioMenu({ itemRole: "radio", panelRole: "radiogroup" });
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="radio"]');

  await items[0].trigger("keydown", { key: "ArrowDown" });
  expect(items[1].element).toBe(document.activeElement);

  await items[1].trigger("keydown", { key: "ArrowDown" });
  expect(items[0].element).toBe(document.activeElement);
});

test("Enter activates the focused radio item", async () => {
  const wrapper = mountRadioMenu({ itemRole: "radio", panelRole: "radiogroup" });
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });
  const items = wrapper.findAll('[role="radio"]');

  await items[1].trigger("keydown", { key: "Enter" });
  expect(wrapper.vm.activated).toEqual(["dark"]);
});

test("a control that opts out of item focus management opens without moving focus", async () => {
  const wrapper = mountRadioMenu({ itemFocus: false });
  const trigger = wrapper.find('[data-testid="dropdown-trigger"]');
  trigger.element.focus();
  expect(trigger.element).toBe(document.activeElement);

  await trigger.trigger("keydown", { key: "ArrowDown" });

  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
  expect(trigger.element).toBe(document.activeElement);
  for (const item of wrapper.findAll('[role="menuitemradio"]')) {
    expect(item.element).not.toBe(document.activeElement);
  }
});

test("a control that opts out does not close its panel on Tab", async () => {
  const wrapper = mountRadioMenu({ itemFocus: false });
  await wrapper.find('[data-testid="dropdown-trigger"]').trigger("keydown", { key: "ArrowDown" });

  await wrapper.findAll('[role="menuitemradio"]')[0].trigger("keydown", { key: "Tab" });

  expect(wrapper.find('[role="menu"]').isVisible()).toBe(true);
});
