import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useGetSession, useListQuestions, useSubmitScan } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { Fingerprint, Eye, Mic, Activity, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

const SCAN_DURATION = 3500; // ms

export default function Scan() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const sessionId = parseInt(id || "0", 10);
  
  const { data: session, isLoading: sessionLoading } = useGetSession(sessionId, { query: { enabled: !!sessionId } });
  const { data: questions, isLoading: questionsLoading } = useListQuestions();
  const submitScan = useSubmitScan();

  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [scanning, setScanning] = useState<"fingerprint" | "eye" | "mouth" | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [verdict, setVerdict] = useState<{ isLie: boolean; confidence: number; text: string } | null>(null);

  const isAr = session?.language === "ar";
  
  // Filter questions not already scanned
  const availableQuestions = questions?.filter(q => !session?.scans?.some(s => s.questionId === q.id)) || [];
  const question = availableQuestions[currentQIdx];

  useEffect(() => {
    if (scanning) {
      let start = Date.now();
      const interval = setInterval(() => {
        const passed = Date.now() - start;
        const progress = Math.min((passed / SCAN_DURATION) * 100, 100);
        setScanProgress(progress);
        
        if (passed >= SCAN_DURATION) {
          clearInterval(interval);
        }
      }, 50);
      return () => clearInterval(interval);
    } else {
      setScanProgress(0);
    }
  }, [scanning]);

  if (sessionLoading || questionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Activity className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!session) {
    return <div className="text-destructive text-center p-8">SESSION NOT FOUND</div>;
  }

  if (!question && !verdict) {
    // No more questions, go to result
    setLocation(`/result/${sessionId}`);
    return null;
  }

  const handleScan = (type: "fingerprint" | "eye" | "mouth") => {
    if (scanning || verdict) return;
    setScanning(type);
    
    submitScan.mutate(
      { id: sessionId, data: { scanType: type, questionId: question.id } },
      {
        onSuccess: (res) => {
          setTimeout(() => {
            setScanning(null);
            setVerdict({
              isLie: res.verdict === "lie",
              confidence: res.confidencePercent,
              text: isAr ? (res.verdict === "lie" ? "كذبة" : "الحقيقة") : res.verdict.toUpperCase()
            });
          }, SCAN_DURATION);
        }
      }
    );
  };

  const nextQuestion = () => {
    setVerdict(null);
    if (currentQIdx < availableQuestions.length - 1) {
      setCurrentQIdx(prev => prev + 1);
    } else {
      setLocation(`/result/${sessionId}`);
    }
  };

  const finishSession = () => {
    setLocation(`/result/${sessionId}`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col p-6 max-w-4xl mx-auto" dir={isAr ? "rtl" : "ltr"}>
      
      {/* Header */}
      <header className="flex justify-between items-center border-b border-primary/20 pb-4 mb-8">
        <div>
          <div className="text-primary/60 text-xs font-mono tracking-widest">{isAr ? "الموضوع:" : "SUBJECT:"} {session.playerName}</div>
          <div className="text-primary font-bold text-xl">{isAr ? "جلسة نشطة" : "ACTIVE SESSION"}</div>
        </div>
        <div className="text-right">
          <div className="text-primary/60 text-xs font-mono tracking-widest">{isAr ? "رقم الجلسة" : "SESSION ID"}</div>
          <div className="text-primary font-mono">{session.id.toString().padStart(6, "0")}</div>
        </div>
      </header>

      {/* Main Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        
        <AnimatePresence mode="wait">
          {!verdict ? (
            <motion.div 
              key="question-area"
              initial={{ opacity: 0, x: isAr ? 50 : -50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full space-y-12"
            >
              <div className="text-center space-y-4">
                <div className="inline-block px-3 py-1 bg-primary/10 border border-primary/30 text-primary text-xs tracking-widest">
                  {isAr ? `السؤال ${currentQIdx + 1} من ${availableQuestions.length}` : `QUESTION ${currentQIdx + 1} OF ${availableQuestions.length}`}
                </div>
                <h2 className="text-3xl md:text-5xl font-bold text-foreground leading-tight drop-shadow-[0_0_10px_rgba(0,255,0,0.3)]">
                  "{isAr ? question?.textAr : question?.textEn}"
                </h2>
                <p className="text-primary/60 text-sm tracking-widest animate-pulse mt-4">
                  {isAr ? "بانتظار إدخال المقاييس الحيوية..." : "AWAITING BIOMETRIC INPUT..."}
                </p>
              </div>

              {/* Scan Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl mx-auto">
                <ScanButton 
                  icon={Fingerprint} 
                  label={isAr ? "بصمة الإصبع" : "FINGERPRINT"} 
                  isActive={scanning === "fingerprint"}
                  isDisabled={scanning !== null && scanning !== "fingerprint"}
                  progress={scanProgress}
                  onClick={() => handleScan("fingerprint")}
                  isAr={isAr}
                />
                <ScanButton 
                  icon={Eye} 
                  label={isAr ? "مسح شبكية العين" : "RETINA SCAN"} 
                  isActive={scanning === "eye"}
                  isDisabled={scanning !== null && scanning !== "eye"}
                  progress={scanProgress}
                  onClick={() => handleScan("eye")}
                  isAr={isAr}
                />
                <ScanButton 
                  icon={Mic} 
                  label={isAr ? "تحليل الصوت" : "VOICE STRESS"} 
                  isActive={scanning === "mouth"}
                  isDisabled={scanning !== null && scanning !== "mouth"}
                  progress={scanProgress}
                  onClick={() => handleScan("mouth")}
                  isAr={isAr}
                />
              </div>

              {scanning && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full max-w-md mx-auto mt-8 border border-primary/30 p-1 bg-background"
                >
                  <div 
                    className="h-2 bg-primary transition-all duration-75"
                    style={{ width: `${scanProgress}%` }}
                  />
                  <div className="text-center mt-2 text-xs text-primary font-mono">
                    {isAr ? "جاري التحليل..." : "ANALYZING..."} {Math.round(scanProgress)}%
                  </div>
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="verdict-area"
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="text-center w-full"
            >
              <div className={`text-8xl md:text-[150px] font-black uppercase tracking-tighter ${verdict.isLie ? 'text-destructive drop-shadow-[0_0_30px_rgba(255,0,0,0.8)]' : 'text-primary drop-shadow-[0_0_30px_rgba(0,255,0,0.8)]'}`}>
                {verdict.text}
              </div>
              
              <div className="mt-8 mb-12 border border-primary/20 bg-background/50 p-6 max-w-md mx-auto backdrop-blur-md">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-primary/60 text-sm tracking-widest">{isAr ? "مستوى الثقة" : "CONFIDENCE"}</span>
                  <span className="text-primary font-bold">{verdict.confidence}%</span>
                </div>
                <div className="w-full bg-primary/10 h-2">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${verdict.confidence}%` }}
                    transition={{ delay: 0.5, duration: 1 }}
                    className={`h-full ${verdict.isLie ? 'bg-destructive' : 'bg-primary'}`} 
                  />
                </div>
                {verdict.isLie && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-destructive text-sm animate-pulse">
                    <AlertTriangle className="w-4 h-4" />
                    {isAr ? "تم رصد علامات التوتر" : "STRESS MARKERS DETECTED"}
                  </div>
                )}
              </div>

              <div className="flex gap-4 justify-center">
                <Button 
                  variant="outline"
                  className="border-primary/50 text-primary hover:bg-primary/10"
                  onClick={finishSession}
                >
                  {isAr ? "إنهاء الجلسة" : "END SESSION"}
                </Button>
                <Button 
                  className="bg-primary text-background hover:bg-primary/80 shadow-[0_0_15px_rgba(0,255,0,0.4)]"
                  onClick={nextQuestion}
                >
                  {isAr ? "السؤال التالي" : "NEXT QUESTION"}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
}

function ScanButton({ 
  icon: Icon, 
  label, 
  isActive, 
  isDisabled, 
  progress, 
  onClick,
  isAr
}: { 
  icon: any, 
  label: string, 
  isActive: boolean, 
  isDisabled: boolean,
  progress: number,
  onClick: () => void,
  isAr: boolean
}) {
  return (
    <button
      onClick={onClick}
      disabled={isDisabled || isActive}
      className={`relative group flex flex-col items-center justify-center p-8 border transition-all duration-300 ${
        isActive 
          ? "border-primary bg-primary/10 scale-105" 
          : isDisabled 
            ? "border-primary/10 opacity-30" 
            : "border-primary/30 hover:border-primary hover:bg-primary/5 hover:scale-105 cursor-pointer"
      }`}
    >
      <div className="relative w-24 h-24 flex items-center justify-center mb-4">
        {isActive && (
          <>
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
              className="absolute inset-0 border-2 border-primary border-t-transparent rounded-full"
            />
            <motion.div 
              animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className="absolute inset-0 bg-primary/20 rounded-full blur-md"
            />
          </>
        )}
        <Icon className={`w-12 h-12 transition-colors ${isActive ? 'text-primary drop-shadow-[0_0_10px_rgba(0,255,0,1)]' : 'text-primary/70 group-hover:text-primary'}`} />
      </div>
      <div className="text-sm font-bold tracking-widest text-primary/80 group-hover:text-primary">
        {label}
      </div>
      
      {/* Decorative corners */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-primary/50" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-primary/50" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-primary/50" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-primary/50" />
    </button>
  );
}
