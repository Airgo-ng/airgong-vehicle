// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { RideRequestCard } from "./ride-request-card";
import { colors, responsive, styles } from "./theme";
import { useWallet } from "../context/wallet-context";

export function HomeScreen() {
  const router = useRouter();
  const { balance } = useWallet();
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={{ paddingBottom: 28 }}
    >
      <View
        style={[styles.header, { paddingHorizontal: responsive.horizontal }]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.logo}>
            Airgo<Text style={styles.logoAccent}>.ng</Text>
          </Text>
          <Ionicons name="chatbubble-outline" size={21} color={colors.muted} />
        </View>
        <View style={styles.profileRow}>
          <View style={styles.avatar} />
          <View style={styles.profileCopy}>
            <Text style={styles.name}>Victor</Text>
            <Text style={styles.vehicle}>Golden · Sedan · EU466JKA</Text>
          </View>
          <View style={styles.rating}>
            <Ionicons name="star" size={17} color={colors.yellow} />
            <Text style={styles.ratingText}>4.9</Text>
          </View>
        </View>
      </View>
      <View
        style={[styles.content, { paddingHorizontal: responsive.horizontal }]}
      >
        <View style={styles.onlineCard}>
          <View style={styles.onlineDot} />
          <View>
            <Text style={styles.onlineTitle}>You are online</Text>
            <Text style={styles.onlineSubtitle}>
              Ride requests appear below
            </Text>
          </View>
          <View style={styles.switchTrack}>
            <View style={styles.switchKnob} />
          </View>
        </View>
        <View style={styles.wallet}>
          <Ionicons name="wallet-outline" size={19} color={colors.white} />
          <View style={{ marginLeft: 22 }}>
            <Text style={styles.walletLabel}>Wallet</Text>
            <Text style={styles.walletValue}>₦{balance.toLocaleString()}</Text>
          </View>
          <Text style={styles.topUp}>Top up</Text>
        </View>
        <View style={styles.stats}>
          {[
            ["5", "Trips today"],
            ["₦18,600", "Earned today"],
            ["4.2 hrs", "Online"],
          ].map(([value, label]) => (
            <View key={label} style={styles.stat}>
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </View>
          ))}
        </View>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ride requests</Text>
          <TouchableOpacity onPress={() => router.push("/requests")}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <RideRequestCard />
      </View>
    </ScrollView>
  );
}
