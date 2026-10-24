import { useRouter } from "expo-router";
import { PARTNER_SLIDES } from "../../components/welcome/slides";
import { WelcomeScreen } from "../../components/welcome/welcome-screen";
import { markWelcomeSeen } from "../../lib/welcome-seen";

export default function Welcome() {
  const router = useRouter();
  return (
    <WelcomeScreen
      slides={PARTNER_SLIDES}
      onDone={() => {
        void markWelcomeSeen();
        router.replace("/auth");
      }}
    />
  );
}
