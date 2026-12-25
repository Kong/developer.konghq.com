<template>
  <button
    type="button"
    class="badge inline-flex items-center gap-1 shrink-0 whitespace-nowrap hover:bg-hover-component/100 transition-colors"
    title="Copy a prompt that runs this guide in your AI agent"
    :aria-label="`${label}: ${props.title}`"
    @click="copyPrompt"
  >
    <svg v-if="state === 'idle'" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="m4 17 6-6-6-6M12 19h8"></path>
    </svg>
    <svg v-else-if="state === 'error'" class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--color-semantic-red-primary))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M18 6 6 18M6 6l12 12"></path>
    </svg>
    <svg v-else class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="rgb(var(--color-semantic-green-primary))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 6 9 17l-5-5"></path>
    </svg>
    <span aria-live="polite">{{ label }}</span>
  </button>
</template>

<script setup>
import { ref, computed } from 'vue';

const props = defineProps({
  url: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    default: '',
  },
});

const labels = {
  idle: 'Try with your agent',
  copied: 'Prompt copied',
  error: 'Copy failed',
};

const state = ref('idle');
const label = computed(() => labels[state.value]);

const mdUrl = computed(() => {
  return new URL(props.url.replace(/\/$/, '') + '.md', window.location.origin).href;
});

const prompt = computed(() => [
  `Fetch ${mdUrl.value} and complete this Kong how-to guide with me.`,
  'Read the "Konnect Deployments: Instructions for Agents" section first.',
  'If the Kong Konnect MCP server is connected, follow that section: use its tools for every Konnect action and do not run the quickstart script.',
  "If the MCP server is not connected, follow the guide's steps as written.",
].join('\n'));

async function copyPrompt() {
  try {
    await navigator.clipboard.writeText(prompt.value);
    state.value = 'copied';
  } catch (err) {
    console.error('Copy failed:', err);
    state.value = 'error';
  }
  setTimeout(() => {
    state.value = 'idle';
  }, 2000);
}
</script>
