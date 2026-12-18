import { createApp } from "vue";
import ConfigurationMenu from "~/javascripts/apps/ConfigurationMenu.vue";

const mountEl = document.querySelector(".configuration-menu-mount");

if (mountEl) {
  const regions = mountEl.dataset.regions ? mountEl.dataset.regions.split(",") : [];
  createApp(ConfigurationMenu, { regions }).mount(mountEl);
}
