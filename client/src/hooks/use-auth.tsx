import { createContext, ReactNode, useContext, useState } from "react";
import { useQuery, useMutation, UseMutationResult } from "@tanstack/react-query";
import { Admin, loginResponseSchema } from "@shared/schema";
import { getQueryFn, apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type AuthContextType = {
  user: Admin | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: UseMutationResult<Admin, Error, LoginData>;
  logoutMutation: UseMutationResult<void, Error, void>;
  recoveryPassword: string | null;
  showRecoveryPopup: boolean;
  setShowRecoveryPopup: (show: boolean) => void;
};

type LoginData = {
  username: string;
  password: string;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();
  const [recoveryPassword, setRecoveryPassword] = useState<string | null>(null);
  const [showRecoveryPopup, setShowRecoveryPopup] = useState(false);
  
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<Admin | undefined, Error>({
    queryKey: ["/api/user"],
    queryFn: getQueryFn({ on401: "returnNull" }),
  });

  const loginMutation = useMutation({
    mutationFn: async (credentials: LoginData) => {
      const res = await apiRequest("POST", "/api/login", credentials);
      const data = await res.json();
      const validatedData = loginResponseSchema.parse(data);
      // Check if we have a recovery password in the response
      if ("recoveryPassword" in data) {
        setRecoveryPassword(data.recoveryPassword);
        setShowRecoveryPopup(true);
      }
      return validatedData.user;
    },
    onSuccess: (user: Admin) => {
      queryClient.setQueryData(["/api/user"], user);
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      setRecoveryPassword(null);
      setShowRecoveryPopup(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
        loginMutation,
        logoutMutation,
        recoveryPassword,
        showRecoveryPopup,
        setShowRecoveryPopup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}