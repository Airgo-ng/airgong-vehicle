// @ts-nocheck
import { Ionicons } from "../lib//icons";
import { useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { RideRequestCard } from "./ride-request-card";
import { colors, responsive, styles } from "./theme";
import { useWallet } from "../context/wallet-context";

export function HomeScreen() {
  const router = useRouter();
  const { balance } = useWallet();
  const [isOnline, setIsOnline] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const switchProgress = useRef(new Animated.Value(1)).current;
  const toggleOnline = () => {
    const next = !isOnline;
    setIsOnline(next);
    Animated.spring(switchProgress, {
      toValue: next ? 1 : 0,
      useNativeDriver: true,
      tension: 80,
      friction: 8,
    }).start();
  };
  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View
          style={[styles.header, { paddingHorizontal: responsive.horizontal }]}
        >
          <View style={styles.headerRow}>
            <Text style={styles.logo}>
              Airgo<Text style={styles.logoAccent}>.ng</Text>
            </Text>
            <TouchableOpacity
              onPress={() => setChatOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Open messages"
            >
              <Ionicons
                name="chatbubble-outline"
                size={21}
                color={colors.muted}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.profileRow}>
            <View style={styles.avatar} />
            <View style={styles.profileCopy}>
              <Text style={styles.name}>Victor</Text>
              <Text style={styles.vehicle}>Golden · Sedan · EU466JKA</Text>
            </View>
            <View style={styles.rating}>
              <Ionicons name="star" size={14} color={colors.yellow} />
              <Text style={styles.ratingText}>4.9</Text>
            </View>
          </View>
        </View>
        <View
          style={[styles.content, { paddingHorizontal: responsive.horizontal }]}
        >
          <Animated.View
            style={[styles.onlineCard, !isOnline && styles.offlineCard]}
          >
            <View style={[styles.onlineDot, !isOnline && styles.offlineDot]} />
            <View style={styles.availabilityCopy}>
              <Text style={styles.onlineTitle}>
                {isOnline ? "You are online" : "You are offline"}
              </Text>
              <Text style={styles.onlineSubtitle}>
                {isOnline
                  ? "Ride requests appear below"
                  : "You will not receive ride requests"}
              </Text>
            </View>
            <TouchableOpacity
              onPress={toggleOnline}
              accessibilityRole="switch"
              accessibilityState={{ checked: isOnline }}
              style={[styles.switchTrack, !isOnline && styles.offlineSwitch]}
            >
              <Animated.View
                style={[
                  styles.switchKnob,
                  {
                    transform: [
                      {
                        translateX: switchProgress.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, 23],
                        }),
                      },
                    ],
                  },
                ]}
              />
            </TouchableOpacity>
          </Animated.View>
          {!isOnline && (
            <Animated.View style={styles.offlineAlert}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={colors.alert}
              />
              <Text style={styles.offlineAlertText}>
                You are offline. Turn on availability to receive ride requests.
              </Text>
            </Animated.View>
          )}
          <View style={styles.wallet}>
            <Ionicons name="wallet-outline" size={19} color={colors.white} />
            <View style={{ marginLeft: 22 }}>
              <Text style={styles.walletLabel}>Wallet</Text>
              <Text style={styles.walletValue}>
                ₦{balance.toLocaleString()}
              </Text>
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
      <Modal
        visible={chatOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setChatOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.chatKeyboard}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 18 : 0}
        >
          <View style={styles.chatOverlay}>
            <ScrollView
              contentContainerStyle={styles.chatOverlayContent}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.chatModal}>
                <View style={styles.chatHeader}>
                  <Text style={styles.chatTitle}>Messages</Text>
                  <TouchableOpacity
                    onPress={() => setChatOpen(false)}
                    accessibilityLabel="Close messages"
                  >
                    <Ionicons name="close" size={22} color={colors.ink} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.chatEmpty}>No messages yet</Text>
                <TextInput
                  placeholder="Write a message..."
                  placeholderTextColor={colors.muted}
                  style={styles.chatInput}
                  autoFocus
                  returnKeyType="send"
                  blurOnSubmit={false}
                />
                <TouchableOpacity
                  style={styles.chatSend}
                  onPress={() => setChatOpen(false)}
                >
                  <Text style={styles.chatSendText}>Send message</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
