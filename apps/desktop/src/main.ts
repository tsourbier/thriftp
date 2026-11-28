import { mount } from "svelte";
import App from "./App.svelte";
import { detectPlatform } from "./lib/platform/glyphs";
import { applyTheme } from "./lib/theme/apply";
import "./app.css";

document.documentElement.dataset.os = detectPlatform();
applyTheme("system");

const app = mount(App, { target: document.getElementById("app")! });

export default app;
