import { defineComponent } from "vue";
import DropdownPanel from "../../app/_assets/javascripts/components/DropdownPanel.vue";
import { useDropdown } from "../../app/_assets/javascripts/components/useDropdown.js";

export default defineComponent({
  name: "TestDropdown",
  components: { DropdownPanel },
  props: { ariaDisabled: { type: Boolean, default: false } },
  setup(props) {
    const dropdown = useDropdown({ disabled: () => props.ariaDisabled });
    return dropdown;
  },
  template: `
    <div ref="containerRef" class="relative">
      <button
        ref="triggerRef"
        data-testid="dropdown-trigger"
        :aria-expanded="isOpen ? 'true' : 'false'"
        :aria-disabled="ariaDisabled ? 'true' : null"
        aria-haspopup="true"
        @click="toggle"
        @keydown="handleTriggerKeydown"
      >Trigger</button>
      <DropdownPanel v-show="isOpen" role="listbox">
        <li
          v-for="(item, index) in ['Alpha', 'Beta', 'Gamma']"
          :key="item"
          role="presentation"
        >
          <button
            type="button"
            role="option"
            @click="close()"
            @keydown="handleItemKeydown($event, index)"
          >{{ item }}</button>
        </li>
      </DropdownPanel>
    </div>`,
});
