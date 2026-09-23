import { ScrollView, Text, View } from "react-native";
import { Ionicons } from "../../lib/icons";
import { colors, styles } from "../theme";

const payouts = [
  ["Boluwatife A. · G-Class", "Hire started Sep 19", "₦240,300", "In escrow"],
  ["Chidi O. · Camry", "Hire started Aug 2", "₦62,160", "Paid"],
  ["Grace E. · Kia Rio", "Hire started Jul 15", "₦40,590", "Paid"],
] as const;

export function EarningsScreen() {
  return (
    <View style={styles.earningsPage}>
      <ScrollView contentContainerStyle={styles.earningsContent}>
        <View style={styles.earningsHeader}>
          <View>
            {/* <Text style={styles.earningsLogo}>
              Airgo<Text style={styles.earningsLogoAccent}>.ng</Text>
            </Text> */}
            <Text style={styles.earningsTitle}>Earnings</Text>
          </View>
          {/* <Ionicons name="chatbubble-outline" size={28} color={colors.muted} /> */}
        </View>
        <View style={styles.earningsEscrow}>
          <Text style={styles.earningsEscrowLabel}>Held in escrow</Text>
          <Text style={styles.earningsEscrowValue}>₦240,300</Text>
          <View style={styles.earningsRelease}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color="#d9d7ff"
            />
            <Text style={styles.earningsReleaseText}>
              Released 1 hour after each hire starts
            </Text>
          </View>
        </View>
        <View style={styles.earningsStats}>
          <Stat value="₦180,000" label="Paid this month" />
          <Stat value="4" label="Hires paid out" />
        </View>
        <Text style={styles.earningsSectionTitle}>Payout history</Text>
        <View style={styles.payoutCard}>
          {payouts.map(([name, date, amount, status], index) => (
            <View
              key={name}
              style={[
                styles.payoutRow,
                index < payouts.length - 1 && styles.payoutDivider,
              ]}
            >
              <View>
                <Text style={styles.payoutName}>{name}</Text>
                <Text style={styles.payoutDate}>{date}</Text>
              </View>
              <View>
                <Text style={styles.payoutAmount}>{amount}</Text>
                <Text
                  style={[
                    styles.payoutStatus,
                    status === "In escrow" && styles.payoutEscrow,
                  ]}
                >
                  {status}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.earningsStat}>
      <Text style={styles.earningsStatValue}>{value}</Text>
      <Text style={styles.earningsStatLabel}>{label}</Text>
    </View>
  );
}
