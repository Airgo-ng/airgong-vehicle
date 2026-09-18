import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { colors, styles } from "./theme";

export function AppLoading({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 650);
    return () => clearTimeout(timer);
  }, []);
  if (!loading) return <>{children}</>;
  return (
    <View style={styles.appSkeleton}>
      <View style={styles.skeletonHeader} />
      <View style={styles.skeletonBlock} />
      <View style={styles.skeletonBlockShort} />
      <ActivityIndicator size="small" color={colors.navy} />
    </View>
  );
}
