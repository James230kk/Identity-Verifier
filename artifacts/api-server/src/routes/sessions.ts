import { Router } from "express";
import { db } from "@workspace/db";
import { sessionsTable, scansTable, questionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateSessionBody,
  SubmitScanParams,
  SubmitScanBody,
  GetSessionParams,
} from "@workspace/api-zod";

const router = Router();

router.post("/sessions", async (req, res) => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }
  const { playerName, language } = parsed.data;

  const [session] = await db
    .insert(sessionsTable)
    .values({ playerName, language })
    .returning();

  res.status(201).json({
    id: session.id,
    playerName: session.playerName,
    language: session.language,
    scans: [],
    createdAt: session.createdAt.toISOString(),
  });
});

router.post("/sessions/:id/scan", async (req, res) => {
  const paramsParsed = SubmitScanParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }
  const bodyParsed = SubmitScanBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { id: sessionId } = paramsParsed.data;
  const { scanType, questionId } = bodyParsed.data;

  const question = await db.query.questionsTable.findFirst({
    where: eq(questionsTable.id, questionId),
  });

  if (!question) {
    res.status(404).json({ error: "Question not found" });
    return;
  }

  const verdict: "truth" | "lie" = Math.random() < 0.5 ? "truth" : "lie";
  const confidencePercent = Math.floor(Math.random() * 31) + 70;

  const [scan] = await db
    .insert(scansTable)
    .values({
      sessionId,
      scanType,
      verdict,
      confidencePercent,
      questionId,
    })
    .returning();

  const session = await db.query.sessionsTable.findFirst({
    where: eq(sessionsTable.id, sessionId),
  });

  const questionText = session?.language === "ar" ? question.textAr : question.textEn;

  res.json({
    id: scan.id,
    scanType: scan.scanType,
    verdict: scan.verdict,
    confidencePercent: scan.confidencePercent,
    questionId: scan.questionId,
    questionText,
    createdAt: scan.createdAt.toISOString(),
  });
});

router.get("/sessions/:id", async (req, res) => {
  const parsed = GetSessionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid session id" });
    return;
  }

  const { id } = parsed.data;

  const session = await db.query.sessionsTable.findFirst({
    where: eq(sessionsTable.id, id),
  });

  if (!session) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  const scans = await db.query.scansTable.findMany({
    where: eq(scansTable.sessionId, id),
  });

  const questions = await db.query.questionsTable.findMany();
  const questionMap = new Map(questions.map((q) => [q.id, q]));

  const scansWithText = scans.map((scan) => {
    const q = questionMap.get(scan.questionId);
    const questionText =
      session.language === "ar" ? (q?.textAr ?? "") : (q?.textEn ?? "");
    return {
      id: scan.id,
      scanType: scan.scanType,
      verdict: scan.verdict,
      confidencePercent: scan.confidencePercent,
      questionId: scan.questionId,
      questionText,
      createdAt: scan.createdAt.toISOString(),
    };
  });

  res.json({
    id: session.id,
    playerName: session.playerName,
    language: session.language,
    scans: scansWithText,
    createdAt: session.createdAt.toISOString(),
  });
});

export default router;
