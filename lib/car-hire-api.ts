export type HireRequest = { id: string; title: string; subtitle: string };
export type HireCar = {
  id: string;
  name: string;
  type: string;
  seats: number;
  status: "on-hire" | "available" | "photos-needed";
  photoCount?: number;
  coverPhoto?: string | null;
};
export type AssignedDriver = { name: string; phone: string };
export type RecentHire = {
  id: string;
  customer: string;
  dates: string;
  amount: string;
};
export type CarHireDashboard = {
  driverName: string;
  city: string;
  hireRequests: HireRequest[];
  cars: HireCar[];
};
export type HireCarDetails = HireCar & {
  features: string;
  plateNumber: string;
  location: string;
  assignedDriver: AssignedDriver;
  recentHires: RecentHire[];
};

export async function getCarHireDashboard(): Promise<CarHireDashboard> {
  return {
    driverName: "Victor",
    city: "Abuja",
    hireRequests: [
      {
        id: "hire-1",
        title: "1 new hire request",
        subtitle: "Mercedes-Benz G-Class · Wuse 2 to Kaduna",
      },
    ],
    cars: [
      {
        id: "car-1",
        name: "Mercedes-Benz G-Class",
        type: "SUV",
        seats: 4,
        status: "on-hire",
      },
      {
        id: "car-2",
        name: "Toyota Camry",
        type: "Sedan",
        seats: 4,
        status: "available",
      },
      {
        id: "car-3",
        name: "Kia Rio",
        type: "Sedan",
        seats: 4,
        status: "photos-needed",
        photoCount: 2,
      },
    ],
  };
}

export function getCarHireStats(cars: HireCar[]) {
  return {
    onHire: cars.filter((car) => car.status === "on-hire").length,
    available: cars.filter((car) => car.status === "available").length,
    total: cars.length,
  };
}
export async function getHireCarDetails(
  carId: string,
): Promise<HireCarDetails> {
  return {
    id: carId,
    name: "Mercedes-Benz G-Class",
    type: "SUV",
    seats: 4,
    status: "available",
    features: "AC, Bluetooth",
    plateNumber: "EU 466 JKA",
    location: "Wuse 2, Abuja",
    assignedDriver: { name: "David Okonkwo", phone: "0803 918 4471" },
    recentHires: [
      {
        id: "hire-1",
        customer: "Boluwatife A.",
        dates: "Sep 19 – 22",
        amount: "₦270,000",
      },
      {
        id: "hire-2",
        customer: "Grace E.",
        dates: "Aug 2 – 4",
        amount: "₦62,160",
      },
    ],
  };
}
export async function acceptHireRequest(_requestId: string) {
  return { ok: true };
}
export async function addCar(_car: Omit<HireCar, "id">) {
  return { ok: true };
}
export async function updateCar(_carId: string, _changes: Partial<HireCar>) {
  return { ok: true };
}
export async function saveCarDetails(
  _carId: string,
  _changes: Partial<HireCarDetails>,
) {
  return { ok: true };
}
