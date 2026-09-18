// @ts-nocheck
// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { RideRequestCard } from "./ride-request-card";
import { colors, responsive, styles } from "./theme";
import { useWallet } from "../context/wallet-context";

export function RequestsScreen() {
  const router = useRouter();
  const { balance } = useWallet();

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  return (
    <View style={styles.requestsPage}>
      <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
        <View
          style={[
            styles.requestsHeader,
            { paddingHorizontal: responsive.horizontal },
          ]}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={goBack}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color={colors.ink} />
          </TouchableOpacity>
          <Text style={styles.requestsTitle}>Ride requests</Text>
        </View>
        <View
          style={[
            styles.walletSummary,
            { marginHorizontal: responsive.horizontal },
          ]}
        >
          <Ionicons name="wallet-outline" size={24} color={colors.green} />
          <View style={styles.walletSummaryCopy}>
            <Text style={styles.walletSummaryTitle}>
              Wallet ₦{balance.toLocaleString()}
            </Text>
            <Text style={styles.walletSummarySub}>
              Airgo takes ₦385 when you accept
            </Text>
          </View>
          <Text style={styles.walletSummaryTopUp}>Top up</Text>
        </View>
        <View
          style={[
            styles.requestsSection,
            { paddingHorizontal: responsive.horizontal },
          ]}
        >
          <View style={styles.requestsSectionHeader}>
            <Text style={styles.newRequests}>New requests</Text>
            <Text style={styles.nearby}>3 nearby</Text>
          </View>
          <RideRequestCard variant="first" />
          <RideRequestCard variant="second" />
          <RideRequestCard variant="first" />
        </View>
      </ScrollView>
    </View>
  );
}
