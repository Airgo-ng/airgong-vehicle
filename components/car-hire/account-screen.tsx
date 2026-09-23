import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/auth-context";
import { Ionicons } from "../../lib/icons";
import { styles, colors } from "../theme";

type AccountRowProps = {
  icon: string;
  label: string;
  detail?: string;
  onPress?: () => void;
};

function AccountRow({ icon, label, detail, onPress }: AccountRowProps) {
  return (
    <TouchableOpacity
      style={styles.partnerAccountRow}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon as never} size={20} color={colors.muted} />
      <Text style={styles.partnerAccountLabel}>{label}</Text>
      {detail && <Text style={styles.partnerAccountDetail}>{detail}</Text>}
      <Ionicons name="chevron-forward" size={22} color={colors.muted} />
    </TouchableOpacity>
  );
}

function AccountGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <Text style={styles.partnerSectionTitle}>{title}</Text>
      <View style={styles.partnerAccountGroup}>{children}</View>
    </>
  );
}

export function PartnerAccountScreen() {
  const router = useRouter();
  const { logout, user } = useAuth();
  return (
    <View style={styles.partnerAccountPage}>
      <ScrollView contentContainerStyle={styles.partnerAccountContent}>
        <Text style={styles.partnerAccountTitle}>Account</Text>
        <View style={styles.partnerProfileCard}>
          <View style={styles.partnerAvatar} />
          <View>
            <Text style={styles.partnerName}>
              {user?.name || "Airgo partner"}
            </Text>
            <Text style={styles.partnerEmail}>victor@email.com</Text>
            <Text style={styles.partnerVerified}>Verified partner</Text>
          </View>
        </View>
        <AccountGroup title="Your cars">
          <AccountRow icon="car-outline" label="Manage cars" />
          <View style={styles.partnerDivider} />
          <AccountRow
            icon="card-outline"
            label="Payout account"
            detail="•••• 7723"
          />
        </AccountGroup>
        <AccountGroup title="Account">
          <AccountRow icon="person-outline" label="Personal information" />
          <View style={styles.partnerDivider} />
          <AccountRow
            icon="shield-checkmark-outline"
            label="Documents"
            detail="Verified"
          />
        </AccountGroup>
        <AccountGroup title="Support">
          <AccountRow icon="call-outline" label="Help centre" />
          <View style={styles.partnerDivider} />
          <AccountRow icon="chatbubble-outline" label="Contact Airgo" />
        </AccountGroup>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.partnerSignOut}
          onPress={async () => {
            await logout();
            router.replace("/auth");
          }}
        >
          <Text style={styles.partnerSignOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

export default PartnerAccountScreen;
