import type { ComponentType } from 'react'
import type { LucideProps } from 'lucide-react-native'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Bell,
  BuildingComplex,
  CircleUser,
  CircleCheck,
  CheckCircle,
  ChevronRight,
  Circle,
  CircleDot,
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

type IconName = string
type Props = LucideProps & { name: IconName }

const iconMap: Record<string, ComponentType<LucideProps>> = {
  "home-outline": BuildingComplex,
  "person-outline": CircleUser,
  "alert-circle-outline": AlertCircle,
  "alert-outline": AlertCircle,
  "arrow-back": ArrowLeft,
  "document-text-outline": FileText,
  bank: Landmark,
  "card-outline": Banknote,
  "camera-outline": Image,
  "chatbubble-outline": MessageSquare,
  "chatbox-outline": MessageSquare,
  "notification-outline": Bell,
  checkmark: CircleCheck,
  "checkmark-circle-outline": CheckCircle,
  "chevron-forward": ChevronRight,
  close: X,
  "grid-outline": Grid3X3,
  location: MapPin,
  "location-outline": MapPin,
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
  "document-outline": FileText,
  "ellipsis-horizontal": Circle,
};

export function Ionicons({ name, ...props }: Props) {
  const Icon = iconMap[name] ?? Circle
  return <Icon {...props} />
}
