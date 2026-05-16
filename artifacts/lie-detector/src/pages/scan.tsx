import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { useGetSession, useSubmitScan, getGetSessionQueryKey } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, AlertTriangle, Camera, Mic, Fingerprint, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type ScanType = "fingerprint" | "eye" | "mouth";
type Step = "ask" | "choose" | "scanning" | "verdict";

const SCAN_DURATION = 4000;

export default function Scan() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const sessionId = parseInt(id || "0", 10);

  const { data: session, isLoading } = useGetSession(sessionId, {
    query: { enabled: !!sessionId, queryKey: getGetSessionQueryKey(sessionId) },
  });
  const submitScan = useSubmitScan();

  const [step, setStep] = useState<Step>("ask");
  const [friendQuestion, setFriendQuestion] = useState("");
  const [chosenScan, setChosenScan] = useState<ScanType | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [questionCount, setQuestionCount] = useState(0);
  const [verdict, setVerdict] = useState<{ isLie: boolean; confidence: number } | null>(null);

  const isAr = session?.language === "ar";

  const handleQuestionReady = () => {
    if (!friendQuestion.trim()) return;
    setStep("choose");
  };

  const handleChooseScan = (type: ScanType) => {
    setChosenScan(type);
    setStep("scanning");
  };

  const handleScanComplete = useCallback(() => {
    const questionIds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const qId = questionIds[questionCount % questionIds.length];
    submitScan.mutate(
      { id: sessionId, data: { scanType: chosenScan!, questionId: qId } },
      {
        onSuccess: (res) => {
          setVerdict({ isLie: res.verdict === "lie", confidence: res.confidencePercent });
          setStep("verdict");
        },
        onError: () => {
          setVerdict({ isLie: Math.random() < 0.5, confidence: 70 + Math.floor(Math.random() * 25) });
          setStep("verdict");
        },
      }
    );
  }, [sessionId, chosenScan, questionCount, submitScan]);

  const handleNextQuestion = () => {
    setFriendQuestion("");
    setChosenScan(null);
    setScanProgress(0);
    setVerdict(null);
    setQuestionCount((c) => c + 1);
    setStep("ask");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Activity className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <div className="text-destructive text-center p-8 font-mono">SESSION NOT FOUND</div>;
  }

  return (
    <div className="min-h-[100dvh] flex flex-col p-6 max-w-3xl mx-auto" dir={isAr ? "rtl" : "ltr"}>
      <header className="flex justify-between items-center border-b border-primary/20 pb-4 mb-8">
        <div>
          <div className="text-primary/60 text-xs font-mono tracking-widest">
            {isAr ? "الموضوع:" : "SUBJECT:"} {session.playerName}
          </div>
          <div className="text-primary font-bold text-xl font-mono">
            {isAr ? "جلسة نشطة" : "ACTIVE SESSION"}
          </div>
        </div>
        <div className={isAr ? "text-left" : "text-right"}>
          <div className="text-primary/60 text-xs font-mono tracking-widest">
            {isAr ? "سؤال" : "QUESTION"} #{questionCount + 1}
          </div>
          <div className="text-primary font-mono">{session.id.toString().padStart(6, "0")}</div>
        </div>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center">
        <AnimatePresence mode="wait">

          {step === "ask" && (
            <motion.div
              key="ask"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="w-full space-y-8 text-center"
            >
              <div className="space-y-2">
                <div className="text-primary/50 text-xs tracking-widest font-mono uppercase">
                  {isAr ? "— صديقك يكتب السؤال —" : "— FRIEND TYPES THE QUESTION —"}
                </div>
                <h2 className="text-2xl font-bold text-primary font-mono tracking-wide">
                  {isAr ? "اكتب سؤالك للمتهم" : "ENTER QUESTION FOR SUBJECT"}
                </h2>
              </div>

              <textarea
                autoFocus
                value={friendQuestion}
                onChange={(e) => setFriendQuestion(e.target.value)}
                placeholder={isAr ? "اكتب السؤال هنا..." : "Type the question here..."}
                rows={4}
                className="w-full bg-black/60 border-2 border-primary/40 focus:border-primary p-5 text-primary text-xl font-mono placeholder:text-primary/20 focus:outline-none focus:shadow-[0_0_20px_rgba(0,255,0,0.2)] resize-none transition-all rounded-none"
                dir={isAr ? "rtl" : "ltr"}
              />

              <Button
                onClick={handleQuestionReady}
                disabled={!friendQuestion.trim()}
                className="w-full h-14 text-lg tracking-widest bg-primary hover:bg-primary/80 text-background font-mono"
              >
                {isAr ? "جاهز — ابدأ الفحص" : "READY — BEGIN SCAN"}
                <ChevronRight className="ml-2 w-5 h-5" />
              </Button>
            </motion.div>
          )}

          {step === "choose" && (
            <motion.div
              key="choose"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full space-y-10 text-center"
            >
              <div className="border border-primary/20 bg-black/40 p-6 text-primary text-2xl md:text-3xl font-bold leading-snug">
                "{friendQuestion}"
              </div>
              <p className="text-primary/50 text-xs font-mono tracking-widest uppercase">
                {isAr ? "اختر طريقة الفحص" : "CHOOSE BIOMETRIC SCANNER"}
              </p>
              <div className="grid grid-cols-3 gap-4">
                <ChooseButton
                  icon={Fingerprint}
                  label={isAr ? "بصمة الإصبع" : "FINGERPRINT"}
                  sub={isAr ? "اضغط مطولاً" : "Press & Hold"}
                  onClick={() => handleChooseScan("fingerprint")}
                />
                <ChooseButton
                  icon={Camera}
                  label={isAr ? "مسح العين" : "EYE SCAN"}
                  sub={isAr ? "الكاميرا" : "Camera"}
                  onClick={() => handleChooseScan("eye")}
                />
                <ChooseButton
                  icon={Mic}
                  label={isAr ? "تحليل النفس" : "BREATH"}
                  sub={isAr ? "الميكروفون" : "Microphone"}
                  onClick={() => handleChooseScan("mouth")}
                />
              </div>
            </motion.div>
          )}

          {step === "scanning" && chosenScan === "fingerprint" && (
            <FingerprintScanner
              key="fp-scan"
              isAr={isAr}
              question={friendQuestion}
              onComplete={handleScanComplete}
              progress={scanProgress}
              setProgress={setScanProgress}
            />
          )}

          {step === "scanning" && chosenScan === "eye" && (
            <EyeScanner
              key="eye-scan"
              isAr={isAr}
              question={friendQuestion}
              onComplete={handleScanComplete}
            />
          )}

          {step === "scanning" && chosenScan === "mouth" && (
            <BreathScanner
              key="breath-scan"
              isAr={isAr}
              question={friendQuestion}
              onComplete={handleScanComplete}
            />
          )}

          {step === "verdict" && verdict && (
            <motion.div
              key="verdict"
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="text-center w-full space-y-8"
            >
              <div className="text-primary/40 text-sm font-mono">{friendQuestion}</div>

              <motion.div
                animate={{ textShadow: verdict.isLie
                  ? ["0 0 20px rgba(255,0,0,0.8)", "0 0 60px rgba(255,0,0,1)", "0 0 20px rgba(255,0,0,0.8)"]
                  : ["0 0 20px rgba(0,255,0,0.8)", "0 0 60px rgba(0,255,0,1)", "0 0 20px rgba(0,255,0,0.8)"]
                }}
                transition={{ repeat: Infinity, duration: 1.5 }}
                className={`text-8xl md:text-[140px] font-black uppercase tracking-tighter ${
                  verdict.isLie ? "text-destructive" : "text-primary"
                }`}
              >
                {verdict.isLie
                  ? (isAr ? "كذبة" : "LIE")
                  : (isAr ? "حقيقة" : "TRUTH")}
              </motion.div>

              <div className="border border-primary/20 bg-black/50 p-6 max-w-md mx-auto space-y-3">
                <div className="flex justify-between text-sm font-mono">
                  <span className="text-primary/60">{isAr ? "مستوى الثقة" : "CONFIDENCE"}</span>
                  <span className="text-primary font-bold">{verdict.confidence}%</span>
                </div>
                <div className="w-full bg-primary/10 h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${verdict.confidence}%` }}
                    transition={{ delay: 0.4, duration: 1 }}
                    className={`h-full ${verdict.isLie ? "bg-destructive" : "bg-primary"}`}
                  />
                </div>
                {verdict.isLie && (
                  <div className="flex items-center justify-center gap-2 text-destructive text-xs animate-pulse font-mono">
                    <AlertTriangle className="w-4 h-4" />
                    {isAr ? "تم رصد علامات التوتر في المقاييس الحيوية" : "STRESS MARKERS DETECTED IN BIOMETRICS"}
                  </div>
                )}
              </div>

              <div className="flex gap-4 justify-center">
                <Button
                  variant="outline"
                  className="border-primary/50 text-primary hover:bg-primary/10 font-mono"
                  onClick={() => setLocation(`/result/${sessionId}`)}
                >
                  {isAr ? "إنهاء الجلسة" : "END SESSION"}
                </Button>
                <Button
                  className="bg-primary text-background hover:bg-primary/80 font-mono shadow-[0_0_15px_rgba(0,255,0,0.4)]"
                  onClick={handleNextQuestion}
                >
                  {isAr ? "سؤال جديد" : "NEXT QUESTION"}
                </Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}

function ChooseButton({
  icon: Icon,
  label,
  sub,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      data-testid={`btn-scan-${label.toLowerCase()}`}
      className="relative group flex flex-col items-center justify-center p-6 border border-primary/30 hover:border-primary hover:bg-primary/5 hover:scale-105 transition-all duration-300 cursor-pointer"
    >
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-primary/50" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-primary/50" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-primary/50" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-primary/50" />
      <Icon className="w-12 h-12 text-primary/70 group-hover:text-primary mb-3 transition-colors" />
      <div className="text-xs font-bold tracking-widest text-primary/80 group-hover:text-primary font-mono">{label}</div>
      <div className="text-xs text-primary/40 font-mono mt-1">{sub}</div>
    </button>
  );
}

/* ─── FINGERPRINT SCANNER ─── */
function FingerprintScanner({
  isAr,
  question,
  onComplete,
  progress,
  setProgress,
}: {
  isAr: boolean;
  question: string;
  onComplete: () => void;
  progress: number;
  setProgress: (n: number) => void;
}) {
  const holdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const startHold = useCallback(() => {
    if (completedRef.current) return;
    startRef.current = Date.now();
    holdRef.current = setInterval(() => {
      const elapsed = Date.now() - (startRef.current ?? Date.now());
      const p = Math.min((elapsed / SCAN_DURATION) * 100, 100);
      setProgress(p);
      if (p >= 100 && !completedRef.current) {
        completedRef.current = true;
        clearInterval(holdRef.current!);
        onComplete();
      }
    }, 50);
  }, [onComplete, setProgress]);

  const stopHold = useCallback(() => {
    if (completedRef.current) return;
    if (holdRef.current) clearInterval(holdRef.current);
    startRef.current = null;
    setProgress(0);
  }, [setProgress]);

  useEffect(() => {
    return () => { if (holdRef.current) clearInterval(holdRef.current); };
  }, []);

  return (
    <motion.div
      key="fp"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="w-full flex flex-col items-center gap-8 text-center"
    >
      <div className="text-primary/60 text-sm font-mono border border-primary/20 p-4 bg-black/40 w-full">
        "{question}"
      </div>

      <div className="text-primary/50 text-xs tracking-widest font-mono uppercase">
        {isAr ? "اضغط مطولاً على البصمة للمسح" : "PRESS AND HOLD FINGERPRINT TO SCAN"}
      </div>

      <div
        className="relative flex items-center justify-center select-none touch-none cursor-pointer"
        onMouseDown={startHold}
        onMouseUp={stopHold}
        onMouseLeave={stopHold}
        onTouchStart={(e) => { e.preventDefault(); startHold(); }}
        onTouchEnd={stopHold}
        data-testid="fingerprint-hold-area"
      >
        {/* Outer ring */}
        <motion.div
          animate={progress > 0 ? { scale: [1, 1.05, 1], opacity: [0.4, 0.8, 0.4] } : { scale: 1 }}
          transition={{ repeat: Infinity, duration: 1 }}
          className="absolute w-56 h-56 rounded-full border-2 border-primary/30"
        />
        {/* Progress ring overlay */}
        <svg className="absolute w-56 h-56 -rotate-90" viewBox="0 0 224 224">
          <circle cx="112" cy="112" r="108" fill="none" stroke="rgba(0,255,0,0.08)" strokeWidth="4" />
          <circle
            cx="112" cy="112" r="108" fill="none"
            stroke="rgba(0,255,0,0.9)" strokeWidth="4"
            strokeDasharray={2 * Math.PI * 108}
            strokeDashoffset={2 * Math.PI * 108 * (1 - progress / 100)}
            strokeLinecap="round"
            className="transition-all duration-75"
          />
        </svg>

        {/* Fingerprint SVG */}
        <div className={`relative w-44 h-44 flex items-center justify-center rounded-full transition-all duration-200 ${progress > 0 ? "bg-primary/10" : "bg-primary/5"}`}>
          <svg viewBox="0 0 100 100" className="w-28 h-28">
            <g fill="none" stroke={progress > 0 ? "rgba(0,255,0,0.9)" : "rgba(0,255,0,0.45)"} strokeWidth="2.2" strokeLinecap="round">
              <path d="M50 20 C35 20 22 32 22 50 C22 68 35 78 50 78 C65 78 78 68 78 50" />
              <path d="M50 28 C39 28 30 37 30 50 C30 62 39 70 50 70 C61 70 70 62 70 50 C70 44 67 38 62 34" />
              <path d="M50 36 C43 36 38 42 38 50 C38 58 43 62 50 62 C57 62 62 58 62 50 C62 46 59 42 56 39" />
              <path d="M50 44 C47 44 46 47 46 50 C46 53 47 55 50 55 C53 55 54 53 54 50 C54 47 53 44 50 44" />
              <path d="M42 26 C37 22 30 20 24 22 C18 24 14 30 14 38" />
              <path d="M60 26 C65 22 72 20 76 22 C82 24 86 30 86 38 C86 55 75 70 60 76" />
              <path d="M34 74 C38 80 44 84 50 85" />
            </g>
            {progress > 0 && (
              <motion.line
                x1="0" y1={50 - 40 + (progress / 100) * 80}
                x2="100" y2={50 - 40 + (progress / 100) * 80}
                stroke="rgba(0,255,0,0.6)" strokeWidth="1.5"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ repeat: Infinity, duration: 0.5 }}
              />
            )}
          </svg>
          {progress >= 100 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-primary/20 rounded-full blur-lg"
            />
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-xs space-y-2">
        <div className="border border-primary/20 h-2 bg-black">
          <div
            className="h-full bg-primary transition-all duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="text-xs font-mono text-primary/50">
          {progress === 0
            ? (isAr ? "في انتظار البصمة..." : "AWAITING PRINT...")
            : progress >= 100
              ? (isAr ? "تم التقاط البصمة" : "PRINT CAPTURED")
              : (isAr ? `جاري المسح... ${Math.round(progress)}%` : `SCANNING... ${Math.round(progress)}%`)}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── EYE SCANNER (Camera) ─── */
function EyeScanner({
  isAr,
  question,
  onComplete,
}: {
  isAr: boolean;
  question: string;
  onComplete: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<"requesting" | "active" | "error">("requesting");
  const [scanProgress, setScanProgress] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" } })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setStatus("active");

        // Auto-scan after stream starts
        let start = Date.now();
        const interval = setInterval(() => {
          const p = Math.min(((Date.now() - start) / SCAN_DURATION) * 100, 100);
          setScanProgress(p);
          if (p >= 100 && !completedRef.current) {
            completedRef.current = true;
            clearInterval(interval);
            stream.getTracks().forEach((t) => t.stop());
            onComplete();
          }
        }, 50);

        return () => clearInterval(interval);
      })
      .catch(() => setStatus("error"));

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [onComplete]);

  return (
    <motion.div
      key="eye"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="w-full flex flex-col items-center gap-6 text-center"
    >
      <div className="text-primary/60 text-sm font-mono border border-primary/20 p-4 bg-black/40 w-full">
        "{question}"
      </div>

      <div className="text-primary/50 text-xs tracking-widest font-mono uppercase">
        {status === "requesting"
          ? (isAr ? "جاري تشغيل الكاميرا..." : "ACTIVATING CAMERA...")
          : status === "error"
            ? (isAr ? "تعذر الوصول للكاميرا" : "CAMERA ACCESS DENIED")
            : (isAr ? "حافظ على النظر في العين — جاري المسح" : "HOLD STILL — IRIS SCANNING")}
      </div>

      <div className="relative w-72 h-72">
        {/* Camera feed */}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`w-full h-full object-cover rounded-full border-2 border-primary/40 ${status !== "active" ? "hidden" : ""}`}
          style={{ transform: "scaleX(-1)" }}
        />

        {/* Placeholder if no camera */}
        {status !== "active" && (
          <div className="w-full h-full rounded-full bg-black/80 border-2 border-primary/30 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 mx-auto rounded-full border-2 border-primary/40 flex items-center justify-center">
                <svg viewBox="0 0 80 80" className="w-12 h-12">
                  <ellipse cx="40" cy="40" rx="28" ry="18" fill="none" stroke="rgba(0,255,0,0.4)" strokeWidth="2" />
                  <circle cx="40" cy="40" r="10" fill="none" stroke="rgba(0,255,0,0.6)" strokeWidth="2" />
                  <circle cx="40" cy="40" r="4" fill="rgba(0,255,0,0.4)" />
                </svg>
              </div>
              {status === "error" && (
                <div className="text-destructive text-xs font-mono">
                  {isAr ? "لا يمكن الوصول للكاميرا" : "NO CAMERA ACCESS"}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Scanning overlays */}
        {status === "active" && (
          <>
            {/* Corner brackets */}
            <div className="absolute top-4 left-4 w-8 h-8 border-t-2 border-l-2 border-primary" />
            <div className="absolute top-4 right-4 w-8 h-8 border-t-2 border-r-2 border-primary" />
            <div className="absolute bottom-4 left-4 w-8 h-8 border-b-2 border-l-2 border-primary" />
            <div className="absolute bottom-4 right-4 w-8 h-8 border-b-2 border-r-2 border-primary" />

            {/* Rotating iris ring */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="absolute inset-8 rounded-full border-2 border-dashed border-primary/50"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
              className="absolute inset-16 rounded-full border border-primary/30"
            />

            {/* Horizontal scan line */}
            <motion.div
              animate={{ top: ["15%", "85%", "15%"] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="absolute left-0 right-0 h-0.5 bg-primary/70 shadow-[0_0_8px_rgba(0,255,0,0.8)]"
            />

            {/* Center crosshair */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-6 h-px bg-primary/80" />
              <div className="absolute w-px h-6 bg-primary/80" />
              <div className="absolute w-3 h-3 rounded-full border border-primary/60" />
            </div>
          </>
        )}
      </div>

      {/* Progress */}
      <div className="w-full max-w-xs space-y-2">
        <div className="border border-primary/20 h-2 bg-black">
          <div
            className="h-full bg-primary transition-all duration-75"
            style={{ width: `${scanProgress}%` }}
          />
        </div>
        <div className="text-xs font-mono text-primary/50">
          {status === "active"
            ? (isAr ? `فحص القزحية... ${Math.round(scanProgress)}%` : `IRIS SCAN... ${Math.round(scanProgress)}%`)
            : (isAr ? "جاري التهيئة..." : "INITIALIZING...")}
        </div>
      </div>
    </motion.div>
  );
}

/* ─── BREATH SCANNER (Microphone) ─── */
function BreathScanner({
  isAr,
  question,
  onComplete,
}: {
  isAr: boolean;
  question: string;
  onComplete: () => void;
}) {
  const [status, setStatus] = useState<"requesting" | "active" | "error">("requesting");
  const [bars, setBars] = useState<number[]>(Array(32).fill(0));
  const [scanProgress, setScanProgress] = useState(0);
  const completedRef = useRef(false);
  const animRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        streamRef.current = stream;
        const ctx = new AudioContext();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        analyserRef.current = analyser;
        setStatus("active");

        startRef.current = Date.now();
        const dataArr = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          analyser.getByteFrequencyData(dataArr);
          const normalized = Array.from(dataArr).map((v) => v / 255);
          setBars(normalized);

          const elapsed = Date.now() - (startRef.current ?? Date.now());
          const p = Math.min((elapsed / SCAN_DURATION) * 100, 100);
          setScanProgress(p);

          if (p >= 100 && !completedRef.current) {
            completedRef.current = true;
            stream.getTracks().forEach((t) => t.stop());
            onComplete();
            return;
          }
          animRef.current = requestAnimationFrame(tick);
        };
        animRef.current = requestAnimationFrame(tick);
      })
      .catch(() => setStatus("error"));

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [onComplete]);

  return (
    <motion.div
      key="breath"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="w-full flex flex-col items-center gap-6 text-center"
    >
      <div className="text-primary/60 text-sm font-mono border border-primary/20 p-4 bg-black/40 w-full">
        "{question}"
      </div>

      <div className="text-primary/50 text-xs tracking-widest font-mono uppercase">
        {status === "requesting"
          ? (isAr ? "جاري تفعيل الميكروفون..." : "ACTIVATING MICROPHONE...")
          : status === "error"
            ? (isAr ? "تعذر الوصول للميكروفون" : "MICROPHONE ACCESS DENIED")
            : (isAr ? "انفخ أو تحدث — جاري تحليل التنفس" : "BREATHE OR SPEAK — ANALYZING PATTERNS")}
      </div>

      {/* Mic icon */}
      <div className="relative">
        <motion.div
          animate={status === "active" ? { scale: [1, 1.1, 1], opacity: [0.3, 0.7, 0.3] } : {}}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="absolute inset-0 bg-primary/10 rounded-full blur-xl"
        />
        <div className={`relative w-20 h-20 rounded-full border-2 flex items-center justify-center ${status === "active" ? "border-primary" : "border-primary/30"}`}>
          <Mic className={`w-8 h-8 ${status === "active" ? "text-primary" : "text-primary/40"}`} />
        </div>
      </div>

      {/* Waveform bars */}
      <div className="flex items-end gap-1 h-24 w-full max-w-sm border border-primary/10 bg-black/60 px-3 py-2">
        {bars.map((v, i) => (
          <div
            key={i}
            className="flex-1 bg-primary transition-none rounded-sm"
            style={{
              height: `${Math.max(4, v * 100)}%`,
              opacity: 0.4 + v * 0.6,
            }}
          />
        ))}
      </div>

      {/* Progress */}
      <div className="w-full max-w-xs space-y-2">
        <div className="border border-primary/20 h-2 bg-black">
          <div
            className="h-full bg-primary transition-all duration-75"
            style={{ width: `${scanProgress}%` }}
          />
        </div>
        <div className="text-xs font-mono text-primary/50">
          {status === "active"
            ? (isAr ? `تحليل النفس... ${Math.round(scanProgress)}%` : `BREATH ANALYSIS... ${Math.round(scanProgress)}%`)
            : (isAr ? "جاري التهيئة..." : "INITIALIZING...")}
        </div>
      </div>
    </motion.div>
  );
}
