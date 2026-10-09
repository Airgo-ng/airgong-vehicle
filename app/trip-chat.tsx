import { useLocalSearchParams, useRouter } from "expo-router";
import { TripChatScreen } from "../components/trip-chat-screen";

export default function TripChatRoute() {
  const router = useRouter();
  const { bookingId, title } = useLocalSearchParams<{ bookingId?: string; title?: string }>();
  return <TripChatScreen bookingId={String(bookingId || "")} title={typeof title === "string" ? title : undefined} onBack={() => router.back()} />;
}
