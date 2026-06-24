"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "@/i18n/navigation";

type RequestAccessContextValue = {
  openModal: () => void;
};

const RequestAccessContext = createContext<RequestAccessContextValue | null>(
  null,
);

export function useRequestAccessModal() {
  const context = useContext(RequestAccessContext);
  if (!context) {
    throw new Error(
      "useRequestAccessModal must be used within RequestAccessModalProvider",
    );
  }
  return context;
}

interface RequestAccessModalProviderProps {
  children: ReactNode;
}

export default function RequestAccessModalProvider({
  children,
}: RequestAccessModalProviderProps) {
  const router = useRouter();

  const openModal = useCallback(() => {
    router.push("/register");
  }, [router]);

  const contextValue = useMemo(
    () => ({
      openModal,
    }),
    [openModal],
  );

  return (
    <RequestAccessContext.Provider value={contextValue}>
      {children}
    </RequestAccessContext.Provider>
  );
}
