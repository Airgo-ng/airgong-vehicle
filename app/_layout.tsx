import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { WalletProvider } from "../context/wallet-context";
import { RideProvider } from "../context/ride-context";
import { AppLoading } from "../components/app-loading";

export default function RootLayout() {
  return (
    <WalletProvider>
      <RideProvider>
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
      </RideProvider>
    </WalletProvider>
  );
}
