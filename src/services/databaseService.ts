import * as SQLite from "expo-sqlite";

// 🕵️‍♂️ GLOBAL BLACK-BOX LOGGING TRAP FOR EXPO-SQLITE
if (__DEV__ && process.env.NODE_ENV !== "test") {
  console.log(
    "⚠️ [Database Trap] Injecting global SQLite telemetry recorders...",
  );

  const originalPrepareAsync = (SQLite.SQLiteDatabase.prototype as any)
    .prepareAsync;
  const originalGetAllAsync = (SQLite.SQLiteDatabase.prototype as any)
    .getAllAsync;

  // Intercept every single raw prepare statement execution pass
  (SQLite.SQLiteDatabase.prototype as any).prepareAsync = function (
    sql: string,
    params: any[],
  ) {
    console.log(
      `📡 [SQLite Native Prepare] Query: "${sql}" | Params:`,
      JSON.stringify(params),
    );
    return originalPrepareAsync.apply(this, arguments);
  };

  // Intercept every single direct list fetch query call
  (SQLite.SQLiteDatabase.prototype as any).getAllAsync = function (
    sql: string,
    params: any[],
  ) {
    console.log(
      `📡 [SQLite Native GetAll] Query: "${sql}" | Params:`,
      JSON.stringify(params),
    );

    // Capture the runtime execution stack trace to print exactly who called it!
    const err = new Error();
    const trace = err.stack?.split("\n").slice(2, 5).join("\n");
    console.log(`📍 [Query Source Trace]:\n${trace}`);

    return originalGetAllAsync.apply(this, arguments);
  };
}

let globalDb: SQLite.SQLiteDatabase | null = null;
let writeMutexInProgress = false;

export class DatabaseService {
  /**
   * Safe centralized database provider that prevents parallel read/write collision locks on Android.
   */
  static async getDatabase(): Promise<SQLite.SQLiteDatabase> {
    if (!globalDb) {
      globalDb = await SQLite.openDatabaseAsync("team_stats.db");
    }
    return globalDb;
  }

  /**
   * Safe read wrapper that retries automatically if Android drops a NullPointerException lock.
   */
  static async safeQueryAll<T>(sql: string, params: any[] = []): Promise<T[]> {
    const db = await this.getDatabase();
    let retries = 3;

    while (retries > 0) {
      try {
        // If an operation is actively mutating rows, wait for it to clear out
        if (writeMutexInProgress) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        return await db.getAllAsync<T>(sql, params);
      } catch (error: any) {
        if (error.message?.includes("NullPointerException") && retries > 1) {
          console.warn(
            `[DatabaseService] Android read collision intercepted. Retrying... (${retries} left)`,
          );
          retries--;
          await new Promise((resolve) => setTimeout(resolve, 100)); // Allow background threads to clear
          continue;
        }
        throw error;
      }
    }
    return [];
  }

  /**
   * Lock management context wrapper that isolates write transactions sequentially.
   */
  static async executeWriteTransaction(
    operation: (db: SQLite.SQLiteDatabase) => Promise<void>,
  ): Promise<void> {
    const db = await this.getDatabase();

    // Simple mutex lock queue loop to block overlapping parallel thread calls
    while (writeMutexInProgress) {
      await new Promise((resolve) => setTimeout(resolve, 30));
    }

    try {
      writeMutexInProgress = true;
      await operation(db);
    } finally {
      writeMutexInProgress = false; // Always lift the execution lock
    }
  }
}
