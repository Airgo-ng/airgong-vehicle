import type { ComponentType } from "react";
import type { LucideProps } from "lucide-react-native";
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Box,
  BuildingComplex,
  BusFront,
  Check,
  CheckCircle,
  ChevronRight,
  Circle,
  CircleDot,
  Eye,
  EyeOff,
  FileText,
  Image,
  Landmark,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  User,
  Wallet,
  X,
  Car,
  Grid3X3,
} from "lucide-react-native";

type IconName = string;
type Props = LucideProps & { name: IconName };

const iconMap: Record<string, ComponentType<LucideProps>> = {
  "alert-circle-outline": AlertCircle,
  "alert-outline": AlertCircle,
  "arrow-back": ArrowLeft,
  bank: Landmark,
  "card-outline": Banknote,
  "camera-outline": Image,
  "chatbubble-outline": MessageSquare,
  checkmark: Check,
  "checkmark-circle-outline": CheckCircle,
  "chevron-forward": ChevronRight,
  close: X,
  "grid-outline": Grid3X3,
  location: MapPin,
  "location-outline": MapPin,
  "locate-outline": CircleDot,
  "navigate-outline": Navigation,
  "radio-button-on-outline": CircleDot,
  refresh: RefreshCw,
  "shield-checkmark-outline": ShieldCheck,
  star: Star,
  "user-outline": User,
  "wallet-o": Wallet,
  "wallet-outline": Wallet,
  "call-outline": Phone,
  "car-outline": Car,
  "document-text-outline": FileText,
  "ellipsis-horizontal": Circle,
  "eye-outline": Eye,
  "eye-off-outline": EyeOff,
  "cube-outline": Box,
  "bus-outline": BusFront,
  "checkmark-outline": Check,
  "checkmark-circle": CheckCircle,
  "person-outline": User,
  "home-outline": BuildingComplex,
};

export function Ionicons({ name, ...props }: Props) {
  const Icon = iconMap[name] ?? Circle;
  return <Icon {...props} />;
}
