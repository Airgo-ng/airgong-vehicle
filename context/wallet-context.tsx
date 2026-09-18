import { createContext, useContext, useState, type ReactNode } from 'react'

const WalletContext = createContext<{ balance: number; addFunds: (amount: number) => void } | null>(null)

export function WalletProvider({ children }: { children: ReactNode }) {
  const [balance, setBalance] = useState(320)
  return <WalletContext.Provider value={{ balance, addFunds: (amount) => setBalance((current) => current + amount) }}>{children}</WalletContext.Provider>
}

export function useWallet() {
  const wallet = useContext(WalletContext)
  if (!wallet) throw new Error('useWallet must be used inside WalletProvider')
  return wallet
}
