import { collection, doc, getFirestore, writeBatch } from "firebase/firestore";
import { Player } from "../types/player";

/**
 * Persistently uploads the finalized match rosters, metrics, and game scores to Firestore.
 * Default parameter fallback values preserve 100% backward-compatibility.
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

  // 1️⃣ STEP ONE: Write match summary scorecard metadata directly into the parent match document node
  const matchDocRef = doc(db, "users", userId, "matches", matchId);
  batch.set(
    matchDocRef,
    {
      matchId,
      homeScore,
      awayScore,
      updatedAt: Date.now(),
    },
    { merge: true }, // Merge strategy preserves any pre-existing match settings attributes safely
  );

  // 2️⃣ STEP TWO: Commit each attending player snapshot record to the nested sub-collection
  playersList.forEach((player) => {
    const playerDocRef = doc(
      collection(db, "users", userId, "matches", matchId, "players"),
      player.id,
    );
    batch.set(playerDocRef, player);
  });

  // 3️⃣ STEP THREE: Atomic batch execution guarantees cloud synchronization consistency
  await batch.commit();
};
