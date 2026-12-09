<template>
  <ul
    class="absolute list-none ml-0 flex flex-col border rounded-lg bg-secondary border-primary shadow-lg gap-0"
    :class="maxHeight ? 'overflow-y-auto' : ''"
    :style="maxHeight ? { maxHeight } : undefined"
    :role="role"
  >
    <slot></slot>
  </ul>
</template>

<script setup>
defineProps({
  role: {
    type: String,
    default: undefined,
  },
  maxHeight: {
    type: String,
    default: undefined,
  },
});
</script>
