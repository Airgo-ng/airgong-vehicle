import { useLocalSearchParams, useRouter } from "expo-router";
import { TopUpWalletScreen } from "../components/top-up-wallet-screen";

/** Also the Paystack return address: airgo-driver://wallet-top-up?reference=… */
export default function WalletTopUpRoute() {
  const router = useRouter();
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  return (
    <TopUpWalletScreen
      resumeReference={typeof reference === "string" && reference ? reference : undefined}
      onBack={close}
      onDone={() => router.replace("/")}
    />
  );
}
