// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, styles } from "./theme";

export function RideRequestCard({
  variant = "first",
}: {
  variant?: "first" | "second";
}) {
  const isSecond = variant === "second";
  const distance = isSecond ? "2.1 km · 8 min" : "5.7 km · 18 min";
  const pickup = isSecond
    ? "Ahmadu Bello Way, Kaduna"
    : "Zambia Crescent, Kaduna";
  const dropoff = isSecond
    ? "Kaduna Central Market"
    : "Kigo Road, Dadi Riba, Kaduna North";
  const timer = isSecond ? "1:14" : "0:42";
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitBid = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setTimeout(() => setIsSubmitting(false), 1200);
  };

  return (
    <View style={styles.request}>
      <View style={styles.requestTop}>
        <Ionicons name="navigate-outline" size={23} color={colors.navy} />
        <Text style={styles.requestTitle}>{distance}</Text>
        <Text style={styles.timer}>{timer}</Text>
      </View>
      <View style={styles.routeRow}>
        <View style={styles.routeIcon}>
          <Ionicons
            name="radio-button-on-outline"
            size={19}
            color={colors.muted}
          />
        </View>
        <View>
          <Text style={styles.routeLabel}>PICKUP</Text>
          <Text style={styles.routeText}>{pickup}</Text>
        </View>
      </View>
      <View style={styles.routeRow}>
        <View style={styles.routeIcon}>
          <Ionicons name="location-outline" size={29} color={colors.muted} />
        </View>
        <View>
          <Text style={styles.routeLabel}>DROP OFF</Text>
          <Text style={styles.routeText}>{dropoff}</Text>
        </View>
      </View>
      <View style={styles.divider} />
      <Text style={styles.priceLabel}>Your price for this trip</Text>
      <View style={styles.priceRow}>
        {["₦3,500", "₦4,000", "₦4,500"].map((price, index) => (
          <TouchableOpacity
            key={price}
            style={[styles.price, index === 0 && styles.selectedPrice]}
          >
            <Text
              style={[styles.priceText, index === 0 && styles.selectedText]}
            >
              {price}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        placeholder="₦  Enter another amount"
        placeholderTextColor="#999"
        style={styles.customPrice}
      />
      <TouchableOpacity
        style={[styles.bidButton, isSubmitting && styles.bidButtonLoading]}
        onPress={submitBid}
        disabled={isSubmitting}
        accessibilityRole="button"
        accessibilityLabel="Send ₦3,500 bid"
      >
        {isSubmitting ? (
          <>
            <ActivityIndicator color={colors.ink} size="small" />
            <Text style={styles.bidText}>Sending bid...</Text>
          </>
        ) : (
          <Text style={styles.bidText}>Send ₦3,500 bid</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
