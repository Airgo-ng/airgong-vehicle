import { useEffect, useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "../../lib/icons";
import {
  getCarHireDashboard,
  getCarHireStats,
  type CarHireDashboard,
  type HireCar,
} from "../../lib/car-hire-api";
import { colors, styles } from "../theme";
import { CarDetailScreen } from "./car-detail-screen";
import { AddCarScreen } from "./add-car-screen";

function CarCard({ car, onPress }: { car: HireCar; onPress: () => void }) {
  const statusLabel =
    car.status === "on-hire"
      ? "On hire"
      : car.status === "available"
        ? "Available"
        : `${car.photoCount} of 5 photos`;
  return (
    <TouchableOpacity
      style={styles.hireCarCard}
      accessibilityRole="button"
      accessibilityLabel={`Open ${car.name}`}
      onPress={onPress}
    >
      <View style={styles.hireCarImage} />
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
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [dashboard, setDashboard] = useState<CarHireDashboard | null>(null);
  useEffect(() => {
    getCarHireDashboard().then(setDashboard);
  }, []);
  const stats = useMemo(
    () => (dashboard ? getCarHireStats(dashboard.cars) : null),
    [dashboard],
  );
  if (isAddingCar)
    return (
      <AddCarScreen
        onBack={() => setIsAddingCar(false)}
        onSaved={(car) => {
          setDashboard((current) =>
            current ? { ...current, cars: [...current.cars, car] } : current,
          );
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
        <View style={styles.hireLoadingHeader} />
        <View style={styles.hireLoadingBlock} />
        <View style={styles.hireLoadingBlock} />
      </View>
    );
  return (
    <ScrollView
      style={styles.hirePage}
      contentContainerStyle={styles.hireContent}
    >
      <View style={styles.hireHeader}>
        <View>
          <Text style={styles.hireLogo}>
            Airgo<Text style={styles.hireLogoAccent}>.ng</Text>
          </Text>
          <View style={styles.hireProfileRow}>
            <View style={styles.hireAvatar} />
            <View>
              <Text style={styles.hireDriver}>{dashboard.driverName}</Text>
              <Text style={styles.hireLocation}>
                {dashboard.cars.length} cars · {dashboard.city}
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Open messages"
          onPress={() => setIsMessagesOpen(true)}
        >
          <Ionicons name="chatbubble-outline" size={30} color="#70706a" />
        </TouchableOpacity>
      </View>
      <View style={styles.hireBody}>
        <View style={styles.hireSectionHeader}>
          <Text style={styles.hireSectionTitle}>Hire requests</Text>
          <Text style={styles.hireBadge}>{dashboard.hireRequests.length}</Text>
        </View>
        {dashboard.hireRequests.map((request) => (
          <TouchableOpacity
            key={request.id}
            style={styles.hireRequestCard}
            accessibilityRole="button"
          >
            <Ionicons name="chatbubble-outline" size={32} color={colors.navy} />
            <View style={styles.hireRequestCopy}>
              <Text style={styles.hireRequestTitle}>{request.title}</Text>
              <Text style={styles.hireRequestSubtitle}>{request.subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={28} color={colors.navy} />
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
      <Modal
        visible={isMessagesOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMessagesOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.35)",
            justifyContent: "flex-end",
          }}
        >
          <Pressable
            style={{ flex: 1 }}
            onPress={() => setIsMessagesOpen(false)}
            accessibilityLabel="Close messages"
          />
          <View
            style={{
              backgroundColor: "#fff",
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 24,
              gap: 16,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Text
                style={{ color: colors.navy, fontSize: 22, fontWeight: "700" }}
              >
                Messages
              </Text>
              <TouchableOpacity
                onPress={() => setIsMessagesOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close messages"
              >
                <Ionicons name="close" size={26} color="#70706a" />
              </TouchableOpacity>
            </View>
            <View style={{ paddingVertical: 22, alignItems: "center", gap: 8 }}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={38}
                color={colors.navy}
              />
              <Text
                style={{ color: "#70706a", fontSize: 16, textAlign: "center" }}
              >
                Your messages will appear here.
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
