import { Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "../../lib/icons";
import { colors, styles } from "../theme";

export function BidSentSheet({
  amount,
  onSeeOtherRequests,
  onWithdraw,
}: {
  amount: number;
  onSeeOtherRequests: () => void;
  onWithdraw: () => void;
}) {
  return (
    <View style={styles.bidSheetOverlay}>
      <View style={styles.bidSheet}>
        <View style={styles.bidSheetHandle} />
        <View style={styles.bidSuccessIcon}>
          <Ionicons name="checkmark" size={30} color={colors.green} />
        </View>
        <Text style={styles.bidSheetTitle}>
          Bid sent · ₦{amount.toLocaleString()}
        </Text>
        <Text style={styles.bidSheetMessage}>
          Boluwatife is reviewing your price. You will be notified if they
          accept or send you a counter price.
        </Text>
        <TouchableOpacity
          style={[
            styles.hireSend,
            {
              minHeight: 56,
              paddingHorizontal: 20,
              justifyContent: "center",
              alignItems: "center",
            },
          ]}
          onPress={onSeeOtherRequests}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.hireSendText,
              {
                color: "black",
                lineHeight: 18,
                fontSize: 18,
                fontWeight: "500",
                textAlign: "center",
              },
            ]}
          >
            See other requests
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bidWithdraw} onPress={onWithdraw}>
          <Text style={styles.bidWithdrawText}>Withdraw my bid</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
