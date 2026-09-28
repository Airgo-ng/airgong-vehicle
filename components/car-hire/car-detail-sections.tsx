import { Text, View } from "react-native";
import { styles } from "../theme";
import type { HireCarDetails } from "../../lib/car-hire-api";

export function CarInformation({ car }: { car: HireCarDetails }) {
  const rows = [
    ["Category", car.type],
    ["Seats", String(car.seats)],
    ["Features", car.features],
    ["Plate number", car.plateNumber],
    ["Location", car.location],
  ];
  return (
    <>
      <Text style={styles.hireDetailTitle}>Car information</Text>
      <View style={styles.hireInfoCard}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.hireInfoRow}>
            <Text style={styles.hireInfoLabel}>{label}</Text>
            <Text style={styles.hireInfoValue}>{value}</Text>
          </View>
        ))}
      </View>
    </>
  );
}
export function AssignedDriver({ car }: { car: HireCarDetails }) {
  return (
    <>
      <Text style={styles.hireDetailTitle}>Assigned driver</Text>
      <View style={styles.hireDriverCard}>
        <View style={styles.hireDriverAvatar} />
        <View style={styles.hireDriverCopy}>
          <Text style={styles.hireAssignedName}>{car.assignedDriver?.name || "No driver assigned"}</Text>
          <Text style={styles.hireAssignedPhone}>{car.assignedDriver?.phone || "Assign a driver when editing this vehicle"}</Text>
        </View>
      </View>
    </>
  );
}
export function RecentHires({ car }: { car: HireCarDetails }) {
  return (
    <>
      <Text style={styles.hireDetailTitle}>Recent hires</Text>
      <View style={styles.hireRecentCard}>
        {!car.recentHires.length ? <Text style={styles.hireRecentDates}>No hires for this car yet.</Text> : null}
        {car.recentHires.map((hire, index) => (
          <View
            key={hire.id}
            style={[
              styles.hireRecentRow,
              index < car.recentHires.length - 1 && styles.hireRecentDivider,
            ]}
          >
            <View>
              <Text style={styles.hireRecentName}>{hire.customer}</Text>
              <Text style={styles.hireRecentDates}>{hire.dates}</Text>
            </View>
            <Text style={styles.hireRecentAmount}>{hire.amount}</Text>
          </View>
        ))}
      </View>
    </>
  );
}
