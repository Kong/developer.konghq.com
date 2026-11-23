import { createApp } from "vue";
import ConfigurationMenu from "~/javascripts/apps/ConfigurationMenu.vue";

const mountEl = document.querySelector(".configuration-menu-mount");

if (mountEl) {
  createApp(ConfigurationMenu).mount(mountEl);
}
