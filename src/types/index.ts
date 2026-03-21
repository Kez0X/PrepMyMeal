// ============================================================
// Types partagés PrepMyMeal
// ============================================================

export interface Profile {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Couple {
  id: string;
  invite_code: string;
  created_at: string;
}

export interface CoupleWithMembers extends Couple {
  members: Profile[];
}

export interface Ingredient {
  id: string;
  meal_id: string;
  name: string;
  quantity: string | null;
  unit: string | null;
  order_index: number;
}

export interface IngredientInput {
  name: string;
  quantity: string;
  unit: string;
  order_index: number;
}

export type MealSource = "api" | "user";

export interface Meal {
  id: string;
  couple_id: string;
  created_by: string;
  is_api_proposal: boolean;
  api_meal_id: string | null;
  name: string;
  description: string | null;
  recipe: string | null;
  image_url: string | null;
  external_url: string | null;
  created_at: string;
  // Jointures
  ingredients?: Ingredient[];
  creator?: Profile;
}

export interface Activity {
  id: string;
  couple_id: string;
  created_by: string;
  name: string;
  description: string | null;
  image_url: string | null;
  external_url: string | null;
  budget_min: number | null;
  budget_max: number | null;
  created_at: string;
  // Jointures
  creator?: Profile;
}

export type MealTime = "lunch" | "dinner";

export interface CalendarEvent {
  id: string;
  couple_id: string;
  created_by: string;
  event_date: string; // ISO date "YYYY-MM-DD"
  meal_time: MealTime | null;
  meal_id: string | null;
  activity_id: string | null;
  notes: string | null;
  created_at: string;
  // Jointures
  meal?: Meal;
  activity?: Activity;
  creator?: Profile;
}

export interface DailyApiProposal {
  id: string;
  couple_id: string;
  meal_id: string;
  proposed_date: string;
  meal?: Meal;
}

export interface ShoppingListItem {
  id: string;
  couple_id: string;
  ingredient_name: string;
  quantity_text: string | null;
  is_checked: boolean;
  week_start: string;
  created_at: string;
}

// Couleur d'un événement calendrier
export type EventColor = "green" | "blue" | "pink";

// Filtre calendrier
export type CalendarFilter = "all" | "meals" | "activities";

// Vue calendrier
export type CalendarViewMode = "month" | "week" | "year";

// Import URL result
export interface ImportedRecipe {
  name: string;
  description: string;
  recipe: string;
  ingredients: IngredientInput[];
  image_url: string | null;
  source_url: string;
}

// TheMealDB types
export interface TheMealDBMeal {
  idMeal: string;
  strMeal: string;
  strCategory: string;
  strArea: string;
  strInstructions: string;
  strMealThumb: string;
  strTags: string | null;
  strYoutube: string | null;
  strSource: string | null;
  [key: string]: string | null; // strIngredient1..20, strMeasure1..20
}
