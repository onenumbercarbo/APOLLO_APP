export type ThemeMode = 'dark' | 'light';

export type GeminiModelId =
  | 'gemini-helium'
  | 'gemini-4-neon'
  | 'gemini-3.5-flash-lite';

export type UserGoal = 'hipertrofia' | 'emagrecimento' | 'forca' | 'resistencia';

export type ExperienceLevel = 'iniciante' | 'intermediario' | 'avancado';

export type Sex = 'masculino' | 'feminino';

export type MovementPattern =
  | 'press'
  | 'incline_press'
  | 'fly'
  | 'dip'
  | 'pull'
  | 'row'
  | 'shrug'
  | 'squat'
  | 'hinge'
  | 'glute_thrust'
  | 'curl'
  | 'wrist'
  | 'extension'
  | 'overhead_extension'
  | 'raise'
  | 'core'
  | 'calf';

export type NavTab =
  | 'dashboard'
  | 'generator'
  | 'workouts'
  | 'player'
  | 'evolution'
  | 'admin';

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  equipment: string;
  defaultSets: number;
  defaultReps: string;
  restSeconds: number;
  movementPattern: MovementPattern;
  steps: string[];
  tip: string;
  youtubeQuery: string;
}

export interface WorkoutExercise {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  secondaryMuscles?: string[];
  targetSets: number;
  targetReps: string;
  restSeconds: number;
  suggestedWeight: number;
  notes?: string;
}

export interface WorkoutDay {
  id: string;
  code: string;
  title: string;
  focus: string;
  estimatedMinutes: number;
  exercises: WorkoutExercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  createdAt: string;
  rationale: string;
  splitType: string;
  modelUsed: string;
  days: WorkoutDay[];
}

export interface WorkoutSetLog {
  setNumber: number;
  previousWeight: number;
  weight: number;
  reps: number;
  completed: boolean;
}

export interface ExerciseSessionLog {
  exerciseId: string;
  name: string;
  maxWeight: number;
  totalVolume: number;
  sets: WorkoutSetLog[];
}

export interface WorkoutSessionLog {
  id: string;
  date: string;
  dayId: string;
  dayCode: string;
  dayTitle: string;
  durationMinutes: number;
  totalVolume: number;
  exercises: ExerciseSessionLog[];
}

export interface BodyCheckIn {
  id: string;
  date: string;
  weightKg: number;
  bmi?: number;
  bodyFatPct: number;
  fatWeightKg?: number;
  skeletalMusclePct?: number;
  skeletalMuscleWeightKg?: number;
  musclePct: number;
  muscleWeightKg?: number;
  waterPct?: number;
  waterWeightKg?: number;
  visceralFat?: number;
  note?: string;
}

export interface UserProfile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  bmi?: number;
  bodyFatPct: number;
  fatWeightKg?: number;
  skeletalMusclePct?: number;
  skeletalMuscleWeightKg?: number;
  musclePct: number;
  muscleWeightKg?: number;
  waterPct?: number;
  waterWeightKg?: number;
  visceralFat?: number;
  goal: UserGoal;
  goals?: UserGoal[];
  daysPerWeek: number;
  level: ExperienceLevel;
}

export interface AdminSettings {
  apiKey: string;
  selectedModel: GeminiModelId;
  checkInIntervalDays: number;
  theme: ThemeMode;
  appsScriptUrl: string;
  appsScriptToken: string;
}

export type UserRole = 'admin' | 'user';

export interface AppUserAccount {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  password?: string;
  hasPassword?: boolean;
  createdAt: string;
  active: boolean;
}

export interface UserDataSpace {
  profile: UserProfile;
  activePlan: WorkoutPlan;
  checkIns: BodyCheckIn[];
  sessions: WorkoutSessionLog[];
  lastCheckInPromptDismissedAt: string | null;
  nextDayIndex: number;
}

export interface ApolloState {
  profile: UserProfile;
  admin: AdminSettings;
  activePlan: WorkoutPlan;
  checkIns: BodyCheckIn[];
  sessions: WorkoutSessionLog[];
  lastCheckInPromptDismissedAt: string | null;
  nextDayIndex: number;
  users: AppUserAccount[];
  currentUserId: string | null;
  userDataById: Record<string, UserDataSpace>;
}
