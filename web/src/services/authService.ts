// ==========================================
// Authentication Types
// ==========================================

export type UserRole = "CUSTOMER" | "ADMIN";

export type AuthUser = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
};

export type RegisterRequest = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
};

export type RegisterResponse = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

// ==========================================
// API Base URL
// ==========================================

const API_BASE_URL =
  `${process.env.NEXT_PUBLIC_API_URL}/api`;

// ==========================================
// Generic API Error
// ==========================================

async function getErrorMessage(
  response: Response,
  fallbackMessage: string
): Promise<string> {

  try {

    const error =
      await response.json();

    if (
      error &&
      typeof error.message === "string"
    ) {
      return error.message;
    }

  } catch {
    // Keep fallback message.
  }

  return fallbackMessage;
}

// ==========================================
// Get CSRF Token
// ==========================================
//
// This endpoint causes Spring Security to
// create the XSRF-TOKEN cookie.
//
// The cookie is intentionally readable by
// JavaScript because the frontend must send
// it back in the X-XSRF-TOKEN header.
//

export async function getCsrfToken(): Promise<void> {

  const response =
    await fetch(
      `${API_BASE_URL}/auth/csrf`,
      {
        method: "GET",

        credentials: "include",

        cache: "no-store",
      }
    );

  if (!response.ok) {

    const message =
      await getErrorMessage(
        response,
        "Unable to initialize security."
      );

    throw new Error(message);
  }
}

// ==========================================
// Read XSRF-TOKEN Cookie
// ==========================================

export function getXsrfToken(): string {

  if (
    typeof document === "undefined"
  ) {
    throw new Error(
      "CSRF token is only available in the browser."
    );
  }

  const cookies =
    document.cookie.split(";");

  const xsrfCookie =
    cookies.find(
      (cookie) =>
        cookie.trim().startsWith(
          "XSRF-TOKEN="
        )
    );

  if (!xsrfCookie) {

    throw new Error(
      "Security token is missing. Please refresh and try again."
    );
  }

  const token =
    xsrfCookie
      .split("=")
      .slice(1)
      .join("=")
      .trim();

  if (!token) {

    throw new Error(
      "Security token is invalid."
    );
  }

  return decodeURIComponent(token);
}

// ==========================================
// Register
// ==========================================

export async function register(
  request: RegisterRequest
): Promise<RegisterResponse> {

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const response =
    await fetch(
      `${API_BASE_URL}/auth/register`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          "X-XSRF-TOKEN":
            csrfToken,
        },

        credentials: "include",

        body: JSON.stringify(
          request
        ),

        cache: "no-store",
      }
    );

  if (!response.ok) {

    const message =
      await getErrorMessage(
        response,
        "Unable to create your account."
      );

    throw new Error(message);
  }

  return response.json();
}

// ==========================================
// Login
// ==========================================

export async function login(
  request: LoginRequest
): Promise<AuthUser> {

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const response =
    await fetch(
      `${API_BASE_URL}/auth/login`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          "X-XSRF-TOKEN":
            csrfToken,
        },

        credentials: "include",

        body: JSON.stringify(
          request
        ),

        cache: "no-store",
      }
    );

  if (!response.ok) {

    const message =
      await getErrorMessage(
        response,
        "Unable to sign in."
      );

    throw new Error(message);
  }

  return response.json();
}

// ==========================================
// Get Current User
// ==========================================

export async function getCurrentUser(): Promise<AuthUser> {

  const response =
    await fetch(
      `${API_BASE_URL}/auth/me`,
      {
        method: "GET",

        credentials: "include",

        cache: "no-store",
      }
    );

  if (response.status === 401) {
    throw new Error(
      "NOT_AUTHENTICATED"
    );
  }

  if (!response.ok) {

    const message =
      await getErrorMessage(
        response,
        "Unable to load your account."
      );

    throw new Error(message);
  }

  return response.json();
}

// ==========================================
// Logout
// ==========================================

export async function logout(): Promise<void> {

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const response =
    await fetch(
      `${API_BASE_URL}/auth/logout`,
      {
        method: "POST",

        headers: {
          "X-XSRF-TOKEN":
            csrfToken,
        },

        credentials: "include",

        cache: "no-store",
      }
    );

  if (!response.ok) {

    const message =
      await getErrorMessage(
        response,
        "Unable to sign out."
      );

    throw new Error(message);
  }
}

// ==========================================
// Forgot Password (Email OTP)
// ==========================================

export async function sendPasswordResetOtp(
  email: string
): Promise<{ message: string }> {
  await getCsrfToken();
  const csrfToken = getXsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/forgot-password/send-otp`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": csrfToken,
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "Unable to send OTP right now.")
    );
  }

  return response.json();
}

export async function verifyPasswordResetOtp(
  email: string,
  otp: string
): Promise<{ resetToken: string; message: string }> {
  await getCsrfToken();
  const csrfToken = getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/auth/forgot-password/verify-otp`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": csrfToken,
      },
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify({ email, otp }),
    }
  );

  if (!response.ok) {
    throw new Error(await getErrorMessage(response, "Invalid OTP."));
  }

  return response.json();
}

export async function resetPasswordWithToken(
  email: string,
  resetToken: string,
  newPassword: string
): Promise<{ message: string }> {
  await getCsrfToken();
  const csrfToken = getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/auth/forgot-password/reset-password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": csrfToken,
      },
      credentials: "include",
      cache: "no-store",
      body: JSON.stringify({ email, resetToken, newPassword }),
    }
  );

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "Unable to reset password.")
    );
  }

  return response.json();
}

// ==========================================
// Account Profile & Password Update
// ==========================================

export type UpdateProfileRequest = {
  firstName: string;
  lastName: string;
  phone: string;
};

export type ChangePasswordRequest = {
  currentPassword: string;
  newPassword: string;
};

export async function updateProfile(
  request: UpdateProfileRequest
): Promise<AuthUser> {
  await getCsrfToken();
  const csrfToken = getXsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/profile`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": csrfToken,
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "Unable to update your profile.")
    );
  }

  return response.json();
}

export async function changePassword(
  request: ChangePasswordRequest
): Promise<{ message: string }> {
  await getCsrfToken();
  const csrfToken = getXsrfToken();

  const response = await fetch(`${API_BASE_URL}/auth/change-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": csrfToken,
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(
      await getErrorMessage(response, "Unable to update your password.")
    );
  }

  return response.json();
}