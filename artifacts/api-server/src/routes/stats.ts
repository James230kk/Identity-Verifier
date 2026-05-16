import { Router } from "express";
import { db } from "@workspace/db";
import { scansTable, sessionsTable } from "@workspace/db";
import { sql, eq } from "drizzle-orm";

const router = Router();

router.get("/stats", async (_req, res) => {
  const [sessionCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(sessionsTable);

  const [scanCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(scansTable);

  const [truthRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(scansTable)
    .where(eq(scansTable.verdict, "truth"));

  const [lieRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(scansTable)
    .where(eq(scansTable.verdict, "lie"));

  const topScanRows = await db
    .select({
      scanType: scansTable.scanType,
      count: sql<number>`count(*)::int`,
    })
    .from(scansTable)
    .groupBy(scansTable.scanType)
    .orderBy(sql`count(*) desc`)
    .limit(1);

  const topScanType = topScanRows[0]?.scanType ?? "fingerprint";

  res.json({
    totalSessions: sessionCountRow?.count ?? 0,
    totalScans: scanCountRow?.count ?? 0,
    truthCount: truthRow?.count ?? 0,
    lieCount: lieRow?.count ?? 0,
    topScanType,
  });
});

export default router;
