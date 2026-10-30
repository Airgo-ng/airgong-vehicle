import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import { DriverAvatar } from "./driver-avatar";
import {
  driverApi,
  type PrepaidWallet,
  type PrepaidWalletTransaction,
} from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { colors, styles } from "./theme";

function money(value: number) {
  return `₦${Math.round(Number(value) || 0).toLocaleString()}`;
}

function transactionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const time = date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).toLowerCase();
  if (date.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** Figma W1 Wallet / W3 Wallet too low. */
export function WalletScreen() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState<PrepaidWallet | null>(null);
  const [name, setName] = useState(user?.name || "Driver");
  const [photo, setPhoto] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [moving, setMoving] = useState(false);
  const [notice, setNotice] = useState("");
  const [showBonusHistory, setShowBonusHistory] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true);
    setError("");
    try {
      const [nextWallet, profile] = await Promise.all([
        driverApi.wallet(token),
        driverApi.profile(token).catch(() => null),
      ]);
      setWallet(nextWallet.driverWallet || null);
      if (profile?.driver.name) setName(profile.driver.name);
      if (profile) setPhoto(profile.driver.profileImageUrl || "");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your wallet.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  // Reload whenever the tab opens, so a top-up or a new commission shows straight away.
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const balance = wallet?.balance || 0;
  const minimum = wallet?.minimumOnlineBalance || 300;
  const minimumTopUp = wallet?.minimumTopUp || 1000;
  const ratePercent = Math.round((wallet?.commissionRate ?? 0.11) * 100);
  const isInactive = balance <= minimum;
  const firstName = name.split(/\s+/)[0] || "Driver";
  const transactions = wallet?.transactions || [];
  const bonusBalance = wallet?.bonus?.balance || 0;
  const bonusTransactions = wallet?.bonus?.transactions || [];

  // Bonus wallet → main wallet (all of it), after the driver confirms.
  const moveBonus = () => {
    if (!token || !bonusBalance || moving) return;
    Alert.alert(
      "Move bonus to main wallet?",
      `${money(bonusBalance)} will be added to your main wallet and can be used for commissions.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Move",
          onPress: async () => {
            setMoving(true);
            setError("");
            try {
              const result = await driverApi.moveBonus(token);
              setNotice(result.message);
              await load();
            } catch (reason) {
              setError(reason instanceof Error ? reason.message : "Could not move your bonus.");
            } finally {
              setMoving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={styles.walletPage}>
      <View style={styles.walletHeader}>
        <Text style={styles.walletLogo}>
          Airgo<Text style={styles.logoAccent}>.</Text>
          <Text style={styles.walletLogoAccent}>ng</Text> wallet
        </Text>
        <View style={styles.profilePill}>
          <DriverAvatar name={name} photo={photo} size={96} style={[styles.profilePhoto, local.profilePhoto]} textStyle={local.initials} />
          <Text numberOfLines={1} style={styles.profileName}>{firstName}</Text>
        </View>
      </View>
      {loading && !wallet ? (
        <View style={local.center}><ActivityIndicator color={colors.navy} size="large" /></View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.walletContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
          showsVerticalScrollIndicator={false}
        >
          {error ? <View style={local.error}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorText}>{error}</Text></View> : null}

          <View style={[styles.balanceCard, isInactive && styles.inactiveBalanceCard]}>
            <Text style={styles.balanceLabel}>Wallet balance</Text>
            <Text style={styles.balanceAmount}>{money(balance)}</Text>
            <View style={styles.activeRow}>
              <Ionicons
                name={isInactive ? "alert-circle-outline" : "checkmark-circle-outline"}
                size={15}
                color={isInactive ? colors.white : "#75e1ae"}
              />
              <Text style={styles.activeText}>
                {isInactive ? "Inactive · you cannot see ride requests" : "Active · you can accept rides"}
              </Text>
            </View>
          </View>

          {notice ? <View style={local.notice}><Ionicons name="checkmark-circle-outline" size={18} color={colors.green} /><Text style={local.noticeText}>{notice}</Text></View> : null}

          {/* Always shown (₦0 until the first bonus) so drivers know where Airgo bonuses go. */}
          {wallet?.bonus ? (
            <View style={local.bonusCard}>
              <View style={local.bonusTop}>
                <View style={local.bonusIcon}><Ionicons name="pricetag-outline" size={18} color={colors.green} /></View>
                <View style={local.bonusCopy}>
                  <Text style={local.bonusLabel}>Bonus wallet</Text>
                  <Text style={local.bonusAmount}>{money(bonusBalance)}</Text>
                </View>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !bonusBalance || moving }}
                  disabled={!bonusBalance || moving}
                  onPress={moveBonus}
                  style={[local.moveButton, (!bonusBalance || moving) && local.moveButtonDisabled]}
                >
                  {moving ? <ActivityIndicator color={colors.white} size="small" /> : <Text style={local.moveText}>Move to main</Text>}
                </TouchableOpacity>
              </View>
              <Text style={local.bonusHint}>
                {bonusBalance > 0 || bonusTransactions.length
                  ? "Bonuses from Airgo, like the welcome-offer share of a fare. Move them to your main wallet any time."
                  : "No bonuses yet. When a customer rides with an Airgo welcome offer, Airgo pays its share of the fare here, and you can move it to your main wallet."}
              </Text>
              {bonusTransactions.length ? (
                <TouchableOpacity accessibilityRole="button" onPress={() => setShowBonusHistory((open) => !open)} style={local.historyToggle}>
                  <Text style={local.historyToggleText}>{showBonusHistory ? "Hide bonus history" : "Show bonus history"}</Text>
                  <Ionicons name="chevron-down" size={16} color={colors.navy} style={showBonusHistory ? local.chevronOpen : undefined} />
                </TouchableOpacity>
              ) : null}
              {showBonusHistory ? (
                <View style={local.bonusHistory}>
                  {bonusTransactions.map((item, index) => (
                    <Transaction key={item._id} item={item} last={index === bonusTransactions.length - 1} />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {isInactive ? (
            <View style={styles.walletWarning}>
              <View style={styles.warningTitleRow}>
                <Ionicons name="alert-circle-outline" size={15} color={colors.alert} />
                <Text style={styles.warningTitle}>Top up at least {money(minimumTopUp)} to start working again</Text>
              </View>
              <Text style={styles.warningCopy}>
                Your wallet balance is too low to see and accept ride requests.
              </Text>
            </View>
          ) : null}

          <TouchableOpacity accessibilityRole="button" style={styles.topUpButton} onPress={() => router.push("/wallet-top-up")}>
            <Text style={styles.topUpButtonText}>{isInactive ? "Top up now" : "Top up wallet"}</Text>
          </TouchableOpacity>

          {!isInactive ? (
            <>
              <View style={styles.walletInfo}>
                <View style={styles.infoTitleRow}>
                  <Ionicons name="shield-checkmark-outline" size={16} color={colors.navy} />
                  <Text style={styles.infoTitle}>How your wallet works</Text>
                </View>
                {[
                  `Airgo takes ${ratePercent}% from your wallet each time you accept a job`,
                  "Passengers pay you directly at the end of the trip",
                  `Minimum top-up is ${money(minimumTopUp)}`,
                  "Cancelled jobs are refunded to your wallet",
                ].map((item) => (
                  <View style={styles.bulletRow} key={item}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={[styles.bulletText, local.bulletText]}>{item}</Text>
                  </View>
                ))}
              </View>

              <Text style={styles.recentTitle}>Recent</Text>
              {transactions.length ? (
                <View style={styles.transactionCard}>
                  {transactions.map((item, index) => (
                    <Transaction key={item._id} item={item} last={index === transactions.length - 1} />
                  ))}
                </View>
              ) : (
                <View style={local.empty}>
                  <Ionicons name="wallet-outline" size={28} color={colors.muted} />
                  <Text style={local.emptyCopy}>Top ups, commissions and refunds will appear here.</Text>
                </View>
              )}
            </>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function Transaction({ item, last }: { item: PrepaidWalletTransaction; last: boolean }) {
  // A move is a credit on the main wallet and a debit on the bonus wallet.
  const credit = item.type === "topup" || item.type === "refund" || item.type === "bonus"
    || (item.type === "transfer" && item.wallet !== "bonus") || (item.type === "adjustment" && item.amount > 0);
  const title = item.type === "topup"
    ? item.status === "failed" ? "Top up failed" : "Top up"
    : item.description || (item.type === "refund" ? "Refund · cancelled trip" : "Commission");
  const amount = `${credit ? "+" : "−"} ${money(Math.abs(item.amount))}`;
  return (
    <View style={[styles.transactionRow, !last && styles.transactionDivider]}>
      <View style={local.transactionCopy}>
        <Text style={styles.transactionTitle}>{title}</Text>
        <Text style={styles.transactionDate}>{transactionDate(item.createdAt)}</Text>
      </View>
      <Text style={[styles.transactionAmount, credit && item.status === "success" && styles.positiveAmount]}>
        {item.status === "failed" ? money(item.amount) : amount}
      </Text>
    </View>
  );
}

const local = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  profilePhoto: { alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  initials: { color: colors.white, fontSize: 9, fontWeight: "700" },
  error: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#fff1f0" },
  errorText: { flex: 1, color: "#b42318", fontSize: 13 },
  bulletText: { lineHeight: 20, paddingTop: 4 },
  transactionCopy: { flex: 1, marginRight: 12 },
  notice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#e6f5ef" },
  noticeText: { flex: 1, color: "#14532d", fontSize: 13 },
  bonusCard: { backgroundColor: colors.white, borderRadius: 22, padding: 16, gap: 10, borderWidth: 1, borderColor: "#cfe9dc" },
  bonusTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  bonusIcon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: "#e6f5ef" },
  bonusCopy: { flex: 1 },
  bonusLabel: { color: colors.muted, fontSize: 13 },
  bonusAmount: { color: colors.ink, fontSize: 24, fontWeight: "600", marginTop: 2 },
  moveButton: { backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, minWidth: 112, alignItems: "center" },
  moveButtonDisabled: { opacity: 0.45 },
  moveText: { color: colors.white, fontSize: 14, fontWeight: "600" },
  bonusHint: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  historyToggle: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingVertical: 4 },
  historyToggleText: { color: colors.navy, fontSize: 13, fontWeight: "600" },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  bonusHistory: { borderTopWidth: 1, borderTopColor: "#eef0f3" },
  empty: { alignItems: "center", padding: 28, borderRadius: 20, backgroundColor: colors.white },
  emptyCopy: { marginTop: 10, color: colors.muted, textAlign: "center", lineHeight: 20 },
});
