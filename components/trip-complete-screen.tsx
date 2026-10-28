import { Ionicons } from "../lib/icons";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { DriverBooking } from "../lib/driver-api";
import { CustomerRating } from "./customer-rating";
import { colors, styles } from "./theme";

const COMMISSION_RATE = 0.11;

function money(value: number) {
  return `₦${Math.round(Number(value) || 0).toLocaleString()}`;
}

/** Figma D6 "Trip earned": the passenger paid the driver directly; Airgo's share came from the wallet. */
export function TripCompleteScreen({ onBack, trip }: { onBack?: () => void; trip?: DriverBooking & { commissionAmount?: number } }) {
  const fare = Math.round(Number(String(trip?.totalPrice ?? "").replace(/[^0-9.]/g, "")) || 0);
  const commission = Number(trip?.commissionAmount) > 0 ? Math.round(Number(trip?.commissionAmount)) : Math.round(fare * COMMISSION_RATE);
  const net = Math.max(0, fare - commission);
  // Airgo welcome offer: the customer paid less and Airgo puts the difference in the driver's wallet.
  const offer = trip?.welcomeOffer && ["reserved", "held", "credited"].includes(trip.welcomeOffer.status) && trip.welcomeOffer.discount > 0
    ? trip.welcomeOffer : null;
  const received = offer ? offer.customerPays : fare;
  const passenger = trip?.clientName?.split(/\s+/)[0] || "The passenger";
  const insets = useSafeAreaInsets();
  return (
    // Scrolls on small phones now that the customer rating card is here too.
    <ScrollView
      style={{ flex: 1, backgroundColor: "#f7f8fa" }}
      contentContainerStyle={[styles.completeScreen, { flex: undefined, flexGrow: 1, paddingTop: insets.top + 48, paddingBottom: Math.max(24, insets.bottom + 16), justifyContent: "center", gap: 32 }]}
    >
      <View style={styles.completeContent}>
        <View style={styles.completeIcon}>
          <Ionicons name="checkmark" size={20} color={colors.green} />
        </View>
        <Text style={styles.completeAmount}>{money(net)} earned</Text>
        <Text style={styles.completeSubtitle}>
          {passenger} pays you {money(received)} directly, in cash or by transfer.{offer ? ` Airgo adds ${money(offer.discount)} to your bonus wallet (welcome offer).` : ""}
        </Text>
        <View style={styles.fareBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Received from {passenger}</Text>
            <Text style={styles.breakdownValue}>{money(received)}</Text>
          </View>
          {offer ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Added to your bonus wallet by Airgo ({offer.percent}% welcome offer)</Text>
              <Text style={styles.breakdownValue}>+ {money(offer.discount)}</Text>
            </View>
          ) : null}
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Taken from your wallet ({Math.round(COMMISSION_RATE * 100)}%)</Text>
            <Text style={styles.breakdownValue}>− {money(commission)}</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownTotal}>Net for this trip</Text>
            <Text style={styles.breakdownEarned}>{money(net)}</Text>
          </View>
        </View>
        {trip?._id ? <CustomerRating bookingId={trip._id} name={passenger === "The passenger" ? "your passenger" : passenger} /> : null}
      </View>
      <TouchableOpacity style={styles.backRequestsButton} onPress={onBack}>
        <Text style={styles.arrivedText}>Back to requests</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
