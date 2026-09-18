// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import { useState } from "react";
import { colors, styles } from "./theme";
import { TripCompleteScreen } from "./trip-complete-screen";

export function AcceptedTripScreen({ onMessage }: { onMessage?: () => void }) {
  const [driverArrived, setDriverArrived] = useState(false);
  const [tripStarted, setTripStarted] = useState(false);
  const [tripEnded, setTripEnded] = useState(false);

  if (tripEnded) {
    return (
      <TripCompleteScreen
        onBack={() => {
          setTripEnded(false);
          setTripStarted(false);
          setDriverArrived(false);
        }}
      />
    );
  }

  return (
    <View style={styles.tripScreen}>
      <View style={styles.mapArea}>
        <View style={[styles.mapRoad, styles.mapRoadOne]} />
        <View style={[styles.mapRoad, styles.mapRoadTwo]} />
        <View style={[styles.mapRoad, styles.mapRoadThree]} />
        <View style={styles.mapRiver} />
        <View style={styles.routeLine} />
        <View style={styles.driverMarker}>
          <View style={styles.driverMarkerDot} />
        </View>
        <View style={styles.destinationMarker}>
          <Ionicons name="location" size={46} color={colors.navy} />
        </View>
      </View>
      <View style={styles.tripSheet}>
        <Text style={styles.tripTitle}>
          {tripStarted
            ? "Heading to Jabi Motor Park"
            : "Pick up Sarah in 4 min"}
        </Text>
        <Text style={styles.tripAddress}>
          {tripStarted
            ? "14 min · arriving about 11:26 am"
            : "Ibrahim Otaru Saliu Cres, Wuse 2"}
        </Text>
        <View style={styles.tripPassengerRow}>
          <View style={styles.tripAvatar} />
          <View style={styles.tripPassengerCopy}>
            <Text style={styles.tripPassengerName}>Sarah A.</Text>
            <Text style={styles.tripPassengerMeta}>★ 4.8</Text>
          </View>
          <Text style={styles.tripFare}>₦3,000</Text>
        </View>
        <View style={styles.tripActions}>
          <TouchableOpacity style={styles.tripSecondary}>
            <Text style={styles.tripSecondaryText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.tripSecondary} onPress={onMessage}>
            <Text style={styles.tripSecondaryText}>Message</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.arrivedButton}
          onPress={() => {
            if (tripStarted) setTripEnded(true);
            else if (driverArrived) setTripStarted(true);
            else setDriverArrived(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            tripStarted
              ? "End trip"
              : driverArrived
                ? "Start trip"
                : "I have arrived"
          }
        >
          <Text style={styles.arrivedText}>
            {tripStarted
              ? "End trip"
              : driverArrived
                ? "Start trip"
                : "I have arrived"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
