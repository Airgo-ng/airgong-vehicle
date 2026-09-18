// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { RideRequestCard } from "./ride-request-card";
import { colors, responsive, styles } from "./theme";

export function RequestsScreen() {
  return (
    <View style={styles.requestsPage}>
      <ScrollView contentContainerStyle={{ paddingBottom: 18 }}>
        <View
          style={[
            styles.requestsHeader,
            { paddingHorizontal: responsive.horizontal },
          ]}
        >
          <TouchableOpacity accessibilityLabel="Go back">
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
            <Text style={styles.walletSummaryTitle}>Wallet ₦8,450</Text>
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
