// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";
import { useWallet } from "../context/wallet-context";

const groups = [
  {
    title: "Vehicle",
    items: [
      ["car-outline", "Golden · Sedan", "EU466JKA"],
      ["camera-outline", "Vehicle photos", ""],
    ],
  },
  {
    title: "Driving",
    items: [
      ["wallet-outline", "Wallet", "₦8,450"],
      ["navigate-outline", "Trip history", ""],
      ["shield-checkmark-outline", "Documents", "Verified"],
    ],
  },
  {
    title: "Account",
    items: [
      ["person-outline", "Personal information", ""],
      ["chatbox-outline", "Notifications", ""],
    ],
  },
  {
    title: "Support",
    items: [
      ["call-outline", "Help centre", ""],
      ["chatbox-outline", "Contact Airgo", ""],
    ],
  },
] as const;

export function AccountScreen() {
  const { balance } = useWallet();
  const accountGroups = groups.map((group) =>
    group.title === "Driving"
      ? {
          ...group,
          items: group.items.map((item) =>
            item[1] === "Wallet"
              ? ([item[0], item[1], `₦${balance.toLocaleString()}`] as const)
              : item,
          ),
        }
      : group,
  );
  return (
    <ScrollView
      style={styles.accountPage}
      contentContainerStyle={styles.accountContent}
    >
      <Text style={styles.accountTitle}>Account</Text>
      <View style={styles.driverCard}>
        <View style={styles.driverAvatar} />
        <View>
          <Text style={styles.driverName}>Victor Okeibunor</Text>
          <Text style={styles.driverPhone}>0803 123 4567</Text>
          <Text style={styles.driverVerified}>
            <Ionicons
              name="checkmark-circle-outline"
              size={19}
              color={colors.green}
            />{" "}
            Verified driver · <Text style={styles.driverStar}>★</Text> 4.9
          </Text>
        </View>
      </View>
      {accountGroups.map((group) => (
        <View key={group.title}>
          <Text style={styles.accountSectionTitle}>{group.title}</Text>
          <View style={styles.accountGroup}>
            {group.items.map(([icon, label, detail], index) => (
              <TouchableOpacity
                key={label}
                style={[
                  styles.accountRow,
                  index < group.items.length - 1 && styles.accountRowDivider,
                ]}
              >
                <Ionicons name={icon} size={21} color={colors.muted} />
                <Text style={styles.accountRowLabel}>{label}</Text>
                {detail ? (
                  <Text style={styles.accountRowDetail}>{detail}</Text>
                ) : null}
                <Ionicons
                  name="chevron-forward"
                  size={25}
                  color={colors.muted}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
      <TouchableOpacity>
        <Text style={styles.signOut}>Sign out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
