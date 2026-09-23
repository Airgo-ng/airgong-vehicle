import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { dashboardFor, useAuth } from "../context/auth-context";

export default function Index() {
  const { status, user } = useAuth();

  if (status === "loading") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color="#080891" />
      </View>
    );
  }

  return <Redirect href={user ? dashboardFor(user) : "/auth"} />;
}
