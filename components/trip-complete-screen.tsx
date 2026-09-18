// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { Text, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";

export function TripCompleteScreen({ onBack }: { onBack?: () => void }) {
  return (
    <View style={styles.completeScreen}>
      <View style={styles.completeContent}>
        <View style={styles.completeIcon}>
          <Ionicons name="checkmark" size={20} color={colors.green} />
        </View>
        <Text style={styles.completeAmount}>₦2,670 earned</Text>
        <Text style={styles.completeSubtitle}>
          Paid out 1 hour after the trip ends.
        </Text>
        <View style={styles.fareBreakdown}>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Agreed fare</Text>
            <Text style={styles.breakdownValue}>₦3,000</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Airgo service charge 11%</Text>
            <Text style={styles.breakdownValue}>− ₦330</Text>
          </View>
          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownTotal}>You receive</Text>
            <Text style={styles.breakdownEarned}>₦2,670</Text>
          </View>
        </View>
        <View style={styles.ratingCard}>
          <Text style={styles.ratingPrompt}>How was Sarah as a passenger?</Text>
          <View style={styles.stars}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name="star"
                size={15}
                color={colors.yellow}
                fill={'goldenrod'}
              />
            ))}
          </View>
        </View>
      </View>
      <TouchableOpacity style={styles.backRequestsButton} onPress={onBack}>
        <Text style={styles.arrivedText}>Back to requests</Text>
      </TouchableOpacity>
    </View>
  );
}
