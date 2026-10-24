import * as SecureStore from "expo-secure-store";

const KEY = "airgo-drive-welcome-seen";

/** Whether the welcome slides have been shown on this phone (they appear once). */
export async function hasSeenWelcome() {
  try {
    return (await SecureStore.getItemAsync(KEY)) === "1";
  } catch {
    return true; // never trap anyone on the slides
  }
}

export async function markWelcomeSeen() {
  await SecureStore.setItemAsync(KEY, "1").catch(() => undefined);
}
