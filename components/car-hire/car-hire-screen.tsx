import { useCallback, useMemo, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";
import { useAuth } from "../../context/auth-context";
import {
  getCarHireDashboard,
  getCarHireStats,
  type CarHireDashboard,
  type HireCar,
} from "../../lib/car-hire-api";
import { apiRequest } from "../../lib/api-client";
import { mediaUrl } from "../../lib/media-url";
import { DriverAvatar } from "../driver-avatar";
import { colors, styles } from "../theme";
import { CarDetailScreen } from "./car-detail-screen";
import { AddCarScreen } from "./add-car-screen";

function CarCard({ car, onPress }: { car: HireCar; onPress: () => void }) {
  const statusLabel =
    car.status === "on-hire"
      ? "On hire"
      : car.status === "available"
        ? "Available"
        : car.status === "pending-approval"
          ? "Pending approval"
          : `${car.photoCount} of 5 photos`;
  return (
    <TouchableOpacity
      style={styles.hireCarCard}
      accessibilityRole="button"
      accessibilityLabel={`Open ${car.name}`}
      onPress={onPress}
    >
      {car.coverPhoto ? <Image source={{ uri: car.coverPhoto }} style={styles.hireCarImage} /> : <View style={styles.hireCarImage} />}
      <View style={styles.hireCarCopy}>
        <Text style={styles.hireCarName}>{car.name}</Text>
        <Text style={styles.hireCarMeta}>
          {car.type} · {car.seats} seats
        </Text>
        <Text
          style={[
            styles.hireCarStatus,
            car.status === "photos-needed" && styles.hireCarPhotosStatus,
          ]}
        >
          {statusLabel}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={25} color="#8b8b85" />
    </TouchableOpacity>
  );
}

export function CarHireScreen() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [dashboard, setDashboard] = useState<CarHireDashboard | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState("");
  const load = useCallback(async (refresh = false) => {
    if (!token || !user) return;
    if (refresh) setRefreshing(true);
    setError("");
    // The owner's profile photo (set on the Account tab) for the header; initials if there is none.
    void apiRequest<{ user?: { profileImageUrl?: string } }>(`auth/profile/${encodeURIComponent(user.id)}`, { token })
      .then((response) => setPhoto(mediaUrl(response.user?.profileImageUrl)))
      .catch(() => undefined);
    try {
      setDashboard(await getCarHireDashboard(token, user));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your car-hire dashboard.");
    } finally {
      setRefreshing(false);
    }
  }, [token, user]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));
  const stats = useMemo(
    () => (dashboard ? getCarHireStats(dashboard.cars) : null),
    [dashboard],
  );
  if (isAddingCar)
    return (
      <AddCarScreen
        onBack={() => setIsAddingCar(false)}
        onSaved={(car) => {
          setDashboard((current) => current ? { ...current, cars: [car, ...current.cars] } : current);
          setIsAddingCar(false);
        }}
      />
    );
  if (selectedCarId)
    return (
      <CarDetailScreen
        carId={selectedCarId}
        onBack={() => setSelectedCarId(null)}
      />
    );
  if (!dashboard || !stats)
    return (
      <View style={styles.hirePage}>
        <ActivityIndicator color={colors.navy} size="large" />
        <Text style={{ color: colors.muted, textAlign: "center" }}>{error || "Loading your vehicles…"}</Text>
        <View style={styles.hireLoadingBlock} />
        <View style={styles.hireLoadingBlock} />
      </View>
    );
  return (
    <ScrollView
      style={styles.hirePage}
      contentContainerStyle={styles.hireContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} />}
    >
      <View style={styles.hireHeader}>
        <View>
          <Text style={styles.hireLogo}>
            Airgo<Text style={styles.hireLogoAccent}>.ng</Text>
          </Text>
          <View style={styles.hireProfileRow}>
            <DriverAvatar name={dashboard.partnerName} photo={photo} style={styles.hireAvatar} textStyle={{ color: colors.navy, fontSize: 28, fontWeight: "700" }} />
            <View>
              <Text style={styles.hireDriver}>{dashboard.partnerName}</Text>
              <Text style={styles.hireLocation}>
                {dashboard.cars.length} {dashboard.cars.length === 1 ? "car" : "cars"}{dashboard.city ? ` · ${dashboard.city}` : ""}
              </Text>
            </View>
          </View>
        </View>
      </View>
      <View style={styles.hireBody}>
        {error ? <Text style={{ color: "#b42318", marginBottom: 12 }}>{error}</Text> : null}
        <View style={styles.hireSectionHeader}>
          <Text style={styles.hireSectionTitle}>Hire requests</Text>
          <Text style={styles.hireBadge}>{dashboard.hireRequests.length}</Text>
        </View>
        {dashboard.hireRequests.map((request) => (
          <TouchableOpacity
            key={request.id}
            style={styles.hireRequestCard}
            accessibilityRole="button"
            onPress={() => router.push("/car-hire/requests")}
          >
            <Ionicons name="chatbubble-outline" size={20} color={colors.navy} />
            <View style={styles.hireRequestCopy}>
              <Text style={styles.hireRequestTitle}>{request.title}</Text>
              <Text style={styles.hireRequestSubtitle}>{request.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.navy} />
          </TouchableOpacity>
        ))}
        <View style={styles.hireStats}>
          {[
            ["onHire", stats.onHire, "On hire"],
            ["available", stats.available, "Available"],
            ["total", stats.total, "Cars total"],
          ].map(([key, value, label]) => (
            <View key={String(key)} style={styles.hireStatCard}>
              <Text
                style={[
                  styles.hireStatValue,
                  key === "available" && styles.hireAvailableValue,
                  key === "total" && styles.hireTotalValue,
                ]}
              >
                {value}
              </Text>
              <Text style={styles.hireStatLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.hireSectionTitle}>My cars</Text>
        {dashboard.cars.map((car) => (
          <CarCard
            key={car.id}
            car={car}
            onPress={() => setSelectedCarId(car.id)}
          />
        ))}
        <TouchableOpacity
          style={styles.addCarButton}
          accessibilityRole="button"
          onPress={() => setIsAddingCar(true)}
        >
          <Text style={styles.addCarText}>Add a car</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
