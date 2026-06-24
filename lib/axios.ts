"use server";

import axios, { AxiosHeaders } from "axios";
import { cookies } from "next/headers";

type JwtPayload = {
  exp?: number;
  [key: string]: unknown;
};

const decodeJwtPayload = (token: string): JwtPayload | null => {
  try {
    const parts = token.split(".");
    if (parts.length < 2 || !parts[1]) return null;
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "=",
    );
    const payloadString = Buffer.from(padded, "base64").toString("utf8");
    return JSON.parse(payloadString) as JwtPayload;
  } catch {
    return null;
  }
};

const isTokenExpired = (token: string) => {
  const payload = decodeJwtPayload(token);
  if (!payload?.exp) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  return payload.exp <= nowSec;
};

const isFormDataBody = (value: unknown): value is FormData =>
  typeof FormData !== "undefined" && value instanceof FormData;

const makeUnauthorizedError = (message: string) => {
  const error = new Error(message) as Error & {
    status?: number;
    isUnauthorized?: boolean;
  };
  error.status = 401;
  error.isUnauthorized = true;
  return error;
};

// Get API URL and ensure it ends with a slash
const getBaseURL = () => {
  const apiUrl = process.env.API_URL || "";
  if (!apiUrl) {
    console.warn(
      "API_URL is not set. Please set API_URL environment variable.",
    );
    return "";
  }
  // Ensure baseURL ends with a slash for proper URL joining
  return apiUrl.endsWith("/") ? apiUrl : `${apiUrl}/`;
};

// Create axios instance with base URL
const axiosInstance = axios.create({
  baseURL: getBaseURL(),
  headers: {
    Accept: "application/json",
  },
});

// Request interceptor to add authorization token
axiosInstance.interceptors.request.use(
  async (config) => {
    console.log(
      "[Axios Interceptor] Interceptor called for:",
      config.method?.toUpperCase(),
      config.url,
    );

    try {
      const cookieStore = await cookies();
      const session = cookieStore.get("session")?.value;
      const businessId = cookieStore.get("business_id")?.value;

      console.log("[Axios Interceptor] Session cookie exists:", !!session);

      const headers = AxiosHeaders.from(config.headers);
      config.headers = headers;

      if (businessId) {
        headers.set("X-Business-ID", businessId);
      }

      if (isFormDataBody(config.data)) {
        headers.delete("Content-Type");
      } else if (!headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }

      if (session) {
        if (isTokenExpired(session)) {
          throw makeUnauthorizedError("Session expired. Please login again.");
        }

        headers.set("Authorization", `Bearer ${session}`);

        console.log(
          "[Axios Interceptor] Authorization header set:",
          headers.has("Authorization") ? "Bearer ***" : "FAILED",
        );
      } else {
        console.warn(
          "[Axios Interceptor] No session cookie found - request will be unauthenticated",
        );
      }

      // Log request for debugging
      console.log("[Axios Interceptor] Final request config:", {
        method: config.method?.toUpperCase(),
        url: `${config.baseURL}${config.url}`,
        hasAuth: headers.has("Authorization"),
        headers: {
          Authorization: headers.has("Authorization") ? "Bearer ***" : "missing",
          "Content-Type": headers.get("Content-Type") || "auto",
        },
      });
    } catch (error) {
      // If cookies() fails, continue without auth header
      console.error("[Axios Interceptor] Failed to get cookies:", error);
    }
    return config;
  },
  (error) => {
    // Do something with request error
    console.error("[Axios Interceptor] Request interceptor error:", error);
    return Promise.reject(error);
  },
);

// Response interceptor for error handling
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Handle common errors
    if (error.response) {
      // Server responded with error status
      console.error("API Error:", error.response.status, error.response.data);

      if (error.response.status === 401) {
        return Promise.reject(
          makeUnauthorizedError("Unauthorized. Please login again."),
        );
      }
    } else if (error.request) {
      // Request was made but no response received
      console.error("Network Error:", error.request);
    } else {
      // Something else happened
      console.error("Error:", error.message);
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
