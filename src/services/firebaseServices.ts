// src/services/firebaseServices.ts
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  writeBatch,
} from "firebase/firestore";
import { Player } from "../types/player";

export interface UserCloudBackupPayload {
  isNewUser: boolean;
  storeState: {
    teams: any[];
    currentTeamId: string | null;
    players: Player[];
    tokens: number;
    isSubscribed: boolean;
  };
  sqliteRows: Array<{
    player_id: string;
    minutes_played: number;
  }>;
}

/**
 * 1️⃣ EXISTING FUNCTION: Persistently uploads finalized match rosters and scores to Firestore.
 */
export const syncMatchToFirebase = async (
  userId: string,
  matchId: string,
  playersList: Player[],
  homeScore: number = 0,
  awayScore: number = 0,
): Promise<void> => {
  if (!userId || !matchId || playersList.length === 0) return;
  const db = getFirestore();
  const batch = writeBatch(db);

  // Step A: Write match summary scorecard metadata directly into the parent match document node
  const matchDocRef = doc(db, "users", userId, "matches", matchId);
  batch.set(
    matchDocRef,
    { matchId, homeScore, awayScore, updatedAt: Date.now() },
    { merge: true }, // Merge strategy preserves pre-existing match attributes safely
  );

  // Step B: Commit each attending player snapshot record to the nested sub-collection
  playersList.forEach((player) => {
    const playerDocRef = doc(
      collection(db, "users", userId, "matches", matchId, "players"),
      player.id,
    );
    batch.set(playerDocRef, player);
  });

  // Step C: Atomic batch execution guarantees cloud synchronization consistency
  await batch.commit();
};

/**
 * 2️⃣ SPRINT ADDITION: Traverses sub-collection trees sequentially to reconstruct data for rehydration.
 * Implements strict string fallbacks to shield Hermes parsing engines from missing params.
 */

export const fetchUserCloudSnapshotData = async (
  userId: string,
  localStateBeforeLogin?: {
    teams: any[];
    players: Player[];
    currentTeamId: string | null;
  }, // 🚀 Added to preserve local work
): Promise<UserCloudBackupPayload> => {
  if (!userId) {
    throw new Error(
      "Invalid User Identification string supplied to sync engine.",
    );
  }

  const db = getFirestore();
  const sqliteAccumulator: Array<{
    player_id: string;
    minutes_played: number;
  }> = [];
  const playerAccumulator: Player[] = [];
  const teamAccumulator: any[] = [];
  let currentTeamIdFallback: string | null = null;

  try {
    const matchesCollectionRef = collection(db, "users", userId, "matches");
    const matchesSnapshot = await getDocs(matchesCollectionRef);

    // 🚀 THE MERGE FIX: If the cloud is empty, check if we need to back up existing local data
    if (matchesSnapshot.empty) {
      const hasLocalData =
        localStateBeforeLogin &&
        (localStateBeforeLogin.players.length > 0 ||
          localStateBeforeLogin.teams.length > 0);

      if (hasLocalData) {
        console.log(
          "Empty cloud profile detected with active offline data. Initiating upscale migration sync...",
        );
        const batch = writeBatch(db);
        const stableMatchId = `migration-match-${Date.now()}`;

        // 1️⃣ Seed a migration summary document node
        const matchDocRef = doc(db, "users", userId, "matches", stableMatchId);
        batch.set(matchDocRef, {
          matchId: stableMatchId,
          homeScore: 0,
          awayScore: 0,
          updatedAt: Date.now(),
          isMigrationBackup: true,
        });

        // 2️⃣ Push every existing offline player record up to the nested cloud sub-collection
        localStateBeforeLogin.players.forEach((player) => {
          const playerDocRef = doc(
            collection(
              db,
              "users",
              userId,
              "matches",
              stableMatchId,
              "players",
            ),
            player.id,
          );
          batch.set(playerDocRef, player);

          sqliteAccumulator.push({
            player_id: player.id,
            minutes_played: player.currentMatchOnFieldMinutes || 0,
          });
        });

        // Commit migration batch to Firestore atomically
        await batch.commit();

        return {
          isNewUser: true,
          storeState: {
            teams: localStateBeforeLogin.teams,
            currentTeamId: localStateBeforeLogin.currentTeamId,
            players: localStateBeforeLogin.players,
            tokens: 10, // Maintain baseline credits
            isSubscribed: false,
          },
          sqliteRows: sqliteAccumulator,
        };
      }

      // If the cloud is empty AND they have no local data, continue providing a clean template
      return {
        isNewUser: true,
        storeState: {
          teams: [],
          currentTeamId: null,
          players: [],
          tokens: 10,
          isSubscribed: false,
        },
        sqliteRows: [],
      };
    }

    // Otherwise, handle returning users by traversing existing cloud history logs exactly as before...
    for (const matchDoc of matchesSnapshot.docs) {
      const matchId = matchDoc.id;
      const playersSubCollectionRef = collection(
        db,
        "users",
        userId,
        "matches",
        matchId,
        "players",
      );
      const playersSnapshot = await getDocs(playersSubCollectionRef);

      playersSnapshot.forEach((playerDoc) => {
        const rawPlayerData = playerDoc.data() as Player;
        if (rawPlayerData) {
          playerAccumulator.push(rawPlayerData);

          if (
            rawPlayerData.teamId &&
            !teamAccumulator.some((t) => t.id === rawPlayerData.teamId)
          ) {
            teamAccumulator.push({
              id: rawPlayerData.teamId,
              name: "Restored Squad Profile",
              createdAt: rawPlayerData.createdAt || Date.now(),
            });
            currentTeamIdFallback = rawPlayerData.teamId;
          }

          sqliteAccumulator.push({
            player_id: rawPlayerData.id || playerDoc.id,
            minutes_played: rawPlayerData.currentMatchOnFieldMinutes || 0,
          });
        }
      });
    }

    return {
      isNewUser: false,
      storeState: {
        teams: teamAccumulator,
        currentTeamId: currentTeamIdFallback,
        players: playerAccumulator,
        tokens: 10,
        isSubscribed: false,
      },
      sqliteRows: sqliteAccumulator,
    };
  } catch (error) {
    console.error(
      "Firestore cloud sync data reconstruction pipeline aborted:",
      error,
    );
    throw error;
  }
};
