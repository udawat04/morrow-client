import { apiClient } from "./client";
import { API } from "../constants/api";

export async function checkBackendHealth() {
  const response = await apiClient.get(API.HEALTH);

  return response.data;
}
