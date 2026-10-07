import { Ionicons } from "../lib/icons";
import * as Linking from "expo-linking";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, styles } from "./theme";
import {
  PaymentProcessingScreen,
  TopUpFailureSheet,
  TopUpSuccessScreen,
} from "./top-up-result-screen";
import { useAuth } from "../context/auth-context";
import { driverApi, type TopUpMethod } from "../lib/driver-api";

const POLL_INTERVAL_MS = 4000;
const POLL_LIMIT_MS = 10 * 60 * 1000;

const amounts = [2000, 5000, 10000];
const methods = [
  {
    icon: "business-outline",
    title: "Bank transfer",
    subtitle: "From any Nigerian bank",
  },
  { icon: "card-outline", title: "Debit card", subtitle: "Visa, Mastercard or Verve" },
  { icon: "grid-outline", title: "USSD", subtitle: "GTBank customers only (*737#)" },
] as const;

/**
 * Tops up the driver's prepaid wallet through Paystack. The checkout opens in the browser; when the
 * driver comes back (or Paystack redirects to airgo-driver://wallet-top-up?reference=…) we ask the
 * server, which verifies with Paystack and credits the wallet exactly once.
 */
export function TopUpWalletScreen({
  onBack,
  onDone,
  resumeReference,
}: {
  onBack: () => void;
  onDone?: () => void;
  resumeReference?: string;
}) {
  const { token } = useAuth();
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState(5000);
  const [selectedMethod, setSelectedMethod] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [paymentState, setPaymentState] = useState<
    "idle" | "starting" | "waiting" | "success" | "failure"
  >(resumeReference ? "waiting" : "idle");
  const [walletBalance, setWalletBalance] = useState(0);
  const [minimumOnlineBalance, setMinimumOnlineBalance] = useState(300);
  const [creditedAmount, setCreditedAmount] = useState(0);
  const [error, setError] = useState("");
  const reference = useRef(resumeReference || "");
  const pollStartedAt = useRef(Date.now());
  const balanceAfter = walletBalance + amount;
  const [minimumTopUp, setMinimumTopUp] = useState(1000);

  useEffect(() => {
    if (!token) return;
    driverApi.wallet(token).then((wallet) => {
      if (!wallet.driverWallet) return;
      setWalletBalance(wallet.driverWallet.balance);
      setMinimumOnlineBalance(wallet.driverWallet.minimumOnlineBalance);
      if (wallet.driverWallet.minimumTopUp) setMinimumTopUp(wallet.driverWallet.minimumTopUp);
    }).catch(() => undefined);
  }, [token]);

  const checkPayment = useCallback(async () => {
    if (!token || !reference.current) return;
    try {
      const status = await driverApi.topUpStatus(token, reference.current);
      if (status.status === "success") {
        setCreditedAmount(status.amount);
        setWalletBalance(status.balance);
        setMinimumOnlineBalance(status.minimumOnlineBalance);
        setPaymentState("success");
      } else if (status.status === "failed") {
        setPaymentState("failure");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not check your payment.");
    }
  }, [token]);

  // While waiting, check now, every few seconds, and whenever the driver returns to the app.
  useEffect(() => {
    if (paymentState !== "waiting") return;
    pollStartedAt.current = Date.now();
    void checkPayment();
    const timer = setInterval(() => {
      if (Date.now() - pollStartedAt.current > POLL_LIMIT_MS) clearInterval(timer);
      else void checkPayment();
    }, POLL_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void checkPayment();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [paymentState, checkPayment]);

  const startPayment = async () => {
    if (!token) return;
    setShowConfirmation(false);
    setError("");
    setPaymentState("starting");
    try {
      const method = methods[selectedMethod].title as TopUpMethod;
      const started = await driverApi.startTopUp(token, amount, method, Linking.createURL("wallet-top-up"));
      reference.current = started.reference;
      setPaymentState("waiting");
      await Linking.openURL(started.authorizationUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start the payment.");
      setPaymentState("idle");
    }
  };

  if (paymentState === "starting") return <PaymentProcessingScreen />;
  if (paymentState === "waiting")
    return (
      <View style={styles.processingScreen}>
        <ActivityIndicator color={colors.navy} size="large" />
        <Text style={styles.processingTitle}>Waiting for your payment</Text>
        <Text style={styles.processingCopy}>
          Finish paying on the Paystack page, then come back here. Your wallet updates automatically.
        </Text>
        {error ? <Text style={[styles.processingCopy, { color: "#b42318" }]}>{error}</Text> : null}
        <TouchableOpacity style={[styles.addButton, { marginTop: 24, alignSelf: "stretch" }]} onPress={() => void checkPayment()}>
          <Text style={styles.addButtonText}>I have paid, check now</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.otherMethodButton} onPress={onBack}>
          <Text style={styles.otherMethodText}>Close</Text>
        </TouchableOpacity>
      </View>
    );
  if (paymentState === "success")
    return (
      <TopUpSuccessScreen
        amount={creditedAmount || amount}
        balance={walletBalance}
        minimumOnlineBalance={minimumOnlineBalance}
        onDone={onDone || onBack}
      />
    );
  if (paymentState === "failure")
    return (
      <TopUpFailureSheet
        onRetry={() => void startPayment()}
        onOtherMethod={() => setPaymentState("idle")}
      />
    );

  return (
    <View style={styles.topUpPage}>
      <View style={[styles.topUpHeader, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.topUpTitle}>Top up wallet</Text>
        <View style={styles.topUpHeaderSpacer} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.topUpContent, { flex: undefined }]} keyboardShouldPersistTaps="handled">
        <Text style={styles.amountLabel}>How much?</Text>
        <TextInput
          placeholderTextColor={colors.placeholder}
          value={`₦${amount.toLocaleString()}`}
          onChangeText={(value) =>
            setAmount(Number(value.replace(/[^0-9]/g, "")) || 0)
          }
          keyboardType="numeric"
          style={styles.amountInput}
          accessibilityLabel="Top up amount"
        />
        <Text style={[styles.paymentSubtitle, { marginTop: 6 }]}>
          Minimum top-up is ₦{minimumTopUp.toLocaleString()}.
        </Text>
        <View style={styles.amountChoices}>
          {amounts.map((value) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.amountChoice,
                amount === value && styles.selectedAmountChoice,
              ]}
              onPress={() => setAmount(value)}
            >
              <Text
                style={[
                  styles.amountChoiceText,
                  amount === value && styles.selectedAmountText,
                ]}
              >
                ₦{value.toLocaleString()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.payWithTitle}>Pay with</Text>
        <View style={styles.paymentMethods}>
          {methods.map((method, index) => (
            <TouchableOpacity
              key={method.title}
              style={[
                styles.paymentMethod,
                selectedMethod === index && styles.selectedPaymentMethod,
              ]}
              onPress={() => setSelectedMethod(index)}
            >
              <Ionicons
                name={method.icon}
                size={24}
                color={selectedMethod === index ? colors.navy : colors.muted}
              />
              <View style={styles.paymentCopy}>
                <Text style={styles.paymentTitle}>{method.title}</Text>
                <Text style={styles.paymentSubtitle}>{method.subtitle}</Text>
              </View>
              <View
                style={[
                  styles.radio,
                  selectedMethod === index && styles.selectedRadio,
                ]}
              >
                {selectedMethod === index && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
      <View style={[styles.topUpFooter, { paddingBottom: Math.max(16, insets.bottom + 12) }]}>
        {error ? <Text style={[styles.paymentSubtitle, { color: "#b42318", marginBottom: 10 }]}>{error}</Text> : null}
        <TouchableOpacity
          style={[styles.addButton, amount < minimumTopUp && { opacity: 0.5 }]}
          accessibilityRole="button"
          disabled={amount < minimumTopUp}
          onPress={() => setShowConfirmation(true)}
        >
          <Text style={styles.addButtonText}>
            Add ₦{amount.toLocaleString()}
          </Text>
        </TouchableOpacity>
      </View>
      <Modal
        visible={showConfirmation}
        transparent
        animationType="slide"
        onRequestClose={() => setShowConfirmation(false)}
      >
        <View style={styles.confirmOverlay}>
          <View style={styles.confirmSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.confirmHeader}>
              <Text style={styles.confirmTitle}>Confirm top up</Text>
              <TouchableOpacity
                onPress={() => setShowConfirmation(false)}
                accessibilityLabel="Close confirmation"
              >
                <Ionicons name="close" size={30} color={colors.ink} />
              </TouchableOpacity>
            </View>
            <Text style={styles.confirmAmount}>₦{amount.toLocaleString()}</Text>
            <Text style={styles.confirmSubtitle}>into your Airgo wallet</Text>
            <View style={styles.confirmSummary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Paying with</Text>
                <Text style={styles.summaryValue}>
                  {methods[selectedMethod].title}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Balance now</Text>
                <Text style={styles.summaryValue}>
                  ₦{walletBalance.toLocaleString()}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Balance after</Text>
                <Text style={styles.summaryEarned}>
                  ₦{balanceAfter.toLocaleString()}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => void startPayment()}
            >
              <Text style={styles.addButtonText}>
                Pay ₦{amount.toLocaleString()}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
