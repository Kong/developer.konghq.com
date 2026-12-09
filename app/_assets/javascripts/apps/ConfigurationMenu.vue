<template>
  <!-- Desktop presentation, at `lg` and up: the gear plus its popover, unchanged
       in behavior. Hidden below `lg`, where the mobile card shows instead. -->
  <div ref="containerRef" class="configuration-menu-desktop relative hidden lg:flex">
    <button
      ref="triggerRef"
      type="button"
      data-testid="configuration-menu-trigger"
      class="flex items-center text-secondary hover:text-primary transition-colors bg-secondary border border-b border-primary rounded-md p-2"
      aria-label="Site settings"
      aria-haspopup="true"
      :aria-expanded="isOpen ? 'true' : 'false'"
      @click="toggle"
      @keydown="handleTriggerKeydown"
    >
      <svg
        class="w-5 h-5"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M9.2502 22L8.8502 18.8C8.63353 18.7167 8.42936 18.6167 8.2377 18.5C8.04603 18.3833 7.85853 18.2583 7.6752 18.125L4.7002 19.375L1.9502 14.625L4.5252 12.675C4.50853 12.5583 4.5002 12.4458 4.5002 12.3375V11.6625C4.5002 11.5542 4.50853 11.4417 4.5252 11.325L1.9502 9.375L4.7002 4.625L7.6752 5.875C7.85853 5.74167 8.0502 5.61667 8.2502 5.5C8.4502 5.38333 8.6502 5.28333 8.8502 5.2L9.2502 2H14.7502L15.1502 5.2C15.3669 5.28333 15.571 5.38333 15.7627 5.5C15.9544 5.61667 16.1419 5.74167 16.3252 5.875L19.3002 4.625L22.0502 9.375L19.4752 11.325C19.4919 11.4417 19.5002 11.5542 19.5002 11.6625V12.3375C19.5002 12.4458 19.4835 12.5583 19.4502 12.675L22.0252 14.625L19.2752 19.375L16.3252 18.125C16.1419 18.2583 15.9502 18.3833 15.7502 18.5C15.5502 18.6167 15.3502 18.7167 15.1502 18.8L14.7502 22H9.2502ZM12.0502 15.5C13.0169 15.5 13.8419 15.1583 14.5252 14.475C15.2085 13.7917 15.5502 12.9667 15.5502 12C15.5502 11.0333 15.2085 10.2083 14.5252 9.525C13.8419 8.84167 13.0169 8.5 12.0502 8.5C11.0669 8.5 10.2377 8.84167 9.5627 9.525C8.8877 10.2083 8.5502 11.0333 8.5502 12C8.5502 12.9667 8.8877 13.7917 9.5627 14.475C10.2377 15.1583 11.0669 15.5 12.0502 15.5Z"
          fill="rgb(var(--color-text-links))"
        />
      </svg>
    </button>

    <DropdownPanel v-show="isOpen" role="group" aria-label="Site settings" class="right-0 top-11 z-30 min-w-56">
      <li role="presentation" data-testid="region-row" class="px-4 py-4">
        <RegionConfig :regions="regions" />
      </li>
      <li role="presentation" data-testid="menu-divider" class="border-t border-primary" aria-hidden="true"></li>
      <li
        role="radiogroup"
        aria-label="Theme"
        data-testid="theme-section"
        class="px-4 py-4"
      >
        <ThemeConfig item-role="radio" />
      </li>
    </DropdownPanel>
  </div>

  <!-- Mobile presentation, below `lg`: an always-visible inline card in the
       drawer, presented as a radiogroup rather than a popover. Reuses the look
       of the drawer block this control replaces. -->
  <div class="flex w-full p-6 lg:hidden">
    <div class="bg-primary p-6 w-full rounded-lg">
      <RegionConfig :regions="regions" />
      <div data-testid="menu-divider" class="border-t border-primary my-4" aria-hidden="true"></div>
      <div role="radiogroup" data-testid="theme-section-mobile">
        <ThemeConfig item-role="radio" />
      </div>
    </div>
  </div>
</template>

<script setup>
  import DropdownPanel from '../components/DropdownPanel.vue';
  import { useDropdown } from '../components/useDropdown.js';
  import RegionConfig from './RegionConfig.vue';
  import ThemeConfig from './ThemeConfig.vue';

  defineProps({
    regions: {
      type: Array,
      default: () => [],
    },
  });

  const { isOpen, containerRef, triggerRef, toggle, handleTriggerKeydown } = useDropdown({ itemFocus: false });
</script>
