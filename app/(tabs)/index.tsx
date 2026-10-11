import { HomeScreen } from "../../components/home-screen";
import { HireDriverScreen } from "../../components/hire-driver-screen";
import { useHireDriver } from "../../lib/use-hire-driver";

export default function HomeRoute() {
  const { hireDriver, loading } = useHireDriver();
  if (loading) return null;
  // Drivers of car-hire cars get their hire schedule instead of ride requests and a wallet.
  return hireDriver ? <HireDriverScreen /> : <HomeScreen />;
}
