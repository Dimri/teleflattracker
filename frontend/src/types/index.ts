export interface Listing {
  id: number;
  raw_message: string;
  author: string | null;
  message_id: number;
  bhk: string | null;
  bedroom: string | null;
  sharing: boolean;
  gender: string | null;
  address: string | null;
  rent: number | null;
  total_rent: number | null;
  deposit: number | null;
  brokerage: number | null;
  furnished: string | null;
  restrictions: string[];
  available_date: string | null;
  contact_detail: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface FilterState {
  BHK: string | null;
  Bedroom: string;
  Sharing: string;
  Gender: string;
  Address: string;
  Rent: { min: number | null; max: number | null };
  Deposit: { min: number | null; max: number | null };
  Restrictions: string;
  Furnished: string;
  Brokerage: { min: number | null; max: number | null };
  AvailableDate: string;
  created_at: string;
  author: string;
  Contact: string;
}
