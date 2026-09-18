// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";
import { TopUpWalletScreen } from "./top-up-wallet-screen";
import { useWallet } from "../context/wallet-context";

const transactions = [
  ["Top up", "Today, 8:12 am", "+ ₦5,000", true],
  ["Commission · Wuse 2 to Jabi", "Today, 7:40 am", "− ₦495", false],
  ["Refund · cancelled trip", "Yesterday", "+ ₦330", true],
  ["Commission · Garki to Maitama", "Yesterday", "− ₦385", false],
] as const;

export function WalletScreen() {
  const [showTopUp, setShowTopUp] = useState(false);
  const { balance: walletBalance, addFunds } = useWallet();
  const minimumBalance = 1000;
  const isInactive = walletBalance < minimumBalance;
  const amountNeeded = minimumBalance - walletBalance;

  if (showTopUp)
    return (
      <TopUpWalletScreen
        onBack={() => setShowTopUp(false)}
        onBalanceChange={addFunds}
      />
    );

  return (
    <View style={styles.walletPage}>
      <View style={styles.walletHeader}>
        <Text style={styles.walletLogo}>
          Airgo<Text style={styles.logoAccent}>.</Text>
          <Text style={styles.walletLogoAccent}>ng</Text> wallet
        </Text>
        <View style={styles.profilePill}>
          <View style={styles.profilePhoto} />
          <Text style={styles.profileName}>Victor</Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.walletContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.balanceCard, isInactive && styles.inactiveBalanceCard]}
        >
          <Text style={styles.balanceLabel}>Wallet balance</Text>
          <Text style={styles.balanceAmount}>
            ₦{walletBalance.toLocaleString()}
          </Text>
          <View style={styles.activeRow}>
            <Ionicons
              name={
                isInactive ? "alert-circle-outline" : "checkmark-circle-outline"
              }
              size={20}
              color={isInactive ? colors.white : "#75e1ae"}
            />
            <Text style={styles.activeText}>
              {isInactive
                ? "Inactive · you cannot see ride requests"
                : "Active · you can accept rides"}
            </Text>
          </View>
        </View>
        {isInactive && (
          <View style={styles.walletWarning}>
            <View style={styles.warningTitleRow}>
              <Ionicons
                name="alert-circle-outline"
                size={22}
                color={colors.alert}
              />
              <Text style={styles.warningTitle}>
                Add ₦{amountNeeded.toLocaleString()} to start working again
              </Text>
            </View>
            <Text style={styles.warningCopy}>
              You need at least ₦1,000 in your wallet to see and accept ride
              requests.
            </Text>
          </View>
        )}
        <TouchableOpacity
          style={styles.topUpButton}
          onPress={() => setShowTopUp(true)}
        >
          <Text style={styles.topUpButtonText}>
            {isInactive ? "Top up now" : "Top up wallet"}
          </Text>
        </TouchableOpacity>
        <View style={styles.walletInfo}>
          <View style={styles.infoTitleRow}>
            <Ionicons
              name="shield-checkmark-outline"
              size={22}
              color={colors.navy}
            />
            <Text style={styles.infoTitle}>How your wallet works</Text>
          </View>
          {[
            "Airgo takes 11% from your wallet each time you accept a job",
            "Passengers pay you directly at the end of the trip",
            "Keep at least ₦1,000 to stay active",
            "Cancelled ride are refunded to your wallet",
          ].map((item) => (
            <View style={styles.bulletRow} key={item}>
              <Text style={styles.bullet}>•</Text>
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.recentTitle}>Recent</Text>
        <View style={styles.transactionCard}>
          {transactions.map(([title, date, amount, positive], index) => (
            <View
              style={[
                styles.transactionRow,
                index < transactions.length - 1 && styles.transactionDivider,
              ]}
              key={title}
            >
              <View>
                <Text style={styles.transactionTitle}>{title}</Text>
                <Text style={styles.transactionDate}>{date}</Text>
              </View>
              <Text
                style={[
                  styles.transactionAmount,
                  positive && styles.positiveAmount,
                ]}
              >
                {amount}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
