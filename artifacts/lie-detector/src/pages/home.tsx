import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateSession, useGetStats } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { ShieldAlert, Activity, Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const [, setLocation] = useLocation();
  const [name, setName] = useState("");
  const [lang, setLang] = useState<"en" | "ar">("en");
  
  const { data: stats } = useGetStats();
  const createSession = useCreateSession();

  const isAr = lang === "ar";
  
  const handleStart = () => {
    if (!name.trim()) return;
    createSession.mutate(
      { data: { playerName: name, language: lang } },
      {
        onSuccess: (session) => {
          setLocation(`/scan/${session.id}`);
        }
      }
    );
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 relative overflow-hidden" dir={isAr ? "rtl" : "ltr"}>
      
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="text-center z-10 mb-12"
      >
        <div className="flex items-center justify-center mb-4">
          <ShieldAlert className="w-16 h-16 text-primary drop-shadow-[0_0_15px_rgba(0,255,0,0.8)]" />
        </div>
        <h1 className="text-4xl md:text-6xl font-bold tracking-widest text-primary drop-shadow-[0_0_10px_rgba(0,255,0,0.5)]">
          {isAr ? "نظام كشف الكذب" : "VERACITY SYSTEM"}
        </h1>
        <p className="mt-2 text-muted-foreground uppercase tracking-widest text-sm md:text-base">
          {isAr ? "الوكالة الدولية لكشف الكذب - تصريح مستوى ٤" : "Intl. Deception Agency - Clearance Level 4"}
        </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="w-full max-w-md bg-card/80 border border-primary/30 p-8 shadow-[0_0_30px_rgba(0,255,0,0.1)] backdrop-blur-sm z-10 relative"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-primary/20">
          <motion.div 
            className="h-full bg-primary"
            animate={{ width: ["0%", "100%", "0%"], left: ["0%", "0%", "100%"] }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          />
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs uppercase text-primary/80 tracking-wider">
              {isAr ? "اختر اللغة" : "Select Interface Language"}
            </label>
            <div className="flex gap-4">
              <Button 
                variant={lang === "en" ? "default" : "outline"} 
                className={`flex-1 ${lang === "en" ? "shadow-[0_0_15px_rgba(0,255,0,0.5)] border-primary" : "border-primary/30 text-primary hover:bg-primary/10"}`}
                onClick={() => setLang("en")}
              >
                ENGLISH
              </Button>
              <Button 
                variant={lang === "ar" ? "default" : "outline"} 
                className={`flex-1 ${lang === "ar" ? "shadow-[0_0_15px_rgba(0,255,0,0.5)] border-primary" : "border-primary/30 text-primary hover:bg-primary/10"}`}
                onClick={() => setLang("ar")}
              >
                العربية
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase text-primary/80 tracking-wider">
              {isAr ? "اسم الهدف" : "Subject Name"}
            </label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isAr ? "أدخل الاسم..." : "Enter subject name..."}
              className="w-full bg-input/50 border border-primary/30 p-3 text-primary focus:outline-none focus:border-primary focus:shadow-[0_0_10px_rgba(0,255,0,0.3)] transition-all font-mono placeholder:text-primary/30"
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
            />
          </div>

          <Button 
            className="w-full h-14 text-lg tracking-widest bg-primary hover:bg-primary/80 text-background border border-transparent hover:border-primary hover:shadow-[0_0_20px_rgba(0,255,0,0.6)] transition-all relative overflow-hidden group"
            onClick={handleStart}
            disabled={!name.trim() || createSession.isPending}
          >
            <span className="relative z-10 flex items-center gap-2">
              {createSession.isPending ? (
                <Activity className="animate-spin" />
              ) : (
                <Fingerprint className="w-5 h-5" />
              )}
              {isAr ? "بدء الفحص" : "INITIALIZE SCAN"}
            </span>
          </Button>
        </div>
      </motion.div>

      {stats && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 text-center z-10"
        >
          <div className="p-4 border border-primary/10 bg-card/30">
            <div className="text-primary text-2xl font-bold">{stats.totalSessions}</div>
            <div className="text-xs text-muted-foreground uppercase">{isAr ? "إجمالي الجلسات" : "Total Sessions"}</div>
          </div>
          <div className="p-4 border border-primary/10 bg-card/30">
            <div className="text-primary text-2xl font-bold">{stats.totalScans}</div>
            <div className="text-xs text-muted-foreground uppercase">{isAr ? "عمليات الفحص" : "Total Scans"}</div>
          </div>
          <div className="p-4 border border-primary/10 bg-card/30">
            <div className="text-success text-2xl font-bold">{stats.truthCount}</div>
            <div className="text-xs text-muted-foreground uppercase">{isAr ? "حقائق" : "Truths Detected"}</div>
          </div>
          <div className="p-4 border border-destructive/30 bg-card/30">
            <div className="text-destructive text-2xl font-bold">{stats.lieCount}</div>
            <div className="text-xs text-muted-foreground uppercase">{isAr ? "أكاذيب" : "Lies Detected"}</div>
          </div>
        </motion.div>
      )}

    </div>
  );
}
