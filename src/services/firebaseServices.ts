import { collection, doc, getFirestore, writeBatch } from "firebase/firestore";
import { Player } from "../types/player";

/**
 * Persistently uploads the finalized match rosters and metrics to Firestore.
 */
export const syncMatchToFirebase = async (
  userId: string,
  matchId: string,
  playersList: Player[],
): Promise<void> => {
  if (!userId || !matchId || playersList.length === 0) return;

  const db = getFirestore();
  const batch = writeBatch(db);

  playersList.forEach((player) => {
    const playerDocRef = doc(
      collection(db, "users", userId, "matches", matchId, "players"),
      player.id,
    );
    batch.set(playerDocRef, player);
  });

  await batch.commit();
};
