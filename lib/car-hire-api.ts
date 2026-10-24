import { apiRequest } from "./api-client";
import { API_URL } from "./env";

export type HireBooking = {
  _id: string;
  rideRequestId?: string;
  itemId: string;
  itemName: string;
  clientName?: string;
  deliveryAddress?: string;
  pickupAddress?: string;
  destinationAddress?: string;
  /** Extra places the customer wants to go between pickup and destination, in order. */
  stops?: string[];
  checkIn: string;
  checkOut: string;
  guests?: number;
  totalPrice: string;
  netPayout?: number;
  commissionAmount?: number;
  status: string;
  offerStatus?: string;
  offeredPrice?: string;
  counterPrice?: string;
  travelScope?: string;
  rentalType?: string;
  fuelPlan?: string;
  durationUnit?: "hour" | "day";
  durationValue?: number;
  createdAt: string;
  updatedAt?: string;
};

export type HireRequest = {
  id: string;
  carId: string;
  title: string;
  subtitle: string;
  customer: string;
  pickup: string;
  /** Stops between pickup and destination, in the order the customer gave them. */
  stops: string[];
  destination: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  estimatedPrice: number;
  offeredPrice: number;
  counterPrice: number;
  offerStatus?: string;
  status: string;
  durationUnit?: "hour" | "day";
  durationValue?: number;
};

export type HireCar = {
  id: string;
  name: string;
  type: string;
  seats: number;
  status: "on-hire" | "available" | "photos-needed" | "pending-approval";
  photoCount: number;
  coverPhoto: string | null;
  approved: boolean;
};

export type AssignedDriver = { name: string; phone: string; email?: string };
export type RecentHire = { id: string; customer: string; dates: string; amount: string; status: string };
export type CarHireDashboard = {
  partnerName: string;
  city: string;
  hireRequests: HireRequest[];
  cars: HireCar[];
  bookings: HireBooking[];
};
export type HireCarDetails = HireCar & {
  photos: string[];
  features: string;
  plateNumber: string;
  location: string;
  retailPrice: number;
  assignedDriver: AssignedDriver | null;
  recentHires: RecentHire[];
};

export type AddHireCarPayload = {
  name: string;
  type: string;
  capacity: string;
  features: string;
  vehicleNumber: string;
  location: string;
  image: string;
  images: string[];
  driverName?: string;
  driverPhone?: string;
  driverEmail?: string;
  /** Sign-in password for a newly created driver account (ignored for existing accounts). */
  driverPassword?: string;
};

type BackendCar = {
  _id: string;
  name: string;
  type: string;
  capacity?: string;
  features?: string;
  vehicleNumber?: string;
  location?: string;
  retailPrice?: number;
  price?: number;
  image?: string;
  images?: string[];
  available?: boolean;
  isApproved?: boolean;
  driverName?: string;
  driverPhone?: string;
  driverEmail?: string;
};

function numberValue(value: unknown) {
  const parsed = Number(String(value ?? 0).replace(/[^0-9.-]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function mediaUrl(value?: string | null) {
  if (!value) return null;
  if (/^(https?:|data:|file:)/.test(value)) return value;
  return new URL(value.replace(/^\/+/, ""), new URL("../", API_URL)).toString();
}

function isActiveHire(booking: HireBooking) {
  return ["Accepted", "Paid", "Paid - Escrow Secured", "Confirmed", "Trip Started", "Trip Start Pending", "Trip End Pending"].includes(booking.status);
}

// Taxi rides (bookings made from a ride request) belong to the driver, not the car-hire inbox.
function isPendingRequest(booking: HireBooking) {
  if (booking.rideRequestId) return false;
  if (["Cancelled", "Rejected", "Completed", "Completed & Disbursed"].includes(booking.status)) return false;
  return (
    booking.offerStatus === "Pending Partner" ||
    booking.offerStatus === "Pending Client" ||
    (booking.status === "Pending Escrow" && (!booking.offerStatus || booking.offerStatus === "None"))
  );
}

function toCar(car: BackendCar, bookings: HireBooking[]): HireCar {
  const images = [car.image, ...(car.images || [])].filter(Boolean) as string[];
  const active = bookings.some((booking) => booking.itemId === car._id && isActiveHire(booking));
  const status: HireCar["status"] = active
    ? "on-hire"
    : !car.isApproved
      ? "pending-approval"
      : images.length < 5
        ? "photos-needed"
        : "available";
  return {
    id: car._id,
    name: car.name,
    type: car.type,
    seats: numberValue(car.capacity),
    status,
    photoCount: new Set(images).size,
    coverPhoto: mediaUrl(car.image || car.images?.[0]),
    approved: car.isApproved === true,
  };
}

/** The stops a customer added, cleaned up (empty entries dropped). */
export function hireStops(booking: Pick<HireBooking, "stops">) {
  return (Array.isArray(booking.stops) ? booking.stops : []).map((stop) => String(stop || "").trim()).filter(Boolean);
}

function toRequest(booking: HireBooking): HireRequest {
  const pickup = booking.pickupAddress || booking.deliveryAddress || "Pickup not provided";
  const destination = booking.destinationAddress || "Destination not provided";
  const stops = hireStops(booking);
  const offered = numberValue(booking.offeredPrice);
  const counter = numberValue(booking.counterPrice);
  const total = numberValue(booking.totalPrice);
  const clientBid = offered > 0 ? offered : (booking.offerStatus === "Pending Partner" ? total : 0);

  return {
    id: booking._id,
    carId: booking.itemId,
    title: booking.itemName || "Car hire request",
    subtitle: `${pickup} to ${destination}${stops.length ? ` · ${stops.length} stop${stops.length > 1 ? "s" : ""}` : ""}`,
    customer: booking.clientName || "Airgo customer",
    pickup,
    stops,
    destination,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: booking.guests || 1,
    estimatedPrice: clientBid,
    offeredPrice: clientBid,
    counterPrice: counter,
    offerStatus: booking.offerStatus,
    status: booking.status,
    durationUnit: booking.durationUnit,
    durationValue: booking.durationValue,
  };
}

export async function getCarHireDashboard(
  token: string,
  user: { id: string; name: string; partnerType?: string },
): Promise<CarHireDashboard> {
  const [cars, bookings] = await Promise.all([
    apiRequest<BackendCar[]>("cars/mine", { token }),
    apiRequest<HireBooking[]>(`bookings/partner/${encodeURIComponent(user.id)}`, { token }),
  ]);
  return {
    partnerName: user.name,
    city: cars.find((car) => car.location)?.location || "",
    hireRequests: bookings.filter(isPendingRequest).map(toRequest),
    cars: cars.map((car) => toCar(car, bookings)),
    bookings,
  };
}

export function getCarHireStats(cars: HireCar[]) {
  return {
    onHire: cars.filter((car) => car.status === "on-hire").length,
    available: cars.filter((car) => car.status === "available").length,
    total: cars.length,
  };
}

export async function getHireCarDetails(token: string, userId: string, carId: string): Promise<HireCarDetails> {
  const [cars, bookings] = await Promise.all([
    apiRequest<BackendCar[]>("cars/mine", { token }),
    apiRequest<HireBooking[]>(`bookings/partner/${encodeURIComponent(userId)}`, { token }),
  ]);
  const source = cars.find((car) => car._id === carId);
  if (!source) throw new Error("This car could not be found in your inventory.");
  const carBookings = bookings.filter((booking) => booking.itemId === carId);
  const photos = [...new Set([source.image, ...(source.images || [])].filter(Boolean))]
    .map((photo) => mediaUrl(photo))
    .filter(Boolean) as string[];
  return {
    ...toCar(source, bookings),
    photos,
    features: source.features || "",
    plateNumber: source.vehicleNumber || "",
    location: source.location || "",
    retailPrice: numberValue(source.retailPrice || source.price),
    assignedDriver: source.driverName
      ? { name: source.driverName, phone: source.driverPhone || "", email: source.driverEmail }
      : null,
    recentHires: carBookings.slice(0, 5).map((booking) => ({
      id: booking._id,
      customer: booking.clientName || "Airgo customer",
      dates: `${formatDate(booking.checkIn)} – ${formatDate(booking.checkOut)}`,
      amount: money(numberValue(booking.netPayout || booking.totalPrice)),
      status: booking.status,
    })),
  };
}

export function uploadCarPhoto(token: string, dataUrl: string) {
  return apiRequest<{ url: string }>("cars/uploads", { method: "POST", token, body: { dataUrl }, timeoutMs: 30_000 });
}

export async function addCar(token: string, car: AddHireCarPayload) {
  const saved = await apiRequest<BackendCar>("cars", { method: "POST", token, body: car, timeoutMs: 30_000 });
  return toCar(saved, []);
}

export function updateCar(token: string, carId: string, changes: Partial<AddHireCarPayload>) {
  return apiRequest<{ message: string; car: BackendCar }>(`cars/${encodeURIComponent(carId)}`, { method: "PUT", token, body: changes });
}

export function respondToHireRequest(token: string, requestId: string, action: "accept" | "decline" | "counter", amount?: number) {
  const body = action === "decline"
    ? { offerStatus: "Rejected" }
    : action === "counter"
      ? { offerStatus: "Pending Client", counterPrice: String(amount || 0), totalPrice: String(amount || 0) }
      : { offerStatus: "Accepted", totalPrice: String(amount || 0) };
  return apiRequest<{ message: string; booking: HireBooking }>(`bookings/${encodeURIComponent(requestId)}`, { method: "PUT", token, body });
}

export function money(value: number) {
  return `₦${Math.round(value || 0).toLocaleString("en-NG")}`;
}

export function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
