import { Router } from "express";
import { db } from "@workspace/db";
import { questionsTable } from "@workspace/db";

const router = Router();

router.get("/questions", async (_req, res) => {
  const questions = await db.query.questionsTable.findMany();
  res.json(
    questions.map((q) => ({
      id: q.id,
      textAr: q.textAr,
      textEn: q.textEn,
    }))
  );
});

export default router;
