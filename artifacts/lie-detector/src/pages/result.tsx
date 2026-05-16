import { useParams, useLocation } from "wouter";
import { useGetSession, getGetSessionQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Result() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const sessionId = parseInt(id || "0", 10);
  
  const { data: session, isLoading } = useGetSession(sessionId, { query: { enabled: !!sessionId, queryKey: getGetSessionQueryKey(sessionId) } });

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-primary animate-pulse font-mono tracking-widest">LOADING DOSSIER...</div></div>;
  }

  if (!session) {
    return <div className="text-destructive center p-8 font-mono">SESSION RECORD CORRUPTED</div>;
  }

  const isAr = session.language === "ar";
  const scans = session.scans || [];
  const truthCount = scans.filter(s => s.verdict === "truth").length;
  const lieCount = scans.filter(s => s.verdict === "lie").length;
  const total = scans.length;
  
  const isDeceptive = lieCount > truthCount;

  return (
    <div className="min-h-[100dvh] p-6 max-w-4xl mx-auto" dir={isAr ? "rtl" : "ltr"}>
      
      <header className="flex justify-between items-center mb-8 pb-4 border-b border-primary/20">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setLocation("/")}
          className="text-primary hover:text-primary hover:bg-primary/10 gap-2 font-mono"
        >
          <ArrowLeft className="w-4 h-4" />
          {isAr ? "العودة للرئيسية" : "BACK TO HQ"}
        </Button>
        <div className="text-right">
          <div className="text-primary/60 text-xs font-mono tracking-widest">{isAr ? "تقرير الجلسة" : "FINAL REPORT"}</div>
          <div className="text-primary font-mono">{session.id.toString().padStart(6, "0")}</div>
        </div>
      </header>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-8"
      >
        {/* Summary Card */}
        <div className="lg:col-span-1 border border-primary/30 bg-card/50 p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-primary/20" />
          
          <ShieldCheck className="w-12 h-12 text-primary/40 mb-4" />
          
          <div className="space-y-6 relative z-10">
            <div>
              <div className="text-xs text-primary/60 tracking-widest uppercase mb-1">{isAr ? "الموضوع" : "SUBJECT"}</div>
              <div className="text-2xl font-bold text-foreground">{session.playerName}</div>
            </div>

            <div className="pt-6 border-t border-primary/20">
              <div className="text-xs text-primary/60 tracking-widest uppercase mb-4">{isAr ? "التقييم النهائي" : "FINAL ASSESSMENT"}</div>
              <div className={`text-4xl font-black uppercase tracking-widest ${isDeceptive ? 'text-destructive' : 'text-primary'}`}>
                {isDeceptive 
                  ? (isAr ? "مخادع" : "DECEPTIVE") 
                  : (isAr ? "صادق" : "TRUTHFUL")}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-6 border-t border-primary/20">
              <div>
                <div className="text-3xl font-bold text-primary">{truthCount}</div>
                <div className="text-xs text-primary/60 tracking-widest uppercase">{isAr ? "حقائق" : "TRUTHS"}</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-destructive">{lieCount}</div>
                <div className="text-xs text-primary/60 tracking-widest uppercase">{isAr ? "أكاذيب" : "LIES"}</div>
              </div>
            </div>
            
            <div className="text-xs text-primary/40 pt-8 mt-auto font-mono">
              RECORDED: {new Date(session.createdAt).toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Scan Log */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-xl font-bold text-primary mb-6 tracking-widest uppercase border-b border-primary/20 pb-2">
            {isAr ? "سجل الاستجواب" : "INTERROGATION LOG"}
          </h3>
          
          {scans.length === 0 ? (
            <div className="text-primary/50 text-center py-12 font-mono">
              {isAr ? "لا توجد بيانات مسجلة" : "NO DATA RECORDED"}
            </div>
          ) : (
            <div className="space-y-4">
              {scans.map((scan, idx) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  key={scan.id}
                  className="border border-primary/20 bg-background/50 p-4 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between group hover:border-primary/50 transition-colors"
                >
                  <div className="flex-1">
                    <div className="text-xs text-primary/50 mb-1 flex items-center gap-2 font-mono">
                      <span className="uppercase">{scan.scanType} SENSOR</span>
                      <span>•</span>
                      <span>Q{idx + 1}</span>
                    </div>
                    <div className="text-foreground">"{scan.questionText}"</div>
                  </div>
                  
                  <div className="flex items-center gap-6 md:min-w-[200px] justify-between md:justify-end">
                    <div className="text-right">
                      <div className="text-xs text-primary/50 uppercase tracking-widest mb-1">{isAr ? "الثقة" : "CONFIDENCE"}</div>
                      <div className="font-mono text-primary">{scan.confidencePercent}%</div>
                    </div>
                    <div className={`px-4 py-2 border flex items-center gap-2 ${
                      scan.verdict === 'lie' 
                        ? 'border-destructive/30 text-destructive bg-destructive/10' 
                        : 'border-primary/30 text-primary bg-primary/10'
                    }`}>
                      {scan.verdict === 'lie' ? <XCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                      <span className="font-bold uppercase tracking-widest">
                        {scan.verdict === 'lie' ? (isAr ? "كذبة" : "LIE") : (isAr ? "حقيقة" : "TRUTH")}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

    </div>
  );
}
