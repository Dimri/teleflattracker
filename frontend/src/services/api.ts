import { Listing } from "@/types";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const fetchListings = async (): Promise<Listing[]> => {
  try {
    const response = await axios.get(`${API_URL}/listings`);
    return response.data;
  } catch (error) {
    console.error("Error fetching listings:", error);
    return [];
  }
};
