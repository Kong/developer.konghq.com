<template>
  <div ref="containerRef" class="relative">
    <button
      ref="triggerRef"
      type="button"
      data-testid="configuration-menu-trigger"
      class="flex items-center text-secondary hover:text-primary transition-colors"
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
          fill="rgb(var(--color-brand))"
        />
      </svg>
    </button>

    <DropdownPanel v-show="isOpen" role="menu" class="right-0 top-11 z-30 min-w-56">
      <li role="presentation" class="px-3 pt-3 pb-1 text-xs font-semibold text-terciary">Theme</li>
      <DropdownItem
        role="menuitemradio"
        aria-label="Light theme"
        :aria-checked="theme === LIGHT_THEME ? 'true' : 'false'"
        :class="{ 'ring-1 ring-brand': theme === LIGHT_THEME }"
        @click="choose(LIGHT_THEME)"
        @keydown="handleItemKeydown($event, 0)"
      >
        <template #icon>
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path
              d="M12 15C12.8333 15 13.5417 14.7083 14.125 14.125C14.7083 13.5417 15 12.8333 15 12C15 11.1667 14.7083 10.4583 14.125 9.875C13.5417 9.29167 12.8333 9 12 9C11.1667 9 10.4583 9.29167 9.875 9.875C9.29167 10.4583 9 11.1667 9 12C9 12.8333 9.29167 13.5417 9.875 14.125C10.4583 14.7083 11.1667 15 12 15ZM12 17C10.6167 17 9.4375 16.5125 8.4625 15.5375C7.4875 14.5625 7 13.3833 7 12C7 10.6167 7.4875 9.4375 8.4625 8.4625C9.4375 7.4875 10.6167 7 12 7C13.3833 7 14.5625 7.4875 15.5375 8.4625C16.5125 9.4375 17 10.6167 17 12C17 13.3833 16.5125 14.5625 15.5375 15.5375C14.5625 16.5125 13.3833 17 12 17ZM5 13H1V11H5V13ZM23 13H19V11H23V13ZM11 5V1H13V5H11ZM11 23V19H13V23H11ZM6.4 7.75L3.875 5.325L5.3 3.85L7.7 6.35L6.4 7.75ZM18.7 20.15L16.275 17.625L17.6 16.25L20.125 18.675L18.7 20.15ZM16.25 6.4L18.675 3.875L20.15 5.3L17.65 7.7L16.25 6.4ZM3.85 18.7L6.375 16.275L7.75 17.6L5.325 20.125L3.85 18.7Z"
              fill="rgb(var(--color-brand))"
            />
          </svg>
        </template>
        <span class="flex items-center w-full">
          Light
          <svg
            v-if="theme === LIGHT_THEME"
            data-testid="theme-check"
            class="ml-auto w-3 h-3 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
      </DropdownItem>
      <DropdownItem
        role="menuitemradio"
        aria-label="Dark theme"
        :aria-checked="theme === DARK_THEME ? 'true' : 'false'"
        :class="{ 'ring-1 ring-brand': theme === DARK_THEME }"
        @click="choose(DARK_THEME)"
        @keydown="handleItemKeydown($event, 1)"
      >
        <template #icon>
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path
              d="M12.1 22C10.7 22 9.3875 21.7333 8.1625 21.2C6.9375 20.6667 5.87083 19.9458 4.9625 19.0375C4.05417 18.1292 3.33333 17.0625 2.8 15.8375C2.26667 14.6125 2 13.3 2 11.9C2 9.46667 2.775 7.32083 4.325 5.4625C5.875 3.60417 7.85 2.45 10.25 2C9.95 3.65 10.0417 5.2625 10.525 6.8375C11.0083 8.4125 11.8417 9.79167 13.025 10.975C14.2083 12.1583 15.5875 12.9917 17.1625 13.475C18.7375 13.9583 20.35 14.05 22 13.75C21.5667 16.15 20.4167 18.125 18.55 19.675C16.6833 21.225 14.5333 22 12.1 22ZM12.1 20C13.5667 20 14.925 19.6333 16.175 18.9C17.425 18.1667 18.4083 17.1583 19.125 15.875C17.6917 15.7417 16.3333 15.3792 15.05 14.7875C13.7667 14.1958 12.6167 13.3917 11.6 12.375C10.5833 11.3583 9.78333 10.2083 9.2 8.925C8.61667 7.64167 8.25833 6.28333 8.125 4.85C6.84167 5.56667 5.8375 6.55417 5.1125 7.8125C4.3875 9.07083 4.025 10.4333 4.025 11.9C4.025 14.15 4.8125 16.0625 6.3875 17.6375C7.9625 19.2125 9.86667 20 12.1 20Z"
              fill="rgb(var(--color-brand))"
            />
          </svg>
        </template>
        <span class="flex items-center w-full">
          Dark
          <svg
            v-if="theme === DARK_THEME"
            data-testid="theme-check"
            class="ml-auto w-3 h-3 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </span>
      </DropdownItem>
    </DropdownPanel>
  </div>
</template>

<script setup>
  import { ref } from 'vue';
  import DropdownPanel from '../components/DropdownPanel.vue';
  import DropdownItem from '../components/DropdownItem.vue';
  import { useDropdown } from '../components/useDropdown.js';
  import { applyTheme, currentTheme, DARK_THEME, LIGHT_THEME } from '../theme.js';

  const { isOpen, containerRef, triggerRef, toggle, handleItemKeydown } = useDropdown();

  // Seeded from storage so the icons open on the theme the page already shows.
  const theme = ref(currentTheme());

  // No close() on purpose: the visitor compares themes without reopening the menu.
  function choose(next) {
    applyTheme(next);
    theme.value = next;
  }
</script>
