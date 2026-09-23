import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuth } from "../context/auth-context";
import {
  driverApi,
  type DriverProfile,
  type DriverWallet,
  type WalletTransaction,
} from "../lib/driver-api";
import { Ionicons } from "../lib/icons";
import { colors, styles } from "./theme";

function money(value: number) {
  return `₦${Math.round(Number(value) || 0).toLocaleString()}`;
}

function transactionDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
}

export function WalletScreen() {
  const { token, user } = useAuth();
  const [wallet, setWallet] = useState<DriverWallet | null>(null);
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    if (!token) return;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const [nextWallet, nextProfile] = await Promise.all([
        driverApi.wallet(token),
        driverApi.profile(token),
      ]);
      setWallet(nextWallet);
      setProfile(nextProfile);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your earnings wallet.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const name = profile?.driver.name || user?.name || "Driver";
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return (
    <View style={styles.walletPage}>
      <View style={styles.walletHeader}>
        <Text style={styles.walletLogo}>Airgo<Text style={styles.logoAccent}>.</Text><Text style={styles.walletLogoAccent}>ng</Text> wallet</Text>
        <View style={styles.profilePill}>
          <View style={[styles.profilePhoto, local.profilePhoto]}><Text style={local.initials}>{initials || "A"}</Text></View>
          <Text numberOfLines={1} style={styles.profileName}>{name}</Text>
        </View>
      </View>
      {loading && !wallet ? (
        <View style={local.center}><ActivityIndicator color={colors.navy} size="large" /><Text style={local.loadingText}>Loading earnings…</Text></View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.walletContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
          showsVerticalScrollIndicator={false}
        >
          {error ? <View style={local.error}><Ionicons name="alert-circle-outline" size={18} color="#b42318" /><Text style={local.errorText}>{error}</Text></View> : null}
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Pending earnings</Text>
            <Text style={styles.balanceAmount}>{money(wallet?.balance || 0)}</Text>
            <View style={styles.activeRow}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#75e1ae" />
              <Text style={styles.activeText}>Held securely until payout</Text>
            </View>
          </View>

          <View style={local.summaryRow}>
            <WalletStat label="Paid" value={money(wallet?.summary.paid || 0)} />
            <WalletStat label="Total earned" value={money(wallet?.summary.totalEarnings || 0)} />
            <WalletStat label="Failed" value={money(wallet?.summary.failed || 0)} danger={(wallet?.summary.failed || 0) > 0} />
          </View>

          <View style={styles.walletInfo}>
            <View style={styles.infoTitleRow}>
              <Ionicons name="shield-checkmark-outline" size={16} color={colors.navy} />
              <Text style={styles.infoTitle}>Escrow earnings wallet</Text>
            </View>
            <Text style={local.infoCopy}>Customer payments are held securely. Pending earnings move to paid after Airgo releases the driver payout.</Text>
          </View>

          <Text style={styles.recentTitle}>Recent payouts</Text>
          {wallet?.transactions.length ? (
            <View style={styles.transactionCard}>
              {wallet.transactions.map((transaction, index) => (
                <Transaction
                  key={transaction._id}
                  last={index === wallet.transactions.length - 1}
                  transaction={transaction}
                />
              ))}
            </View>
          ) : (
            <View style={local.empty}>
              <Ionicons name="wallet-outline" size={28} color={colors.muted} />
              <Text style={local.emptyTitle}>No payouts yet</Text>
              <Text style={local.emptyCopy}>Earnings from completed paid trips will appear here.</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function WalletStat({ danger = false, label, value }: { danger?: boolean; label: string; value: string }) {
  return <View style={local.stat}><Text style={[local.statValue, danger && local.danger]}>{value}</Text><Text style={local.statLabel}>{label}</Text></View>;
}

function Transaction({ last, transaction }: { last: boolean; transaction: WalletTransaction }) {
  const status = transaction.payoutStatus === "success"
    ? "Paid out"
    : transaction.payoutStatus === "processing"
      ? "Processing payout"
      : transaction.payoutStatus === "failed"
        ? "Payout failed"
        : "Pending payout";
  return (
    <View style={[styles.transactionRow, !last && styles.transactionDivider]}>
      <View style={local.transactionCopy}>
        <Text style={styles.transactionTitle}>{status}</Text>
        <Text style={styles.transactionDate}>{transactionDate(transaction.createdAt)}</Text>
      </View>
      <Text style={[styles.transactionAmount, transaction.payoutStatus !== "failed" && styles.positiveAmount]}>{money(transaction.driverPayoutAmount)}</Text>
    </View>
  );
}

const local = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 12, color: colors.muted },
  profilePhoto: { alignItems: "center", justifyContent: "center", backgroundColor: colors.navy },
  initials: { color: colors.white, fontSize: 9, fontWeight: "700" },
  error: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 12, backgroundColor: "#fff1f0" },
  errorText: { flex: 1, color: "#b42318", fontSize: 13 },
  summaryRow: { flexDirection: "row", gap: 10 },
  stat: { flex: 1, minHeight: 92, justifyContent: "center", alignItems: "center", padding: 10, borderRadius: 16, backgroundColor: colors.white },
  statValue: { color: colors.ink, fontSize: 14, fontWeight: "700", textAlign: "center" },
  statLabel: { marginTop: 7, color: colors.muted, fontSize: 11, textAlign: "center" },
  danger: { color: "#b42318" },
  infoCopy: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  transactionCopy: { flex: 1, marginRight: 12 },
  empty: { alignItems: "center", padding: 30, borderRadius: 20, backgroundColor: colors.white },
  emptyTitle: { marginTop: 10, color: colors.ink, fontSize: 16, fontWeight: "600" },
  emptyCopy: { marginTop: 7, color: colors.muted, textAlign: "center", lineHeight: 20 },
});
