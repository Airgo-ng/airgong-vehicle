// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { useRouter } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";


const trips = [
  ["Wuse 2 → Jabi Motor Park", "Sarah A. · Today, 7:40 am", "₦3,500", "5.0"],
  ["Garki → Maitama", "Grace E. · Yesterday, 4:12 pm", "₦3,000", "4.0"],
  [
    "Kaduna Central → Ahmadu Bello Way",
    "Ibrahim M. · Sep 13, 11:20 am",
    "₦2,800",
    "5.0",
  ],
  ["Wuse 2 → Airport Rd", "Chidi O. · Sep 12, 2:05 pm", "₦4,200", "4.0"],
];


export function HistoryScreen() {

  const router = useRouter();

  const goBack = () => {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/(tabs)");
  }
};

  return (
    <View style={styles.historyPage}>
      <View style={styles.historyHeader}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.historyTitle}>Trip history</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.historyContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.historySummary}>
          <View>
            <Text style={styles.summaryBig}>14</Text>
            <Text style={styles.summaryLabel}>Trips</Text>
          </View>
          <View>
            <Text style={styles.summaryBig}>₦48,900</Text>
            <Text style={styles.summaryLabel}>Earned</Text>
          </View>
          <View>
            <Text style={styles.summaryBig}>4.8</Text>
            <Text style={styles.summaryLabel}>Avg rating</Text>
          </View>
        </View>
        <View style={styles.periodTabs}>
          <TouchableOpacity style={styles.selectedPeriod}>
            <Text style={styles.selectedPeriodText}>This week</Text>
          </TouchableOpacity>
          <Text style={styles.periodText}>This month</Text>
          <Text style={styles.periodText}>All time</Text>
        </View>
        <Text style={styles.completedTitle}>Completed trips</Text>
        {trips.map(([route, detail, fare, rating]) => (
          <View style={styles.tripHistoryCard} key={route}>
            <View style={styles.tripHistoryTop}>
              <Text style={styles.tripRoute}>{route}</Text>
              <Text style={styles.tripFare}>{fare}</Text>
            </View>
            <View style={styles.tripHistoryBottom}>
              <Text style={styles.tripDetail}>{detail}</Text>
              <Text style={styles.tripRating}>★ {rating}</Text>
            </View>
          </View>
        ))}
        <TouchableOpacity style={styles.loadTrips}>
          <Text style={styles.loadTripsText}>Load earlier trips</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}
