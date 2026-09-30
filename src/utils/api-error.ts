import axios from "axios";
import type { ApiErrorBody } from "../types/api.types";

export function getApiErrorMessage(error: unknown, fallback = "Something went wrong."): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    // Server responded with an error body
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    // Network / timeout errors (no response from server)
    if (!error.response) {
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        return "Server is taking longer to respond. It may be starting up, please try again in a few moments.";
      }
      if (
        error.code === "ERR_NETWORK" ||
        error.message?.includes("Network Error") ||
        error.message?.includes("ECONNREFUSED")
      ) {
        return "Unable to reach the server. Please check your internet connection and try again.";
      }
      return "Network error. Please check your connection and try again.";
    }
    return fallback;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export function getApiErrorCode(error: unknown): string | undefined {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data?.code;
  }

  return undefined;
}
