import { useEffect, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "../../lib/icons";
import {
  getHireCarDetails,
  saveCarDetails,
  type HireCarDetails,
} from "../../lib/car-hire-api";
import { styles } from "../theme";
import {
  AssignedDriver,
  CarInformation,
  RecentHires,
} from "./car-detail-sections";

export function CarDetailScreen({
  carId,
  onBack,
}: {
  carId: string;
  onBack: () => void;
}) {
  const [car, setCar] = useState<HireCarDetails | null>(null);
  useEffect(() => {
    getHireCarDetails(carId).then(setCar);
  }, [carId]);
  if (!car)
    return (
      <View style={styles.hirePage}>
        <View style={styles.hireDetailLoading} />
      </View>
    );
  return (
    <View style={styles.hireDetailPage}>
      <ScrollView contentContainerStyle={styles.hireDetailContent}>
        <View style={styles.hireDetailHeader}>
          <TouchableOpacity onPress={onBack} accessibilityLabel="Go back">
            <Ionicons name="arrow-back" size={28} color="#202020" />
          </TouchableOpacity>
          <Text style={styles.hireDetailHeaderTitle}>{car.name}</Text>
        </View>
        <View style={styles.hireVehicleImage} />
        <Text style={styles.hireDetailStatus}>Available</Text>
        <CarInformation car={car} />
        <AssignedDriver car={car} />
        <RecentHires car={car} />
      </ScrollView>
      <View style={styles.hireSaveBar}>
        <TouchableOpacity
          style={styles.hireSaveButton}
          onPress={async () => {
            await saveCarDetails(car.id, car);
            onBack();
          }}
          accessibilityRole="button"
        >
          <Text style={styles.hireSaveText}>Save changes</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
