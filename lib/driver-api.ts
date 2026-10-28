import { apiRequest } from "./api-client";

export type DriverVehicle = {
  _id: string;
  name?: string;
  type?: string;
  vehicleNumber?: string;
  image?: string;
  images?: string[];
  isApproved?: boolean;
};

export type DriverRating = { average: number | null; count: number };

export type RegisteredVehicle = { make: string; colour: string; plate: string };

export type GeoPoint = {
  type: "Point";
  coordinates: [number, number];
};

/** Package and recipient for a delivery; sent only once the delivery is agreed. */
export type DeliveryDetails = {
  packageSize?: "Document" | "Small" | "Medium" | "Large";
  fragile?: boolean;
  description?: string;
  recipientName?: string;
  recipientPhone?: string;
  /** Who pays the rider: the sender at pickup or the recipient at drop-off. */
  payer?: "pickup" | "dropoff";
};

export type DriverBooking = {
  ridePaymentMethod?: "Cash" | "Bank transfer";
  delivery?: DeliveryDetails;
  /** Airgo welcome offer: collect `customerPays` from the customer; Airgo adds `discount` to the wallet after the trip. */
  welcomeOffer?: { percent: number; discount: number; customerPays: number; status: "reserved" | "held" | "credited" | "withheld" | "released" };
  _id: string;
  rideRequestId?: string;
  itemName: string;
  clientName?: string;
  clientPhone?: string;
  deliveryAddress?: string;
  totalPrice: string;
  netPayout?: number;
  status: string;
  driverArrivedAt?: string;
  pickupCoords?: GeoPoint;
  dropoffCoords?: GeoPoint;
  createdAt: string;
  updatedAt?: string;
};

export type DriverDashboard = {
  driver: {
    _id: string;
    name: string;
    email: string;
    phoneNumber?: string;
    profileImageUrl?: string;
  };
  vehicle: DriverVehicle | null;
  registeredVehicle: RegisteredVehicle | null;
  rating: DriverRating;
  availability: {
    isOnline: boolean;
    onlineSince: string | null;
    onlineMinutesToday: number;
  };
  stats: { tripsToday: number; earningsToday: number };
  earnings: {
    pending: number;
    paid: number;
    failed: number;
    totalEarnings: number;
  };
  wallet: { model: string; currency: "NGN"; balance: number };
  /** Prepaid wallet the driver tops up; at least minimumOnlineBalance keeps them online. */
  driverWallet?: PrepaidWallet;
  activeTrip: DriverBooking | null;
};

export type PrepaidWallet = {
  currency: "NGN";
  balance: number;
  minimumOnlineBalance: number;
  commissionRate?: number;
  minimumTopUp?: number;
  transactions?: PrepaidWalletTransaction[];
  /** Bonus money from Airgo (welcome-offer shares). The driver moves it to the main wallet. */
  bonus?: { balance: number; transactions: PrepaidWalletTransaction[] };
};

export type PrepaidWalletTransaction = {
  _id: string;
  /** bonus: Airgo bonus added to the bonus wallet. transfer: bonus moved to the main wallet. */
  type: "topup" | "debit" | "refund" | "adjustment" | "bonus" | "transfer";
  wallet?: "main" | "bonus";
  amount: number;
  status: "pending" | "success" | "failed";
  description?: string;
  createdAt: string;
};

export type TopUpMethod = "Bank transfer" | "Debit card" | "USSD";
export type TopUpStatus = {
  reference: string;
  amount: number;
  status: "pending" | "success" | "failed";
  balance: number;
  isOnline: boolean;
  minimumOnlineBalance: number;
};

export type DriverOffer = {
  driverId: string;
  fare: number;
  createdAt?: string;
};

/** A ride whose fare is still being agreed between the passenger and this driver. */
export type FareNegotiation = DriverBooking & {
  offerStatus: "Pending Partner" | "Pending Client" | string;
  counterPrice?: string;
  /** Counter-offers used so far; each side gets two on rides and deliveries. */
  clientCounterCount?: number;
  driverCounterCount?: number;
  /** When the price last changed (the customer's 10-minute reply window starts here). */
  negotiationUpdatedAt?: string;
};

export type AvailableRideRequest = {
  /** How the customer will pay you when the trip ends. */
  paymentMethod?: "Cash" | "Bank transfer";
  _id: string;
  fromAddress: string;
  toAddress: string;
  distance: number;
  offeredPrice: string;
  city?: string;
  createdAt: string;
  status: string;
  driverOffers?: DriverOffer[];
};

export type DriverConversation = {
  booking: {
    _id: string;
    itemName?: string;
    clientName?: string;
    status?: string;
    updatedAt?: string;
  };
  lastMessage: { message?: string; text?: string; createdAt?: string };
};

export type DriverDocuments = { licenseNumber: string; licenseUrl: string; identityUrl: string; vehiclePhotoUrl?: string };

export type DriverProfile = {
  driver: DriverDashboard["driver"] & {
    isApproved?: boolean;
    driversLicenseUrl?: string;
    bankName?: string;
    bankCode?: string;
    accountNumber?: string;
    accountName?: string;
  };
  documents?: DriverDocuments;
  vehicle: DriverVehicle | null;
  registeredVehicle: RegisteredVehicle | null;
  rating: DriverRating;
  /** True for drivers who drive a car-hire partner's car: no wallet and no ride requests. */
  hireDriver?: boolean;
  owner?: HireOwner | null;
};

export type HireOwner = { id: string; name: string; phone: string; email: string };

/** One hire booked on the car a car-hire driver drives. */
export type HireJob = {
  id: string;
  status: string;
  customerName: string;
  /** Shown once the customer has paid. */
  customerPhone: string;
  pickupAddress: string;
  destinationAddress: string;
  stops: string[];
  startsAt: string;
  endsAt: string;
  durationUnit: "hour" | "day";
  durationValue: number;
  passengers: number;
  outOfState: boolean;
};

export type HireSchedule = {
  car: { id: string; name: string; type: string; plate: string; photo: string; location: string; approved: boolean };
  owner: HireOwner;
  upcoming: HireJob[];
  past: HireJob[];
};

export type DriverTrip = {
  _id: string;
  itemName: string;
  clientName?: string;
  deliveryAddress?: string;
  totalPrice: string;
  netPayout?: number;
  status: string;
  createdAt: string;
  updatedAt?: string;
  rating: { score: number; review?: string } | null;
};

export type ApiPage = {
  hasMore: boolean;
  nextCursor: string | null;
  limit: number;
};

export type EarningsSummary = {
  period: "today" | "week" | "month" | "all";
  from: string | null;
  pending: number;
  paid: number;
  failed: number;
  totalEarnings: number;
};

export type WalletTransaction = {
  _id: string;
  driverPayoutAmount: number;
  platformCommission: number;
  amountCollected: number;
  paymentStatus: "held" | "released" | "disputed" | "refunded";
  payoutStatus: "pending" | "processing" | "success" | "failed";
  createdAt: string;
  payoutReleasedAt?: string;
};

export type DriverWallet = {
  model: "escrow-earnings";
  currency: "NGN";
  balance: number;
  summary: Omit<EarningsSummary, "period" | "from">;
  transactions: WalletTransaction[];
  driverWallet?: PrepaidWallet;
};

export type NotificationPreferences = Partial<{
  rideRequests: boolean;
  tripUpdates: boolean;
  chatMessages: boolean;
  payouts: boolean;
  promotions: boolean;
}>;

export const driverApi = {
  profile: (token: string) =>
    apiRequest<DriverProfile>("driver/me", { token }),

  dashboard: (token: string) =>
    apiRequest<DriverDashboard>("driver/dashboard", { token }),

  /** Car-hire drivers: their car, its owner and the hires booked on it. */
  hires: (token: string) =>
    apiRequest<HireSchedule>("driver/hires", { token }),

  /** How far from a pickup this driver or rider gets new requests (km). */
  requestRadius: (token: string) =>
    apiRequest<{ requestRadiusKm: number; options: number[] }>("driver/request-radius", { token }),

  setRequestRadius: (token: string, requestRadiusKm: number) =>
    apiRequest<{ message: string; requestRadiusKm: number; options: number[] }>("driver/request-radius", {
      method: "PUT", token, body: { requestRadiusKm },
    }),

  availableRequests: (
    token: string,
    coordinates?: { latitude: number; longitude: number },
  ) => {
    const query = coordinates
      ? `?lat=${encodeURIComponent(coordinates.latitude)}&lon=${encodeURIComponent(coordinates.longitude)}`
      : "";
    return apiRequest<AvailableRideRequest[]>(`ride-requests/available${query}`, {
      token,
    });
  },

  setAvailability: (
    token: string,
    isOnline: boolean,
    coordinates?: { latitude: number; longitude: number },
  ) =>
    apiRequest<{
      message: string;
      isOnline: boolean;
      onlineSince: string | null;
      onlineMinutesToday: number;
    }>("driver/availability", {
      method: "PUT",
      token,
      body: { isOnline, ...coordinates },
    }),

  conversations: (token: string) =>
    apiRequest<{ conversations: DriverConversation[] }>("driver/chats", {
      token,
    }),

  trips: (
    token: string,
    options: {
      period?: "today" | "week" | "month" | "all";
      status?: "active" | "completed" | "cancelled" | "all";
      cursor?: string | null;
      limit?: number;
    } = {},
  ) => {
    const query = new URLSearchParams();
    query.set("period", options.period || "week");
    query.set("status", options.status || "completed");
    query.set("limit", String(options.limit || 10));
    if (options.cursor) query.set("cursor", options.cursor);
    return apiRequest<{ trips: DriverTrip[]; page: ApiPage }>(
      `driver/trips?${query.toString()}`,
      { token },
    );
  },

  earnings: (
    token: string,
    period: "today" | "week" | "month" | "all" = "week",
  ) => apiRequest<EarningsSummary>(`driver/earnings/summary?period=${period}`, { token }),

  wallet: (token: string) =>
    apiRequest<DriverWallet>("driver/wallet", { token }),

  updateProfile: (token: string, userId: string, body: {
    name?: string; phoneNumber?: string; bankName?: string; accountNumber?: string; accountName?: string;
    /** A data:image/...;base64 URL; customers see this photo on bids and trips. */
    profileImage?: string;
  }) => apiRequest<{ message: string; user?: { profileImageUrl?: string } }>(`auth/profile/${encodeURIComponent(userId)}`, {
    method: "PUT", token, body, timeoutMs: body.profileImage ? 45_000 : 15_000,
  }),

  updateDocuments: (token: string, body: { licenseDataUrl?: string; identityDataUrl?: string; licenseNumber?: string; vehiclePhotoDataUrl?: string }) =>
    apiRequest<{ message: string; documents: DriverDocuments }>("driver/documents", { method: "PUT", token, body, timeoutMs: 45_000 }),

  offers: (token: string) =>
    apiRequest<{ offers: FareNegotiation[] }>("driver/offers", { token }),

  respondToOffer: (token: string, bookingId: string, action: "accept" | "reject" | "counter", fare?: number) =>
    apiRequest<{ message: string; booking: FareNegotiation }>(`driver/bookings/${encodeURIComponent(bookingId)}/counter-offer`, {
      method: "PUT",
      token,
      body: { action, ...(fare ? { fare } : {}) },
    }),

  startTopUp: (token: string, amount: number, method: TopUpMethod, callbackUrl: string) =>
    apiRequest<{ reference: string; amount: number; authorizationUrl: string }>("driver/wallet/top-up", {
      method: "POST",
      token,
      body: { amount, method, callbackUrl },
    }),

  /** Moves bonus money to the main wallet; all of it when no amount is given. */
  moveBonus: (token: string, amount?: number) =>
    apiRequest<{ message: string; moved: number; balance: number; bonusBalance: number; isOnline: boolean }>("driver/wallet/bonus/move", {
      method: "POST",
      token,
      body: amount ? { amount } : {},
    }),

  topUpStatus: (token: string, reference: string) =>
    apiRequest<TopUpStatus>(`driver/wallet/top-up/${encodeURIComponent(reference)}`, { token }),

  notificationPreferences: (token: string) =>
    apiRequest<NotificationPreferences>("driver/notification-preferences", { token }),

  updateNotificationPreferences: (
    token: string,
    preferences: NotificationPreferences,
  ) => apiRequest<NotificationPreferences>("driver/notification-preferences", {
    method: "PUT",
    token,
    body: preferences,
  }),

  activeTrip: (token: string) =>
    apiRequest<{ trip: DriverBooking | null }>("driver/trips/active", { token }),

  updateLocation: (token: string, latitude: number, longitude: number) =>
    apiRequest<{ message: string; currentLocation: GeoPoint }>("driver/location", {
      method: "PUT",
      token,
      body: { latitude, longitude },
    }),

  markArrived: (token: string, bookingId: string) =>
    apiRequest<{ message: string; driverArrivedAt: string; booking: DriverBooking }>(
      `bookings/${encodeURIComponent(bookingId)}/arrived`,
      { method: "PUT", token },
    ),

  startTrip: (token: string, bookingId: string) =>
    apiRequest<{ message: string; booking: DriverBooking }>(
      `bookings/${encodeURIComponent(bookingId)}/start-trip`,
      { method: "PUT", token },
    ),

  endTrip: (token: string, bookingId: string) =>
    apiRequest<{ message: string; booking: DriverBooking }>(
      `bookings/${encodeURIComponent(bookingId)}/end-trip`,
      { method: "PUT", token },
    ),

  acceptRideRequest: (token: string, requestId: string) =>
    apiRequest<{ message: string; booking: DriverBooking }>(
      `ride-requests/${encodeURIComponent(requestId)}/accept`,
      { method: "POST", token },
    ),

  submitBid: (token: string, requestId: string, fare: number) =>
    apiRequest<{ message: string }>(
      `ride-requests/${encodeURIComponent(requestId)}/driver-offers`,
      { method: "POST", token, body: { fare } },
    ),

  withdrawBid: (token: string, requestId: string) =>
    apiRequest<{ message: string }>(
      `ride-requests/${encodeURIComponent(requestId)}/driver-offers/me`,
      { method: "DELETE", token },
    ),

  /** Rate the customer (1–5 stars) once the trip has ended; rating again replaces the earlier stars. */
  rateCustomer: (token: string, bookingId: string, score: number) =>
    apiRequest<{ summary: { average: number; count: number } }>(
      `bookings/${encodeURIComponent(bookingId)}/ratings`,
      { method: "POST", token, body: { score } },
    ),

  /** The stars this driver already gave the customer on this trip, if any. */
  myTripRating: (token: string, bookingId: string) =>
    apiRequest<{ rating: { score: number } | null }>(
      `bookings/${encodeURIComponent(bookingId)}/ratings/mine`,
      { token },
    ),
};
