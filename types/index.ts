export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string;
  location: string;
  bike_make: string;
  bike_model: string;
  bike_year: number;
  riding_level: 'beginner' | 'intermediate' | 'advanced' | 'pro';
  is_premium: boolean;
  stripe_customer_id: string;
}

export interface Track {
  id: string;
  name: string;
  location_city: string;
  location_state: string;
  type: 'supercross' | 'motocross' | 'practice';
  difficulty: number;
  start_lat: number;
  start_lng: number;
  finish_lat: number;
  finish_lng: number;
}

export interface Lap {
  id: string;
  user_id: string;
  track_id: string;
  time_ms: number;
  date: string;
  conditions: string;
  bike_class: string;
  video_url: string;
  is_personal_best: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  track_id: string;
  deegan_time_ms: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
}

export interface GpsPoint {
  lat: number;
  lng: number;
  speed: number;
  altitude: number;
  timestamp: number;
}

export interface Session {
  id: string;
  user_id: string;
  track_id: string;
  gps_data: GpsPoint[];
  top_speed_mph: number;
  total_distance_miles: number;
  recorded_at: string;
}

export interface ChallengeEntry {
  id: string;
  challenge_id: string;
  user_id: string;
  lap_id: string;
  time_ms: number;
  submitted_at: string;
}
