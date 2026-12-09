<template>
  <li role="presentation" class="px-1 pt-1 last:pb-1">
    <button
      type="button"
      :role="role"
      :aria-selected="selected === undefined ? undefined : String(selected)"
      v-bind="$attrs"
      class="flex items-center gap-3 w-full px-3 py-2.5 text-left rounded-md hover:bg-hover-component/100 transition-colors text-primary"
    >
      <span v-if="$slots.icon" class="flex items-center justify-center w-7 h-7 rounded-md border border-primary bg-primary shrink-0 text-primary">
        <slot name="icon"></slot>
      </span>
      <span v-if="description" class="flex flex-col grow">
        <span class="text-xs font-medium"><slot>{{ label }}</slot></span>
        <span class="text-xs text-terciary">{{ description }}</span>
      </span>
      <span v-else class="text-xs font-medium grow"><slot>{{ label }}</slot></span>
      <svg
        v-if="selected !== undefined"
        class="w-3 h-3 shrink-0"
        :class="selected ? '' : 'invisible'"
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
    </button>
  </li>
</template>

<script setup>
defineOptions({ inheritAttrs: false });

defineProps({
  role: {
    type: String,
    default: undefined,
  },
  label: {
    type: String,
    default: undefined,
  },
  description: {
    type: String,
    default: undefined,
  },
  selected: {
    type: Boolean,
    default: undefined,
  },
});
</script>
