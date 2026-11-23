<script>
  // Module scope on purpose. The mobile card and the desktop popover are two
  // subtrees of the one mounted ConfigurationMenu, so each renders its own
  // ThemeConfig. One ref, declared once, keeps the two rows from drifting when
  // the viewport changes without a reload. `theme.js` stays the one writer of the
  // stored contract; this ref is only the copy the rows render.
  import { ref } from 'vue';
  import { currentTheme } from '../theme.js';

  const theme = ref(currentTheme());

  // Re-read from the document, so a mount renders the theme the page actually
  // shows rather than whatever the shared ref held from an earlier mount.
  function readTheme() {
    theme.value = currentTheme();
  }
</script>

<template>
  <div class="flex items-center justify-between gap-6 w-full">
    <span class="text-base lg:text-xs font-semibold text-primary !mb-0">Theme</span>
    <div class="flex items-center gap-6 lg:gap-2">
      <button
        ref="lightRef"
        type="button"
        :role="itemRole"
        data-testid="theme-light"
        aria-label="Light theme"
        :aria-checked="theme === LIGHT_THEME ? 'true' : 'false'"
        :class="{ 'ring-1 ring-links': theme === LIGHT_THEME }"
        class="flex items-center justify-center p-1 rounded-md text-primary hover:bg-hover-component/100 transition-colors"
        @click="choose(LIGHT_THEME)"
        @keydown="handleKeydown($event, 0)"
      >
        <svg class="w-6 h-6 lg:w-4 lg:h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path
            d="M12 15C12.8333 15 13.5417 14.7083 14.125 14.125C14.7083 13.5417 15 12.8333 15 12C15 11.1667 14.7083 10.4583 14.125 9.875C13.5417 9.29167 12.8333 9 12 9C11.1667 9 10.4583 9.29167 9.875 9.875C9.29167 10.4583 9 11.1667 9 12C9 12.8333 9.29167 13.5417 9.875 14.125C10.4583 14.7083 11.1667 15 12 15ZM12 17C10.6167 17 9.4375 16.5125 8.4625 15.5375C7.4875 14.5625 7 13.3833 7 12C7 10.6167 7.4875 9.4375 8.4625 8.4625C9.4375 7.4875 10.6167 7 12 7C13.3833 7 14.5625 7.4875 15.5375 8.4625C16.5125 9.4375 17 10.6167 17 12C17 13.3833 16.5125 14.5625 15.5375 15.5375C14.5625 16.5125 13.3833 17 12 17ZM5 13H1V11H5V13ZM23 13H19V11H23V13ZM11 5V1H13V5H11ZM11 23V19H13V23H11ZM6.4 7.75L3.875 5.325L5.3 3.85L7.7 6.35L6.4 7.75ZM18.7 20.15L16.275 17.625L17.6 16.25L20.125 18.675L18.7 20.15ZM16.25 6.4L18.675 3.875L20.15 5.3L17.65 7.7L16.25 6.4ZM3.85 18.7L6.375 16.275L7.75 17.6L5.325 20.125L3.85 18.7Z"
            fill="rgb(var(--color-text-links))"
          />
        </svg>
      </button>
      <button
        ref="darkRef"
        type="button"
        :role="itemRole"
        data-testid="theme-dark"
        aria-label="Dark theme"
        :aria-checked="theme === DARK_THEME ? 'true' : 'false'"
        :class="{ 'ring-1 ring-links': theme === DARK_THEME }"
        class="flex items-center justify-center p-1 rounded-md text-primary hover:bg-hover-component/100 transition-colors"
        @click="choose(DARK_THEME)"
        @keydown="handleKeydown($event, 1)"
      >
        <svg class="w-6 h-6 lg:w-4 lg:h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path
            d="M12.1 22C10.7 22 9.3875 21.7333 8.1625 21.2C6.9375 20.6667 5.87083 19.9458 4.9625 19.0375C4.05417 18.1292 3.33333 17.0625 2.8 15.8375C2.26667 14.6125 2 13.3 2 11.9C2 9.46667 2.775 7.32083 4.325 5.4625C5.875 3.60417 7.85 2.45 10.25 2C9.95 3.65 10.0417 5.2625 10.525 6.8375C11.0083 8.4125 11.8417 9.79167 13.025 10.975C14.2083 12.1583 15.5875 12.9917 17.1625 13.475C18.7375 13.9583 20.35 14.05 22 13.75C21.5667 16.15 20.4167 18.125 18.55 19.675C16.6833 21.225 14.5333 22 12.1 22ZM12.1 20C13.5667 20 14.925 19.6333 16.175 18.9C17.425 18.1667 18.4083 17.1583 19.125 15.875C17.6917 15.7417 16.3333 15.3792 15.05 14.7875C13.7667 14.1958 12.6167 13.3917 11.6 12.375C10.5833 11.3583 9.78333 10.2083 9.2 8.925C8.61667 7.64167 8.25833 6.28333 8.125 4.85C6.84167 5.56667 5.8375 6.55417 5.1125 7.8125C4.3875 9.07083 4.025 10.4333 4.025 11.9C4.025 14.15 4.8125 16.0625 6.3875 17.6375C7.9625 19.2125 9.86667 20 12.1 20Z"
            fill="rgb(var(--color-text-links))"
          />
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup>
  // One prop: the role the surrounding presentation gives each theme icon. The
  // desktop popover supplies `menuitemradio`, the mobile card supplies `radio`.
  // Everything else about the row, including the ring and the checked state, is
  // shared, so the two presentations cannot disagree.
  import { ref } from 'vue';
  import { applyTheme, DARK_THEME, LIGHT_THEME } from '../theme.js';

  const props = defineProps({
    itemRole: {
      type: String,
      default: undefined,
    },
  });

  const lightRef = ref(null);
  const darkRef = ref(null);

  const ORDER = [LIGHT_THEME, DARK_THEME];
  const REFS = [lightRef, darkRef];

  // Read the document in setup, before the first render, so the row's first paint
  // already shows the theme the page renders rather than whatever the shared ref
  // held from an earlier mount.
  readTheme();

  function choose(next) {
    applyTheme(next);
    theme.value = next;
  }

  // ArrowLeft/ArrowUp step back, ArrowRight/ArrowDown step forward, and both
  // wrap, following the ARIA radiogroup pattern. The radiogroup selects the icon
  // it moves to. The desktop popover keeps its menu semantics, where the arrows
  // only move focus and the visitor selects with Enter or Space.
  function handleKeydown(event, index) {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) return;

    event.preventDefault();
    // Consumed here, so the desktop popover's own key model does not also move
    // focus. Keys this row leaves alone still bubble to the popover.
    event.stopPropagation();

    const next = (index + step + ORDER.length) % ORDER.length;
    REFS[next].value?.focus();
    if (props.itemRole === 'radio') choose(ORDER[next]);
  }
</script>
