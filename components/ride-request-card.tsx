// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { colors, styles } from "./theme";
import { AcceptedTripScreen } from "./accepted-trip-screen";
import { useRide } from "../context/ride-context";

export function RideRequestCard({
  variant = "first",
}: {
  variant?: "first" | "second";
}) {
  const router = useRouter();
  const isSecond = variant === "second";
  const { fare, setFare } = useRide();
  const distance = isSecond ? "2.1 km · 8 min" : "5.7 km · 18 min";
  const pickup = isSecond
    ? "Ahmadu Bello Way, Kaduna"
    : "Zambia Crescent, Kaduna";
  const dropoff = isSecond
    ? "Kaduna Central Market"
    : "Kigo Road, Dadi Riba, Kaduna North";
  const timer = isSecond ? "1:14" : "0:42";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showBidSent, setShowBidSent] = useState(false);
  const [showAcceptancePreview, setShowAcceptancePreview] = useState(false);
  const [showAcceptedTrip, setShowAcceptedTrip] = useState(false);

  const submitBid = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setShowBidSent(true);
    }, 1200);
  };

  return (
    <>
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
            <Ionicons name="location-outline" size={22} color={colors.muted} />
          </View>
          <View>
            <Text style={styles.routeLabel}>DROP OFF</Text>
            <Text style={styles.routeText}>{dropoff}</Text>
          </View>
        </View>
        <View style={styles.divider} />
        <Text style={styles.priceLabel}>Your price for this trip</Text>
        <View style={styles.priceRow}>
          {[3500, 4000, 4500].map((price) => (
            <TouchableOpacity
              key={price}
              onPress={() => setFare(price)}
              style={[styles.price, fare === price && styles.selectedPrice]}
            >
              <Text
                style={[
                  styles.priceText,
                  fare === price && styles.selectedText,
                ]}
              >
                ₦{price.toLocaleString()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <TextInput
          placeholder="₦  Enter another amount"
          placeholderTextColor={colors.placeholder}
          style={styles.customPrice}
          keyboardType="numeric"
          onChangeText={(value) => {
            const next = Number(value.replace(/[^0-9]/g, ""));
            if (next > 0) setFare(next);
          }}
        />
        <TouchableOpacity
          style={[styles.bidButton, isSubmitting && styles.bidButtonLoading]}
          onPress={submitBid}
          disabled={isSubmitting}
          accessibilityRole="button"
          accessibilityLabel={`Send ₦${fare.toLocaleString()} bid`}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator color={colors.ink} size="small" />
              <Text style={styles.bidText}>Sending bid...</Text>
            </>
          ) : (
            <Text style={styles.bidText}>
              Send ₦{fare.toLocaleString()} bid
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={showBidSent}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBidSent(false)}
      >
        <View style={styles.bidSentOverlay}>
          <View style={styles.bidSentSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.successCircle}>
              <Ionicons name="checkmark" size={20} color={colors.green} />
            </View>
            <Text style={styles.bidSentTitle}>
              Bid sent · ₦{fare.toLocaleString()}
            </Text>
            <Text style={styles.bidSentCopy}>
              The passenger is comparing bids. You will be notified if they
              accept or send you a price.
            </Text>
            <TouchableOpacity
              style={styles.otherRequestsButton}
              onPress={() => setShowBidSent(false)}
            >
              <Text style={styles.otherRequestsText}>See other requests</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowBidSent(false)}>
              <Text style={styles.withdrawText}>Withdraw my bid</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setShowBidSent(false);
                setTimeout(() => setShowAcceptancePreview(true), 250);
              }}
              accessibilityRole="button"
              accessibilityLabel="Preview when passenger accepts"
            >
              <Text style={styles.acceptancePreviewText}>
                Preview when passenger accepts
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showAcceptancePreview}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAcceptancePreview(false)}
      >
        <View style={styles.bidSentOverlay}>
          <View style={styles.acceptanceSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.passengerRow}>
              <View style={styles.passengerAvatar} />
              <View>
                <Text style={styles.passengerName}>Sarah A.</Text>
                <Text style={styles.passengerMeta}>
                  ★ 4.8 · Wuse 2 to Jabi Motor Park
                </Text>
              </View>
            </View>
            <Text style={styles.offerIntro}>
              You asked ₦{fare.toLocaleString()} · Sarah offers
            </Text>
            <Text style={styles.offerAmount}>₦3,000</Text>
            <Text style={styles.offerMeta}>
              ₦500 less than your bid · you receive ₦2,670 after the 11% charge
            </Text>
            <View style={styles.acceptNotice}>
              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={colors.navy}
              />
              <Text style={styles.acceptNoticeText}>
                Accepting locks the fare. Airgo pays you 1 hour after the trip
                ends.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.otherRequestsButton}
              onPress={() => {
                setShowAcceptancePreview(false);
                setShowAcceptedTrip(true);
              }}
            >
              <Text style={styles.otherRequestsText}>Accept ₦3,000</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.declineButton}
              onPress={() => setShowAcceptancePreview(false)}
            >
              <Text style={styles.declineText}>Decline</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showAcceptedTrip}
        animationType="slide"
        onRequestClose={() => setShowAcceptedTrip(false)}
      >
        <AcceptedTripScreen
          onBackHome={() => {
            setShowAcceptedTrip(false);
            router.replace("/(tabs)");
          }}
        />
      </Modal>
    </>
  );
}
