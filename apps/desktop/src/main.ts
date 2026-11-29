import { mount } from "svelte";
import App from "./App.svelte";
import { detectPlatform } from "./lib/platform/glyphs";
import { applyTheme, watchSystemTheme } from "./lib/theme/apply";
import "./app.css";

document.documentElement.dataset.os = detectPlatform();
// Before the first paint, from the OS appearance. The stored preference (which
// may be an explicit Light or Dark) is applied as soon as preferences load.
applyTheme("system");
watchSystemTheme();

const app = mount(App, { target: document.getElementById("app")! });

export default app;
