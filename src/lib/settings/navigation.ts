export const SETTINGS_TABS = [
  { value: "account", label: "Account" },
  { value: "notifications", label: "Notifications" },
  { value: "privacy", label: "Privacy" },
  { value: "appearance", label: "Appearance" },
  { value: "subscription", label: "Subscription" },
] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number]["value"];

export function parseSettingsSelection(params: Record<string, string | string[] | undefined>): { tab: SettingsTab; invalid: boolean; activityWasReset: boolean } {
  const selected = SETTINGS_TABS.find(tab => tab.value === params.tab);
  return {
    tab: selected?.value ?? "account",
    invalid: params.tab !== undefined && !selected,
    activityWasReset: params.status === "activity-reset",
  };
}

export function settingsHref(tab: SettingsTab) {
  return tab === "account" ? "/settings" : `/settings?tab=${tab}`;
}
