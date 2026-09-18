// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";

const periodData = {
  "This week": {
    trips: 4,
    earned: "₦13,500",
    rating: "4.5",
    tripsList: [
      [
        "Wuse 2 → Jabi Motor Park",
        "Sarah A. · Today, 7:40 am",
        "₦3,500",
        "5.0",
      ],
      ["Garki → Maitama", "Grace E. · Yesterday, 4:12 pm", "₦3,000", "4.0"],
      [
        "Kaduna Central → Ahmadu Bello Way",
        "Ibrahim M. · Sep 13, 11:20 am",
        "₦2,800",
        "5.0",
      ],
      ["Wuse 2 → Airport Rd", "Chidi O. · Sep 12, 2:05 pm", "₦4,200", "4.0"],
    ],
  },
  "This month": {
    trips: 9,
    earned: "₦30,300",
    rating: "4.7",
    tripsList: [
      [
        "Wuse 2 → Jabi Motor Park",
        "Sarah A. · Today, 7:40 am",
        "₦3,500",
        "5.0",
      ],
      ["Garki → Maitama", "Grace E. · Yesterday, 4:12 pm", "₦3,000", "4.0"],
      [
        "Kaduna Central → Ahmadu Bello Way",
        "Ibrahim M. · Sep 13, 11:20 am",
        "₦2,800",
        "5.0",
      ],
    ],
  },
  "All time": {
    trips: 14,
    earned: "₦48,900",
    rating: "4.8",
    tripsList: [
      [
        "Wuse 2 → Jabi Motor Park",
        "Sarah A. · Today, 7:40 am",
        "₦3,500",
        "5.0",
      ],
      ["Garki → Maitama", "Grace E. · Yesterday, 4:12 pm", "₦3,000", "4.0"],
      [
        "Kaduna Central → Ahmadu Bello Way",
        "Ibrahim M. · Sep 13, 11:20 am",
        "₦2,800",
        "5.0",
      ],
      ["Wuse 2 → Airport Rd", "Chidi O. · Sep 12, 2:05 pm", "₦4,200", "4.0"],
    ],
  },
};
const periods = ["This week", "This month", "All time"] as const;

export function HistoryScreen() {
  const router = useRouter();
  const [selectedPeriod, setSelectedPeriod] =
    useState<(typeof periods)[number]>("This week");
  const selectedData = useMemo(
    () => periodData[selectedPeriod],
    [selectedPeriod],
  );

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
            <Text style={styles.summaryBig}>{selectedData.trips}</Text>
            <Text style={styles.summaryLabel}>Trips</Text>
          </View>
          <View>
            <Text style={styles.summaryBig}>{selectedData.earned}</Text>
            <Text style={styles.summaryLabel}>Earned</Text>
          </View>
          <View>
            <Text style={styles.summaryBig}>{selectedData.rating}</Text>
            <Text style={styles.summaryLabel}>Avg rating</Text>
          </View>
        </View>
        <View style={styles.periodTabs}>
          {periods.map((period) => {
            const active = selectedPeriod === period;
            return (
              <TouchableOpacity
                key={period}
                onPress={() => setSelectedPeriod(period)}
                style={active ? styles.selectedPeriod : styles.periodButton}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={active ? styles.selectedPeriodText : styles.periodText}
                >
                  {period}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.completedTitle}>Completed trips</Text>
        {selectedData.tripsList.map(([route, detail, fare, rating]) => (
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
