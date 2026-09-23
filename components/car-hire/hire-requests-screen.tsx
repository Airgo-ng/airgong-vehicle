import { useMemo, useState } from "react";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";
import { colors, styles } from "../theme";
import { BidSentSheet } from "./bid-sent-sheet";

const offers = [250000, 270000, 290000];

export function HireRequestsScreen({
  onBack = () => {},
}: {
  onBack?: () => void;
}) {
  const [price, setPrice] = useState(270000);
  const [customPrice, setCustomPrice] = useState("");
  const [status, setStatus] = useState<"pending" | "declined" | "sent">(
    "pending",
  );
  const selectedPrice = customPrice ? Number(customPrice) || price : price;
  const commission = useMemo(
    () => Math.round(selectedPrice * 0.89),
    [selectedPrice],
  );

  return (
    <View style={styles.requestsPage}>
      <ScrollView contentContainerStyle={styles.hireRequestContent}>
        <View style={styles.requestsHeader}>
          <TouchableOpacity onPress={onBack} accessibilityLabel="Go back">
            {/* <Ionicons name="arrow-back" size={29} style={{marginLeft: 10}} color={colors.ink} /> */}
          </TouchableOpacity>
          <Text style={styles.requestsTitle}>Requests</Text>
        </View>
        <View style={styles.walletSummary}>
          <Ionicons name="wallet-outline" size={29} color={colors.green} />
          <View style={styles.walletSummaryCopy}>
            <Text style={styles.walletSummaryTitle}>Escrow ₦240,300</Text>
            <Text style={styles.walletSummarySub}>
              Airgo takes 11% when you accept
            </Text>
          </View>
        </View>
        <View style={styles.requestsSection}>
          <View style={styles.requestsSectionHeader}>
            <Text style={styles.requestsSectionTitle}>New requests</Text>
            <Text style={styles.requestsNearby}>1 nearby</Text>
          </View>
          <View style={styles.hireRequestDetailCard}>
            <View style={styles.hireCustomerRow}>
              <View style={styles.hireCustomerAvatar} />
              <View style={styles.hireCustomerCopy}>
                <Text style={styles.hireCustomerName}>Boluwatife A.</Text>
                <Text style={styles.hireCustomerCar}>
                  Mercedes-Benz G-Class
                </Text>
              </View>
              <Text style={styles.hireTimer}>◷ 2:14</Text>
            </View>
            <View style={styles.hireDivider} />
            <DetailRow
              icon="locate-outline"
              label="PICKUP"
              value="Wuse 2, Abuja"
            />
            <DetailRow
              icon="location-outline"
              label="DROP OFF"
              value="Kaduna"
            />
            <View style={styles.hireDivider} />
            <InfoRow label="Pickup" value="Fri, 19 Sep 2026 · 8:00 AM" />
            <InfoRow label="Duration" value="3 days" />
            <InfoRow label="Out of state" value="Yes" />
            <InfoRow label="Passengers" value="3" />
            <Text style={styles.hireEstimate}>
              Customer estimated ₦285,000 for this trip
            </Text>
          </View>
          <Text style={styles.hirePriceLabel}>Your price for this hire</Text>
          <View style={styles.hirePriceChoices}>
            {offers.map((offer) => (
              <TouchableOpacity
                key={offer}
                onPress={() => {
                  setPrice(offer);
                  setCustomPrice("");
                }}
                style={[
                  styles.hirePriceChoice,
                  selectedPrice === offer && styles.hirePriceChoiceSelected,
                ]}
              >
                <Text
                  style={[
                    styles.hirePriceText,
                    selectedPrice === offer && styles.hirePriceTextSelected,
                  ]}
                >
                  ₦{offer.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={customPrice}
            onChangeText={setCustomPrice}
            placeholder="₦  Enter another amount"
            placeholderTextColor={colors.muted}
            keyboardType="numeric"
            style={styles.hireCustomPrice}
          />
          <View style={styles.hireCommission}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={colors.navy}
            />
            <Text style={styles.hireCommissionText}>
              Airgo takes 11% of your price. On ₦
              {selectedPrice.toLocaleString()} you receive ₦
              {commission.toLocaleString()}.
            </Text>
          </View>
          {status === "pending" ? (
            <View style={styles.hireActions}>
              <TouchableOpacity
                style={styles.hireDecline}
                onPress={() => setStatus("declined")}
              >
                <Text style={styles.hireDeclineText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.hireSend}
                onPress={() => setStatus("sent")}
              >
                <Text style={styles.hireSendText}>
                  Send ₦{selectedPrice.toLocaleString()}
                </Text>
              </TouchableOpacity>
            </View>
          ) : status === "sent" ? (
            <BidSentSheet
              amount={selectedPrice}
              onSeeOtherRequests={onBack}
              onWithdraw={() => setStatus("pending")}
            />
          ) : (
            <View style={styles.hireResult}>
              <Text style={styles.hireResultTitle}>Request declined</Text>
              <Text style={styles.hireResultText}>
                This request has been removed from your queue.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      {/* <View style={styles.hireBottomNav}>
        <Text style={styles.hireNavActive}>Requests</Text>
      </View> */}
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.hireDetailRow}>
      <Ionicons name={icon} size={20} color={colors.muted} />
      <View>
        <Text style={styles.hireDetailLabel}>{label}</Text>
        <Text style={styles.hireDetailValue}>{value}</Text>
      </View>
    </View>
  );
}
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.hireInfoLine}>
      <Text style={styles.hireInfoLabel}>{label}</Text>
      <Text style={styles.hireInfoValue}>{value}</Text>
    </View>
  );
}
