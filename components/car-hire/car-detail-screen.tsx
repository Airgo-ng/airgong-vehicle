import { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/auth-context";
import { getHireCarDetails, type HireCarDetails } from "../../lib/car-hire-api";
import { Ionicons } from "../../lib/icons";
import { colors, styles } from "../theme";
import { AssignedDriver, CarInformation, RecentHires } from "./car-detail-sections";

export function CarDetailScreen({ carId, onBack }: { carId: string; onBack: () => void }) {
  const { token, user } = useAuth();
  const [car, setCar] = useState<HireCarDetails | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token || !user) return;
    let active = true;
    void getHireCarDetails(token, user.id, carId)
      .then((value) => { if (active) setCar(value); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load this car."); });
    return () => { active = false; };
  }, [carId, token, user]);

  if (!car) return (
    <View style={[styles.hirePage, { alignItems: "center", justifyContent: "center", gap: 14 }]}>
      {error ? <Ionicons name="alert-circle-outline" size={32} color="#b42318" /> : <ActivityIndicator color={colors.navy} size="large" />}
      <Text style={{ color: error ? "#b42318" : colors.muted }}>{error || "Loading car…"}</Text>
      {error ? <TouchableOpacity onPress={onBack}><Text style={{ color: colors.navy }}>Go back</Text></TouchableOpacity> : null}
    </View>
  );

  return (
    <View style={styles.hireDetailPage}>
      <ScrollView contentContainerStyle={styles.hireDetailContent}>
        <View style={styles.hireDetailHeader}>
          <TouchableOpacity onPress={onBack} accessibilityLabel="Go back"><Ionicons name="arrow-back" size={28} color="#202020" /></TouchableOpacity>
          <Text style={styles.hireDetailHeaderTitle}>{car.name}</Text>
        </View>
        {car.photos.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 12 }}>
              {car.photos.map((photo, index) => (
                <Image
                  key={photo}
                  source={{ uri: photo }}
                  style={[styles.hireVehicleImage, { width: 300 }]}
                  accessibilityLabel={`${car.name} photo ${index + 1}`}
                />
              ))}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.hireVehicleImage} />
        )}
        <Text style={styles.hireDetailStatus}>{car.status.replaceAll("-", " ")}</Text>
        <CarInformation car={car} />
        <AssignedDriver car={car} />
        <RecentHires car={car} />
      </ScrollView>
    </View>
  );
}
