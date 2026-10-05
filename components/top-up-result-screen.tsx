// @ts-nocheck
import { Ionicons } from "../lib/icons";
import { Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, styles } from "./theme";

export function PaymentProcessingScreen() {
  return (
    <View style={styles.processingScreen}>
      <View style={styles.processingIcon}>
        <Ionicons name="refresh" size={30} color={colors.navy} />
      </View>
      <Text style={styles.processingTitle}>Confirming your payment</Text>
      <Text style={styles.processingCopy}>
        This usually takes a few seconds. Do not close the app.
      </Text>
    </View>
  );
}

export function TopUpSuccessScreen({
  amount,
  balance,
  minimumOnlineBalance = 300,
  onDone,
}: {
  amount: number;
  balance: number;
  minimumOnlineBalance?: number;
  onDone: () => void;
}) {
  const insets = useSafeAreaInsets();
  const ready = balance > minimumOnlineBalance;
  return (
    <View style={[styles.resultScreen, { paddingBottom: Math.max(24, insets.bottom + 16) }]}>
      <View style={styles.resultContent}>
        <View style={styles.successResultIcon}>
          <Ionicons name="checkmark" size={30} color={colors.green} />
        </View>
        <Text style={styles.resultTitle}>{ready ? "You are ready to work" : "Top up received"}</Text>
        <Text style={styles.resultCopy}>
          ₦{amount.toLocaleString()} added. Your wallet balance is ₦
          {balance.toLocaleString()}
          {ready
            ? ". You are online and ride requests are now visible."
            : ". Top up again to go online."}
        </Text>
        <View style={styles.resultBalance}>
          <Ionicons name="wallet-outline" size={34} color={colors.white} />
          <View>
            <Text style={styles.resultBalanceLabel}>Wallet balance</Text>
            <Text style={styles.resultBalanceAmount}>
              ₦{balance.toLocaleString()}
            </Text>
          </View>
        </View>
      </View>
      <TouchableOpacity style={styles.addButton} onPress={onDone}>
        <Text style={styles.addButtonText}>{ready ? "See ride requests" : "Done"}</Text>
      </TouchableOpacity>
    </View>
  );
}

export function TopUpFailureSheet({
  onRetry,
  onOtherMethod,
}: {
  onRetry: () => void;
  onOtherMethod: () => void;
}) {
  return (
    <View style={styles.confirmOverlay}>
      <View style={styles.failureSheet}>
        <View style={styles.sheetHandle} />
        <View style={styles.failureIcon}>
          <Ionicons name="alert-outline" size={34} color="#c98200" />
        </View>
        <Text style={styles.failureTitle}>Top up did not go through</Text>
        <Text style={styles.failureCopy}>
          No money left your account. Try again or use another method.
        </Text>
        <TouchableOpacity style={styles.addButton} onPress={onRetry}>
          <Text style={styles.addButtonText}>Try again</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.otherMethodButton}
          onPress={onOtherMethod}
        >
          <Text style={styles.otherMethodText}>Use another method</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
