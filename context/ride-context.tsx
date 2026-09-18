import { createContext, useContext, useState, type ReactNode } from "react";

type RideContextValue = { fare: number; setFare: (fare: number) => void };
const RideContext = createContext<RideContextValue | null>(null);

export function RideProvider({ children }: { children: ReactNode }) {
  const [fare, setFare] = useState(3500);
  return (
    <RideContext.Provider value={{ fare, setFare }}>
      {children}
    </RideContext.Provider>
  );
}

export function useRide() {
  const value = useContext(RideContext);
  if (!value) throw new Error("useRide must be used inside RideProvider");
  return value;
}
