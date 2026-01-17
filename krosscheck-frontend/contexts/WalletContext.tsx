// src/contexts/WalletContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { walletService } from '@/lib/services/wallet.service';
import { useAuth } from '@/contexts/AuthContext';

interface WalletContextType {
  balance: number | null;
  wallet: any | null;
  isLoading: boolean;
  refreshBalance: () => Promise<void>;
  isBalanceHidden: boolean;
  toggleBalanceVisibility: () => void;
  formatBalance: (amount: number, hide?: boolean) => string;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [wallet, setWallet] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBalanceHidden, setIsBalanceHidden] = useState(false);

  const fetchWallet = async () => {
    try {
      setIsLoading(true);
      const walletData = await walletService.getMyWallet();
      setWallet(walletData);
      setBalance(walletData.balance);
    } catch (error) {
      console.error('Failed to fetch wallet:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchWallet();
    }
  }, [user]);

  const refreshBalance = async () => {
    await fetchWallet();
  };

  const toggleBalanceVisibility = () => {
    setIsBalanceHidden(!isBalanceHidden);
  };

  const formatBalance = (amount: number, hide: boolean = isBalanceHidden) => {
    const formatted = new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount);

    if (hide) {
      const [currency, ...numbers] = formatted.split(/\s+/);
      const maskedNumbers = numbers.join('').replace(/[0-9]/g, '•');
      return `${currency} ${maskedNumbers}`;
    }

    return formatted;
  };

  return (
    <WalletContext.Provider
      value={{
        balance,
        wallet,
        isLoading,
        refreshBalance,
        isBalanceHidden,
        toggleBalanceVisibility,
        formatBalance,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}