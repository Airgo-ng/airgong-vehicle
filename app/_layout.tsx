import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/auth-context";
import { AppLoading } from "../components/app-loading";
import { NotificationProvider } from "../components/notification-provider";
import { AppUpdatePrompt } from "../components/app-update/app-update-prompt";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NotificationProvider>
          <AppLoading>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "slide_from_right",
                animationDuration: 280,
              }}
            />
          </AppLoading>
          <AppUpdatePrompt />
        </NotificationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
