import Ionicons from '@expo/vector-icons/Ionicons';
import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Platform, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { API_URL } from '../../lib/env';

// Asks people on an old build to update from the Play Store. The admin sets the build everyone should be on
// (Admin → App updates); the app sends its own build number and the server says whether to ask.
const APP = 'vehicle';
const APP_NAME = 'Airgo Drive';
const PACKAGE_NAME = 'ng.airgo.drive';
const FONT: { bold?: string; medium?: string; regular?: string } = {}; // Drive uses the system font

const RECHECK_MS = 6 * 60 * 60 * 1000; // after "Later", ask again on the next open after this long
const TIMEOUT_MS = 10000;

type UpdateInfo = {
  updateAvailable: boolean;
  required: boolean;
  latestBuild: number;
  message: string;
  storeUrl: string;
  marketUrl: string;
};

const storeUrl = `https://play.google.com/store/apps/details?id=${PACKAGE_NAME}`;
const marketUrl = `market://details?id=${PACKAGE_NAME}`;

function currentBuild() {
  const build = Number(Application.nativeBuildVersion);
  return Number.isInteger(build) && build > 0 ? build : 0;
}

function canCheck() {
  return Platform.OS === 'android'
    && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient // Expo Go has its own build number
    && currentBuild() > 0;
}

/** Opens this app's Play Store page (the Play Store app if it is there, else the website). */
export async function openStoreListing(info?: Pick<UpdateInfo, 'marketUrl' | 'storeUrl'>) {
  try {
    await Linking.openURL(info?.marketUrl || marketUrl);
  } catch {
    await Linking.openURL(info?.storeUrl || storeUrl).catch(() => undefined);
  }
}

/** For "update available" push notifications: opens the Play Store if this phone is still on an older build. */
export function openUpdateFromNotification(data: Record<string, unknown> | undefined) {
  if (String(data?.type ?? '') !== 'app_update') return false;
  const target = Number(data?.build ?? 0);
  if (Platform.OS === 'android' && (!target || currentBuild() < target)) void openStoreListing();
  return true;
}

async function fetchUpdateInfo(): Promise<UpdateInfo | null> {
  const base = API_URL.endsWith('/') ? API_URL : `${API_URL}/`;
  const url = new URL('app-updates/check', base);
  url.searchParams.set('app', APP);
  url.searchParams.set('platform', Platform.OS);
  url.searchParams.set('build', String(currentBuild()));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url.toString(), { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) return null;
    const data = (await response.json()) as Partial<UpdateInfo>;
    if (!data?.updateAvailable) return null;
    return {
      updateAvailable: true,
      required: Boolean(data.required),
      latestBuild: Number(data.latestBuild) || 0,
      message: String(data.message || ''),
      storeUrl: String(data.storeUrl || storeUrl),
      marketUrl: String(data.marketUrl || marketUrl),
    };
  } catch {
    return null; // offline or server asleep: try again next time the app opens
  } finally {
    clearTimeout(timer);
  }
}

/** Mount once at the app root. Checks when the app opens and when it comes back to the foreground. */
export function AppUpdatePrompt() {
  const dark = useColorScheme() === 'dark';
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);
  const lastCheck = useRef(0);
  const dismissedAt = useRef(0);
  const checking = useRef(false);
  const required = useRef(false);

  const check = useCallback(async () => {
    if (!canCheck() || checking.current) return;
    checking.current = true;
    lastCheck.current = Date.now();
    try {
      const next = await fetchUpdateInfo();
      required.current = Boolean(next?.required);
      setInfo(next);
      if (!next) {
        setVisible(false);
        return;
      }
      const snoozed = !next.required && dismissedAt.current && Date.now() - dismissedAt.current < RECHECK_MS;
      setVisible(!snoozed);
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    void check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      // Required updates are re-checked every time; otherwise at most every few hours.
      if (required.current || Date.now() - lastCheck.current > RECHECK_MS) void check();
    });
    return () => subscription.remove();
  }, [check]);

  if (!info || !visible) return null;

  const later = () => {
    dismissedAt.current = Date.now();
    setVisible(false);
  };
  const colors = dark
    ? { card: '#16161F', title: '#FFFFFF', body: '#C9C9D6', soft: '#2A2A3A', later: '#C9C9D6' }
    : { card: '#FFFFFF', title: '#111111', body: '#555566', soft: '#EEF0FF', later: '#020181' };

  return (
    <Modal transparent animationType="fade" visible statusBarTranslucent onRequestClose={info.required ? () => undefined : later}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.card }]} accessibilityViewIsModal>
          <View style={[styles.iconWrap, { backgroundColor: colors.soft }]}>
            <Ionicons name="arrow-up-circle" size={40} color={dark ? '#FFB71C' : '#020181'} />
          </View>
          <Text style={[styles.title, { color: colors.title, fontFamily: FONT.bold }]}>
            {info.required ? `Update ${APP_NAME} to continue` : 'A new update is available'}
          </Text>
          <Text style={[styles.body, { color: colors.body, fontFamily: FONT.regular }]}>{info.message}</Text>
          {info.required ? (
            <Text style={[styles.note, { color: colors.body, fontFamily: FONT.regular }]}>
              This version is no longer supported. Update from the Play Store to keep using {APP_NAME}.
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => void openStoreListing(info)}
            style={({ pressed }) => [styles.update, pressed && styles.pressed]}
          >
            <Text style={[styles.updateLabel, { fontFamily: FONT.medium }]}>Update now</Text>
          </Pressable>
          {info.required ? null : (
            <Pressable accessibilityRole="button" onPress={later} style={styles.later} hitSlop={8}>
              <Text style={[styles.laterLabel, { color: colors.later, fontFamily: FONT.medium }]}>Later</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 14,
    alignItems: 'center',
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 19, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  body: { fontSize: 14.5, lineHeight: 21, textAlign: 'center' },
  note: { fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 10, opacity: 0.85 },
  update: {
    alignSelf: 'stretch',
    marginTop: 22,
    backgroundColor: '#FFB71C',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
  },
  pressed: { opacity: 0.85 },
  updateLabel: { fontSize: 16, fontWeight: '600', color: '#111111' },
  later: { alignSelf: 'stretch', paddingVertical: 14, alignItems: 'center' },
  laterLabel: { fontSize: 15, fontWeight: '600' },
});
