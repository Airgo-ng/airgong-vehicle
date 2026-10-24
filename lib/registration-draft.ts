import { File, Paths } from "expo-file-system";
import * as SecureStore from "expo-secure-store";

/**
 * Keeps a partner's unfinished sign-up on the phone. Some Android phones close Airgo Drive while the
 * person is in the file or photo picker (to free memory); without this, everything they had entered
 * was lost and they landed back on "Become a partner". The password is kept in the phone's secure
 * store, everything else (including the chosen photos) in the app's private storage.
 */
const DRAFT_FILE = "registration-draft.json";
const SECRET_KEY = "airgo-registration-secret";
const PENDING_FILE = "registration-pending-pick.json";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

type Secret = { password?: string; confirmation?: string };

const draftFile = () => new File(Paths.document, DRAFT_FILE);
const pendingFile = () => new File(Paths.document, PENDING_FILE);

function writeText(file: File, text: string) {
  if (!file.exists) file.create();
  file.write(text);
}

export async function saveDraft<T extends Secret>(draft: T) {
  try {
    const { password, confirmation, ...rest } = draft;
    writeText(draftFile(), JSON.stringify({ savedAt: Date.now(), draft: rest }));
    await SecureStore.setItemAsync(SECRET_KEY, JSON.stringify({ password: password || "", confirmation: confirmation || "" }));
  } catch {
    // Saving is a safety net only; the sign-up still works without it.
  }
}

export async function loadDraft<T>(): Promise<Partial<T> | null> {
  try {
    const file = draftFile();
    if (!file.exists) return null;
    const saved = JSON.parse(await file.text()) as { savedAt?: number; draft?: Partial<T> };
    if (!saved.draft || !saved.savedAt || Date.now() - saved.savedAt > MAX_AGE_MS) {
      await clearDraft();
      return null;
    }
    const secret = JSON.parse((await SecureStore.getItemAsync(SECRET_KEY)) || "{}") as Secret;
    return { ...saved.draft, password: secret.password || "", confirmation: secret.confirmation || "" } as Partial<T>;
  } catch {
    return null;
  }
}

export async function clearDraft() {
  try {
    const file = draftFile();
    if (file.exists) file.delete();
  } catch {}
  await SecureStore.deleteItemAsync(SECRET_KEY).catch(() => undefined);
}

/**
 * Which photo the person was choosing ("photo", "vehicle" or "doc:<title>"), written just before the
 * photo picker opens. If Android closes the app meanwhile, the chosen photo can still be collected
 * when they come back (see ImagePicker.getPendingResultAsync).
 */
export function markPendingPick(slot: string | null) {
  try {
    const file = pendingFile();
    if (slot) writeText(file, JSON.stringify({ slot, at: Date.now() }));
    else if (file.exists) file.delete();
  } catch {}
}

export async function takePendingPick(): Promise<string | null> {
  try {
    const file = pendingFile();
    if (!file.exists) return null;
    const saved = JSON.parse(await file.text()) as { slot?: string; at?: number };
    file.delete();
    return saved.slot && saved.at && Date.now() - saved.at < 60 * 60 * 1000 ? saved.slot : null;
  } catch {
    return null;
  }
}
