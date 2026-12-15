import type { BudgetTierType, TripPreferencesInput } from "@/lib/validation/trip.schema";

export interface WeatherDayForecast {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationProbability: number | null;
  weatherCode: number;
  conditionLabel: string;
  isRainyRisk: boolean;
}

export interface WeatherForecastResult {
  available: boolean;
  source: "open-meteo" | "unavailable";
  message?: string;
  daily: WeatherDayForecast[];
}

export interface BudgetBreakdown {
  flights: number;
  accommodation: number;
  transportation: number;
  food: number;
  activities: number;
  shopping: number;
  miscellaneous: number;
}

export interface BudgetOverviewMeta {
  summary: string;
  highlights: string[];
  accommodationStyle: string;
  transportationStyle: string;
  diningStyle: string;
  activitiesStyle: string;
}

export interface SerializedTripBudget {
  id: string;
  tripId: string;
  budgetType: BudgetTierType;
  totalEstimatedCost: number;
  currency: string;
  breakdown: BudgetBreakdown;
  overview: BudgetOverviewMeta | null;
  isSelected: boolean;
}

export interface SerializedActivity {
  id: string;
  itineraryDayId: string;
  placeName: string;
  category: "ATTRACTION" | "RESTAURANT" | "HOTEL" | "TRANSIT" | "MARKET" | "ACTIVITY";
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  placeId: string | null;
  photoUrl: string | null;
  startTime: string;
  endTime: string;
  duration: number;
  distanceFromPrevKm: number;
  transportMode: string;
  travelDuration: number;
  estimatedCost: number;
  priceLevel: string | null;
  openingHours: string | null;
  hoursVerified: boolean;
  sourceStatus: "VERIFIED_PLACE" | "UNVERIFIED_ESTIMATE" | "USER_ADDED";
  googleMapsUrl: string | null;
  description: string;
  recommendationReason: string | null;
  notes: string | null;
  isCompleted: boolean;
  sequence: number;
}

export interface SerializedItineraryDay {
  id: string;
  tripId: string;
  budgetType: BudgetTierType;
  dayNumber: number;
  date: string;
  title: string;
  description: string | null;
  weatherNote: string | null;
  totalDistanceKm: number;
  totalTravelMinutes: number;
  estimatedDayCost: number;
  activities: SerializedActivity[];
}

export interface SerializedAccommodation {
  id: string;
  tripId: string;
  budgetType: BudgetTierType;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  placeId: string | null;
  priceEstimate: number;
  totalStayEstimate: number;
  category: "BUDGET" | "MID_RANGE" | "PREMIUM";
  distanceToCenterKm: number | null;
  rating: number | null;
  bookingUrl: string | null;
  description: string | null;
  isEstimatedPrice: boolean;
}

export interface SerializedExpense {
  id: string;
  tripId: string;
  category:
    | "FLIGHTS"
    | "TRAIN"
    | "BUS"
    | "ROAD_TRIP"
    | "ACCOMMODATION"
    | "TRANSPORTATION"
    | "FOOD"
    | "ACTIVITIES"
    | "SHOPPING"
    | "MISCELLANEOUS";
  description: string;
  estimatedAmount: number;
  actualAmount: number | null;
  paidBy?: string | null;
  splitBetween?: string[] | null;
  currency: string;
  dayNumber: number | null;
  date: string | null;
}

export interface SerializedPackingItem {
  id: string;
  tripId: string;
  itemName: string;
  category: string;
  quantity: number;
  reason: string | null;
  isPacked: boolean;
}

export interface SerializedTripChat {
  id: string;
  tripId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  message: string;
  metadata?: unknown;
  createdAt: string;
}

export interface SerializedTripShare {
  id: string;
  tripId: string;
  shareToken: string;
  permission: "VIEW" | "EDIT";
  isActive: boolean;
  expiresAt: string | null;
}

export type VoteOption = "MUST_DO" | "MAYBE" | "SKIP";

export interface TravelInfoBundle {
  summary?: string;
  bestLocalTips?: string[];
  rainyDayAlternatives?: string[];
  activityVotes?: Record<string, Record<string, VoteOption>>;
  upiIds?: Record<string, string>;
  emergencyInfo?: {
    police: string;
    ambulance: string;
    fire: string;
    generalNotes: string;
    hospitals?: Array<{ name: string; address: string; googleMapsUrl?: string }>;
    policeStations?: Array<{ name: string; address: string; googleMapsUrl?: string }>;
    pharmacies?: Array<{ name: string; address: string; googleMapsUrl?: string }>;
  };
  visaAdvisoryUrl?: string;
  visaNote?: string;
  generationSteps?: Array<{ step: string; status: "done" | "skipped" | "fallback"; detail?: string }>;
}

export interface DocumentAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  uploadedAt: string;
}

export interface DocumentChecklistItem {
  id: string;
  title: string;
  category: string;
  isChecked: boolean;
  officialUrl?: string;
  note?: string;
  attachments?: DocumentAttachment[];
}

export interface SeasonalAdvisory {
  id: string;
  severity: "warning" | "info";
  category: "MONSOON" | "WINTER_CLOSURE" | "PEAK_SEASON" | "PERMIT";
  title: string;
  description: string;
}

export interface SerializedTrip {
  id: string;
  userId: string;
  title: string;
  destination: string;
  destinations: Array<{
    name: string;
    country?: string;
    latitude?: number;
    longitude?: number;
    placeId?: string;
  }> | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  coverImage: string | null;
  startDate: string;
  endDate: string;
  totalDays: number;
  adults: number;
  children: number;
  infants: number;
  travelers: number;
  tripType: string;
  selectedBudgetTier: BudgetTierType;
  customBudget: number | null;
  currency: string;
  preferences: TripPreferencesInput;
  weatherSummary: WeatherForecastResult | null;
  travelInfo: TravelInfoBundle | null;
  documentChecklist: DocumentChecklistItem[] | null;
  participants?: string[] | null;
  status: "DRAFT" | "GENERATING" | "READY" | "FAILED" | "ARCHIVED";
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  budgets: SerializedTripBudget[];
  days: SerializedItineraryDay[];
  accommodations: SerializedAccommodation[];
  expenses: SerializedExpense[];
  packingItems: SerializedPackingItem[];
  chats: SerializedTripChat[];
  shares: SerializedTripShare[];
}
