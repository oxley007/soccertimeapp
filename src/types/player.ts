export type FootballPosition = "Goalie" | "Defender" | "Midfielder" | "Forward";
export type PlayerMatchStatus = "onField" | "sub";

// Coordinate matrix location markers
export interface PitchSlotCoordinate {
  row: FootballPosition;
  colIndex: number; // 0 to 6 representing the 7 columns per row
}

export interface Team {
  id: string;
  name: string;
  createdAt: number;
}

export interface PositionPlaytimeRecord {
  position: FootballPosition;
  minutesPlayed: number;
}

export interface HistoricalPlayerMatchStats {
  matchId: string;
  totalTimeOnField: number;
  totalTimeAsSub: number;
  positionBreakdown: PositionPlaytimeRecord[];
}

export interface Player {
  id: string;
  teamId: string;
  name: string;
  jerseyNumber: string;
  primaryPosition: FootballPosition | null;
  secondaryPositions: FootballPosition[];
  createdAt: number;
  isAttending: boolean;
  // --- New Live Match Properties (Equipped with clean structural defaults) ---
  currentStatus: PlayerMatchStatus;
  currentMatchOnFieldMinutes: number;
  currentMatchAsSubMinutes: number;
  currentMatchPositionRecords: PositionPlaytimeRecord[];
  historicalStats: HistoricalPlayerMatchStats[];
  pitchCoordinates: PitchSlotCoordinate | null;
}

export type CreatePlayerPayload = Omit<
  Player,
  | "id"
  | "createdAt"
  | "isAttending"
  | "currentStatus"
  | "currentMatchOnFieldMinutes"
  | "currentMatchAsSubMinutes"
  | "currentMatchPositionRecords"
  | "historicalStats"
>;
export type UpdatePlayerPayload = Partial<CreatePlayerPayload>;

export interface MatchConfig {
  matchDuration: number;
  totalFieldPositions: number;
  includeGoalie: boolean;
  subGroupSizeOverride: number | null;
  remindersEnabled: boolean;
  halftimeDuration: number;
}

export interface LiveMatchState {
  activeMatchId: string | null;
  isActive: boolean;
  elapsedSeconds: number;
  currentPeriod: number; // 1st half = 1, 2nd half = 2
  intermissionActive: boolean;
  intermissionElapsedSeconds: number;
  homeScore: number;
  awayScore: number;
  lastTimestamp: number | null;
  halftimeAlertTriggered?: boolean;
}

export interface SubstitutionRecommendation {
  playerOffId: string;
  playerOffMinutes: number;
  playerOnId: string;
  playerOnMinutes: number;
  targetZone: FootballPosition;
  message?: string;
}

// src/types/player.ts

// ... [Keep all existing types like FootballPosition, Team, Player, MatchConfig untouched] ...

export interface PlayerStoreState {
  // --- Team Management State & Actions ---
  teams: Team[];
  currentTeamId: string | null;
  addTeam: (name: string) => void;
  updateTeam: (teamId: string, name: string) => void;
  deleteTeam: (teamId: string) => void;
  setCurrentTeam: (teamId: string) => void;

  // --- Roster State & Actions ---
  players: Player[];
  addPlayer: (payload: CreatePlayerPayload) => void;
  updatePlayer: (id: string, payload: UpdatePlayerPayload) => void;
  deletePlayer: (id: string) => void;
  resetStore: () => void;
  togglePlayerAttendance: (playerId: string) => void;

  // --- Match Configurations ---
  matchConfig: MatchConfig;
  updateMatchConfig: (config: Partial<MatchConfig>) => void;
  assignPlayerToCoordinate: (
    playerId: string,
    coords: PitchSlotCoordinate | null,
  ) => void;

  // --- Math Calculations Selector Engines ---
  calculateTargetPlaytime: () => number;
  suggestedSubGroupSize: () => number;
  calculateRotationInterval: () => number;
  calculateRotationIntervalForPreview: (forcedSize: number | null) => number;

  // --- Live Match Clock States & Tactical Actuators ---
  liveMatch: LiveMatchState;
  startLiveMatchClock: () => void;
  pauseLiveMatchClock: () => void;
  tickLiveMatchClock: (secondsDelta: number) => { requestVibration: boolean };
  assignManualStatus: (
    playerId: string,
    status: PlayerMatchStatus,
    position?: FootballPosition,
  ) => void;
  executeAutoLineup: () => { success: boolean; tokenDeducted: boolean };
  calculateSubstitutionRecommendations: () => SubstitutionRecommendation[];
  requestPaidSubstitutionRecommendation: () => {
    success: boolean;
    data: SubstitutionRecommendation[] | null;
  };
  executeSingleSubstitution: (
    playerOffId: string,
    playerOnId: string,
  ) => boolean;

  editLiveMatchTime: (targetSeconds: number) => {
    success: boolean;
    errorReason?: "OVER_HALF_TIME" | "OVER_FULL_TIME";
    maxAllowedSeconds?: number;
  };

  // --- MONETISATION AND TOKEN WALLET STATES & ACTIONS (UPDATED) ---
  tokens: number;
  isSubscribed: boolean;
  expirationTimestamp: number | null; // 🌟 Added: Track expiration absolute boundaries
  isCheckingSubscription: boolean; // 🌟 Added: Guard flag blocking re-entrant loops
  deductToken: () => boolean;
  purchaseTokens: (amount: number) => void;
  toggleSubscription: (active: boolean) => void;
  verifySubscriptionGracePeriod: () => Promise<boolean>; // 🌟 Added: Async worker action

  // --- Match Lifecycle & Overrides ---
  completeMatchAndHandover: (userId: string, matchId: string) => Promise<void>;
  resetPlaygroundWithoutSaving: () => void;
  updateMatchScore: (homeDelta: number, awayDelta: number) => void;
  scheduledTriggers: string[];
  permissionPrePromptDismissed: boolean;
  setRemindersEnabled: (enabled: boolean) => void;
  setPermissionPrePromptDismissed: (dismissed: boolean) => void;
  syncNotificationPipeline: () => Promise<void>;
  hasDeclinedPermissionsOnce: boolean;
  setHasDeclinedPermissionsOnce: (declined: boolean) => void;
  restoreUserCloudSession: (payload: {
    storeState: Partial<PlayerStoreState>;
    sqliteRows: any[];
  }) => Promise<void>;
  triggerSecureLogout: (onNavigationRedirect: () => void) => Promise<void>;
}
