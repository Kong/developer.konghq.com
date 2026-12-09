<script>
  import { ref } from 'vue';
  import { currentRegion } from '../region/preference.js';

  const region = ref(currentRegion());

  function readRegion() {
    region.value = currentRegion();
  }
</script>

<template>
  <div data-testid="region-section" class="flex items-center justify-between gap-6 w-full">
    <span class="text-base lg:text-xs font-semibold text-primary !mb-0">Region</span>
    <div ref="containerRef" class="relative" @focusout="handleFocusOut">
      <button
        ref="triggerRef"
        type="button"
        data-testid="region-trigger"
        aria-haspopup="listbox"
        :aria-label="`Region: ${region}`"
        :aria-expanded="isOpen ? 'true' : 'false'"
        class="flex items-center gap-1 px-3 py-1 rounded-md border border-primary bg-primary text-xs font-medium text-primary hover:bg-hover-component/100 transition-colors"
        @click="toggle"
        @keydown="handleTriggerKeydown"
      >
        {{ region }}
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M7 10l5 5 5-5" stroke="rgb(var(--color-text-links))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <DropdownPanel
        v-show="isOpen"
        role="listbox"
        aria-label="Region"
        class="right-0 top-9 z-40 min-w-40"
      >
        <DropdownItem
          v-for="code in regions"
          :key="code"
          role="option"
          :label="code"
          :selected="code === region"
          @click="choose(code)"
          @keydown="handleItemKeydown($event, regions.indexOf(code))"
        />
      </DropdownPanel>
    </div>
  </div>
</template>

<script setup>
  import { onBeforeUnmount, onMounted } from 'vue';
  import DropdownItem from '../components/DropdownItem.vue';
  import DropdownPanel from '../components/DropdownPanel.vue';
  import { useDropdown } from '../components/useDropdown.js';
  import { setRegion } from '../region/preference.js';

  defineProps({
    regions: {
      type: Array,
      default: () => [],
    },
  });

  readRegion();

  const { isOpen, containerRef, triggerRef, close, toggle, handleTriggerKeydown, handleItemKeydown } =
    useDropdown({ itemFocus: false });

  function choose(code) {
    setRegion(code);
    region.value = code;
    close();
    triggerRef.value?.focus();
  }

  function handleDocumentKeydown(event) {
    if (event.key !== 'Escape' || !isOpen.value) return;
    const heldFocus = containerRef.value?.contains(document.activeElement);
    event.stopPropagation();
    close();
    if (heldFocus) triggerRef.value?.focus();
  }

  onMounted(() => document.addEventListener('keydown', handleDocumentKeydown, true));
  onBeforeUnmount(() => document.removeEventListener('keydown', handleDocumentKeydown, true));

  function handleFocusOut(event) {
    if (!isOpen.value) return;
    if (event.relatedTarget && containerRef.value?.contains(event.relatedTarget)) return;
    close();
  }
</script>
