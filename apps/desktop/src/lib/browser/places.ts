import type { IconName } from "../../components/common/icon-paths";

export type Place = {
  id: string;
  label: string;
  icon: IconName;
  path: string;
};

/**
 * The standard local locations offered by the local pane's More menu. `home` is
 * the resolved home directory, so the entries are real paths the local listing
 * can open rather than shell shorthand.
 */
export function localPlaces(home: string): Place[] {
  if (!home) {
    return [];
  }
  const separator = home.includes("\\") && !home.includes("/") ? "\\" : "/";
  const root = home.replace(/[\\/]+$/, "");
  const join = (segment: string) => `${root}${separator}${segment}`;
  return [
    { id: "home", label: "Home", icon: "home", path: root },
    { id: "desktop", label: "Desktop", icon: "desktop", path: join("Desktop") },
    { id: "downloads", label: "Downloads", icon: "download", path: join("Downloads") },
    { id: "documents", label: "Documents", icon: "document", path: join("Documents") }
  ];
}
