"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type AuthUser,
  type LoginRequest,
  type RegisterRequest,
  type RegisterResponse,
} from "@/services/authService";

// ==========================================
// Auth Context Types
// ==========================================

type AuthContextType = {
  user: AuthUser | null;

  isLoading: boolean;

  isAuthenticated: boolean;

  login: (
    request: LoginRequest
  ) => Promise<AuthUser>;

  register: (
    request: RegisterRequest
  ) => Promise<RegisterResponse>;

  logout: () => Promise<void>;

  refreshUser: () => Promise<AuthUser | null>;
};

// ==========================================
// Context
// ==========================================

const AuthContext =
  createContext<AuthContextType | undefined>(
    undefined
  );

// ==========================================
// Provider
// ==========================================

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {

  const [user, setUser] =
    useState<AuthUser | null>(null);

  const [isLoading, setIsLoading] =
    useState(true);

  // ========================================
  // Restore Existing Session
  // ========================================

  useEffect(() => {

    let cancelled = false;

    async function restoreSession() {

      try {

        const currentUser =
          await getCurrentUser();

        if (!cancelled) {
          setUser(currentUser);
        }

      } catch (error) {

        // ------------------------------------
        // 401 means there is no active login.
        // This is expected for a new visitor.
        // ------------------------------------

        if (
          error instanceof Error &&
          error.message === "NOT_AUTHENTICATED"
        ) {

          if (!cancelled) {
            setUser(null);
          }

        } else {

          console.error(
            "Failed to restore authentication session:",
            error
          );

          if (!cancelled) {
            setUser(null);
          }
        }

      } finally {

        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };

  }, []);

  // ========================================
  // Login
  // ========================================

  const login = async (
    request: LoginRequest
  ): Promise<AuthUser> => {

    const authenticatedUser =
      await loginRequest(request);

    setUser(
      authenticatedUser
    );

    return authenticatedUser;
  };

  // ========================================
  // Register
  // ========================================

  const register = async (
    request: RegisterRequest
  ): Promise<RegisterResponse> => {

    return registerRequest(
      request
    );
  };

  // ========================================
  // Logout
  // ========================================

  const logout = async (): Promise<void> => {

    await logoutRequest();

    setUser(null);
  };

  // ========================================
  // Refresh Current User
  // ========================================

  const refreshUser = async (): Promise<
    AuthUser | null
  > => {

    try {

      const currentUser =
        await getCurrentUser();

      setUser(
        currentUser
      );

      return currentUser;

    } catch (error) {

      if (
        error instanceof Error &&
        error.message === "NOT_AUTHENTICATED"
      ) {

        setUser(null);

        return null;
      }

      throw error;
    }
  };

  // ========================================
  // Derived Authentication State
  // ========================================

  const isAuthenticated =
    user !== null;

  // ========================================
  // Context Value
  // ========================================

  const value =
    useMemo<AuthContextType>(
      () => ({
        user,
        isLoading,
        isAuthenticated,
        login,
        register,
        logout,
        refreshUser,
      }),
      [
        user,
        isLoading,
        isAuthenticated,
      ]
    );

  return (
    <AuthContext.Provider
      value={value}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ==========================================
// useAuth Hook
// ==========================================

export function useAuth() {

  const context =
    useContext(
      AuthContext
    );

  if (!context) {

    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}