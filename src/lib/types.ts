export interface VinityUser {
  id: string;
  email: string;
  value: string;
  isAdmin?: boolean;
}

export interface VinityItem {
  id: string;
  title: string;
  description: string | null;
  category: string;
  location_text: string;
  latitude?: number | null;
  longitude?: number | null;
  date_occurred: string;
  type: "lost" | "found";
  status?: string;
  contact_email: string;
  contact_phone: string;
  user_id: string | null;
  image_urls?: string[] | null;
  created_at: string;
  updated_at?: string | null;
}
