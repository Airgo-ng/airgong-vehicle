// @ts-nocheck
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Text, TextInput, TouchableOpacity, View } from "react-native";
import { colors, styles } from "./theme";
import {
  PaymentProcessingScreen,
  TopUpFailureSheet,
  TopUpSuccessScreen,
} from "./top-up-result-screen";
import { useWallet } from "../context/wallet-context";

const amounts = [2000, 5000, 10000];
const methods = [
  {
    icon: "business-outline",
    title: "Bank transfer",
    subtitle: "Paystack secured",
  },
  { icon: "card-outline", title: "Debit card", subtitle: "Visa ending 4417" },
  { icon: "grid-outline", title: "USSD", subtitle: "Any Nigerian bank" },
] as const;

export function TopUpWalletScreen({
  onBack,
  onBalanceChange,
}: {
  onBack: () => void;
  onBalanceChange?: (amount: number) => void;
}) {
  const [amount, setAmount] = useState(5000);
  const [selectedMethod, setSelectedMethod] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [paymentState, setPaymentState] = useState<
    "idle" | "processing" | "success" | "failure"
  >("idle");
  const { balance: walletBalance } = useWallet();
  const balanceAfter = walletBalance + amount;

  if (paymentState === "processing") return <PaymentProcessingScreen />;
  if (paymentState === "success")
    return (
      <TopUpSuccessScreen
        amount={amount}
        balance={walletBalance + amount}
        onDone={() => {
          onBalanceChange?.(amount);
          onBack();
        }}
      />
    );
  if (paymentState === "failure")
    return (
      <TopUpFailureSheet
        onRetry={() => setPaymentState("processing")}
        onOtherMethod={() => setPaymentState("idle")}
      />
    );

  return (
    <View style={styles.topUpPage}>
      <View style={styles.topUpHeader}>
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
      <View style={styles.topUpContent}>
        <Text style={styles.amountLabel}>How much?</Text>
        <TextInput
          value={`₦${amount.toLocaleString()}`}
          onChangeText={(value) =>
            setAmount(Number(value.replace(/[^0-9]/g, "")) || 0)
          }
          keyboardType="numeric"
          style={styles.amountInput}
          accessibilityLabel="Top up amount"
        />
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
      </View>
      <View style={styles.topUpFooter}>
        <TouchableOpacity
          style={styles.addButton}
          accessibilityRole="button"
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
              onPress={() => {
                setShowConfirmation(false);
                setPaymentState("processing");
                setTimeout(
                  () =>
                    setPaymentState(
                      selectedMethod === 0 ? "success" : "failure",
                    ),
                  1600,
                );
              }}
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
