import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Sparkles, RefreshCw, Music, ArrowRight, Loader2, Check, Pencil,
  Users, MessageCircle, Headphones, FileAudio, Wand2,
  CreditCard, Coins, X as XIcon, Gift, Heart, PartyPopper, Film, Baby, GraduationCap,
} from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";

const genres = [
  "팝 발라드", "K-Pop", "R&B", "힙합", "록", "EDM", "어쿠스틱", "재즈", "클래식", "인디",
];
const moods = [
  "슬픈", "밝은", "서정적인", "신나는", "몽환적인", "따뜻한", "강렬한", "차분한", "로맨틱한", "그리운",
];
const suggestedKeywords = [
  "#사랑", "#이별", "#여름", "#비", "#추억", "#봄", "#꿈", "#여행", "#밤", "#바다",
];

const situationPresets = [
  { label: "프로포즈", icon: Heart, genre: "팝 발라드", mood: "로맨틱한", keywords: "프로포즈, 사랑, 영원히 함께, 고백" },
  { label: "축하 영상", icon: PartyPopper, genre: "K-Pop", mood: "밝은", keywords: "축하, 행복, 기쁨, 감사" },
  { label: "유튜브 BGM", icon: Film, genre: "어쿠스틱", mood: "차분한", keywords: "일상, 배경음악, 여유, 편안함" },
  { label: "돌잔치/백일", icon: Baby, genre: "팝 발라드", mood: "따뜻한", keywords: "아기, 축복, 사랑, 성장" },
  { label: "졸업/응원", icon: GraduationCap, genre: "록", mood: "신나는", keywords: "꿈, 도전, 새 출발, 응원" },
];
const budgets = ["50만원 미만", "50~100만원", "100~200만원", "200~500만원", "500만원 이상", "상담 후 결정"];
const timelines = ["1주 이내", "2주 이내", "1개월 이내", "2개월 이내", "여유있게"];

const creditPackages = [
  { id: "basic", credits: 5, price: "5,000원", label: "기본", perCredit: "1,000원/회" },
  { id: "standard", credits: 12, price: "10,000원", label: "스탠다드", perCredit: "833원/회", popular: true },
  { id: "premium", credits: 30, price: "20,000원", label: "프리미엄", perCredit: "667원/회" },
];

type FlowStep = "choose" | "input" | "lyrics" | "music" | "done" | "direct-form" | "direct-done";

const generationStages = [
  { label: "AI에 곡 요청 중...", icon: Wand2 },
  { label: "악기 편성과 멜로디 생성 중...", icon: Music },
  { label: "보컬 합성 중...", icon: Headphones },
  { label: "최종 믹싱 중...", icon: FileAudio },
];

export default function Make() {
  const { userId, user, signInWithGoogle } = useAuth();
  const [flow, setFlow] = useState<"ai" | "direct" | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [genre, setGenre] = useState("");
  const [mood, setMood] = useState("");
  const [keywords, setKeywords] = useState("");
  const [step, setStep] = useState<FlowStep>("choose");
  const [generatedLyrics, setGeneratedLyrics] = useState<string[]>([]);
  const [selectedLyrics, setSelectedLyrics] = useState(0);
  const [editingLyrics, setEditingLyrics] = useState(false);
  const [editedLyrics, setEditedLyrics] = useState("");
  const [musicResults, setMusicResults] = useState<Array<{ url: string; title: string }>>([]);
  const [selectedMusic, setSelectedMusic] = useState(0);
  const [genStage, setGenStage] = useState(0);
  const [showCreditModal, setShowCreditModal] = useState(false);

  const [directTitle, setDirectTitle] = useState("");
  const [directGenre, setDirectGenre] = useState("");
  const [directDescription, setDirectDescription] = useState("");
  const [directBudget, setDirectBudget] = useState("");
  const [directTimeline, setDirectTimeline] = useState("");
  const [directReference, setDirectReference] = useState("");

  const { toast } = useToast();
  const [, navigate] = useLocation();
  usePageTitle("Make my song | Make my Song");

  const { data: creditInfo } = useQuery<{
    balance: number;
    todayUsage: number;
    freeRemaining: number;
  }>({
    queryKey: ["/api/credits", userId],
  });

  const useCreditMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/credits/use", { userId: userId });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/credits", userId] });
    },
  });

  const purchaseMutation = useMutation({
    mutationFn: async (packageId: string) => {
      const res = await apiRequest("POST", "/api/credits/purchase", { userId: userId, packageId });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/credits", userId] });
      toast({
        title: "결제 완료!",
        description: `${data.label}이 충전되었습니다. (${data.purchased} 크레딧)`,
      });
      setShowCreditModal(false);
    },
  });

  const handleAIGenerate = async () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    const checkRes = await apiRequest("POST", "/api/credits/check", { userId: userId });
    const checkData = await checkRes.json();
    if (!checkData.canGenerate) {
      setShowCreditModal(true);
      return;
    }
    await useCreditMutation.mutateAsync();
    lyricsGenMutation.mutate();
  };

  const lyricsGenMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/ai/generate-lyrics", { genre, mood, keywords });
      return res.json();
    },
    onSuccess: (data) => {
      setGeneratedLyrics(data.lyrics);
      setEditedLyrics(data.lyrics[0] || "");
      setSelectedLyrics(0);
      setStep("lyrics");
    },
    onError: () => {
      toast({ title: "가사 생성 실패", description: "다시 시도해 주세요.", variant: "destructive" });
    },
  });

  const musicGenMutation = useMutation({
    mutationFn: async () => {
      setGenStage(0);
      const stageInterval = setInterval(() => {
        setGenStage((prev) => (prev < generationStages.length - 1 ? prev + 1 : prev));
      }, 25000);
      try {
        const lyrics = editingLyrics ? editedLyrics : generatedLyrics[selectedLyrics];
        const res = await apiRequest("POST", "/api/ai/generate-music", {
          lyrics,
          genre,
          mood,
          keywords,
        });
        clearInterval(stageInterval);
        return res.json();
      } catch (err) {
        clearInterval(stageInterval);
        throw err;
      }
    },
    onSuccess: (data) => {
      setMusicResults(data.results || []);
      setSelectedMusic(0);
      setStep("music");
    },
    onError: () => {
      toast({
        title: "음악 생성 실패",
        description: "음악 생성 중 오류가 발생했습니다. 다시 시도해 주세요.",
        variant: "destructive",
      });
    },
  });

  const projectMutation = useMutation({
    mutationFn: async () => {
      const lyrics = editingLyrics ? editedLyrics : generatedLyrics[selectedLyrics];
      const music = musicResults[selectedMusic];
      const res = await apiRequest("POST", "/api/projects", {
        userId,
        title: music?.title || `${genre} - ${mood}`,
        serviceType: "ai",
        genre,
        mood,
        keywords,
        aiLyrics: lyrics,
        aiMusicUrl: music?.url || "",
        aiMusicTitle: music?.title || "",
        status: "ai_completed",
        chatStatus: "open",
      });
      return res.json();
    },
    onSuccess: () => {
      setStep("done");
      toast({ title: "프로젝트가 생성되었습니다!" });
    },
  });

  const directMutation = useMutation({
    mutationFn: async () => {
      const notes = [
        directBudget && `예산: ${directBudget}`,
        directTimeline && `일정: ${directTimeline}`,
        directReference && `레퍼런스: ${directReference}`,
        directDescription && `상세 설명: ${directDescription}`,
      ].filter(Boolean).join("\n");
      const res = await apiRequest("POST", "/api/projects", {
        userId,
        title: directTitle || "맞춤곡 제작 상담",
        serviceType: "custom",
        genre: directGenre,
        mood: "",
        keywords: "",
        notes,
        status: "consultation",
        chatStatus: "open",
      });
      return res.json();
    },
    onSuccess: () => {
      setStep("direct-done");
      toast({ title: "상담 신청이 완료되었습니다!" });
    },
    onError: () => {
      toast({ title: "상담 신청 실패", description: "다시 시도해 주세요.", variant: "destructive" });
    },
  });

  const addKeyword = (tag: string) => {
    const cleaned = tag.replace("#", "");
    const current = keywords.trim();
    if (current.includes(cleaned)) return;
    setKeywords(current ? `${current}, ${cleaned}` : cleaned);
  };

  const resetAll = () => {
    setFlow(null);
    setStep("choose");
    setGenre("");
    setMood("");
    setKeywords("");
    setGeneratedLyrics([]);
    setMusicResults([]);
    setDirectTitle("");
    setDirectGenre("");
    setDirectDescription("");
    setDirectBudget("");
    setDirectTimeline("");
    setDirectReference("");
  };

  const aiStepIndex = ["choose", "input", "lyrics", "music", "done"].indexOf(step);
  const isGenerating = lyricsGenMutation.isPending || useCreditMutation.isPending;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Badge variant="secondary" className="mb-4">
          <Music className="mr-1.5 h-3 w-3" />
          Music Production
        </Badge>
        <h1 className="text-3xl font-bold">Make my song</h1>
        <p className="mt-2 text-muted-foreground">
          나만의 곡을 만드는 두 가지 방법을 선택하세요
        </p>
      </div>

      {step === "choose" && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid gap-6 md:grid-cols-2">
            <Card
              className="group relative cursor-pointer overflow-visible p-6 hover-elevate"
              onClick={() => { setFlow("ai"); setStep("input"); }}
              data-testid="card-choose-ai"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-md bg-gradient-to-br from-violet-500/20 to-purple-600/20">
                <Sparkles className="h-7 w-7 text-violet-400" />
              </div>
              <Badge variant="default" className="mb-3 text-xs">AI Powered</Badge>
              <h3 className="text-lg font-bold">AI로 초안 만들기</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                키워드와 분위기를 입력하면 AI가 가사와 멜로디 초안을 생성합니다.
                초안 확인 후 전문 프로듀서와 함께 완성할 수 있습니다.
              </p>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Gift className="h-3 w-3 text-primary" />
                하루 {2}회 무료 체험
              </div>
              <div className="mt-2 flex items-center gap-1 text-sm font-medium text-primary">
                시작하기
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Card>

            <Card
              className="group relative cursor-pointer overflow-visible p-6 hover-elevate"
              onClick={() => { setFlow("direct"); setStep("direct-form"); }}
              data-testid="card-choose-direct"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-md bg-gradient-to-br from-blue-500/20 to-cyan-500/20">
                <Users className="h-7 w-7 text-blue-400" />
              </div>
              <Badge variant="secondary" className="mb-3 text-xs">Premium</Badge>
              <h3 className="text-lg font-bold">바로 전문가와 만들기</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                AI 초안 없이 바로 전문 프로듀서와 1:1 상담을 통해
                처음부터 함께 곡을 만들어 갑니다.
              </p>
              <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary">
                상담 신청하기
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Card>
          </div>
        </div>
      )}

      {flow === "ai" && step !== "choose" && step !== "direct-form" && step !== "direct-done" && (
        <>
          <div className="mb-4 flex items-center justify-end gap-3 text-sm">
            {creditInfo && (
              <div className="flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Gift className="h-3.5 w-3.5 text-primary" />
                  오늘 무료: <span className="font-bold text-foreground">{creditInfo.freeRemaining}회</span>
                </span>
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Coins className="h-3.5 w-3.5 text-amber-500" />
                  크레딧: <span className="font-bold text-foreground">{creditInfo.balance}</span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreditModal(true)}
                  data-testid="button-buy-credits"
                >
                  <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                  충전
                </Button>
              </div>
            )}
          </div>

          <div className="mb-8 flex items-center justify-center gap-2">
            {[
              { key: "input", label: "키워드 입력" },
              { key: "lyrics", label: "가사 선택" },
              { key: "music", label: "멜로디 확인" },
              { key: "done", label: "완성" },
            ].map((s, i) => {
              const si = ["input", "lyrics", "music", "done"].indexOf(s.key);
              return (
                <div key={s.key} className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                      step === s.key
                        ? "bg-primary text-primary-foreground"
                        : aiStepIndex > si + 1
                        ? "bg-primary/20 text-primary"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {aiStepIndex > si + 1 ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </div>
                  <span className={`hidden text-xs sm:inline ${step === s.key ? "font-bold text-primary" : "text-muted-foreground"}`}>
                    {s.label}
                  </span>
                  {i < 3 && <div className="h-px w-6 bg-border sm:w-10" />}
                </div>
              );
            })}
          </div>
        </>
      )}

      {step === "input" && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          <Card className="p-6 mb-4">
            <h2 className="text-sm font-bold mb-3 text-muted-foreground">이런 곡이 필요하신가요?</h2>
            <div className="flex flex-wrap gap-2">
              {situationPresets.map((preset) => (
                <Badge
                  key={preset.label}
                  variant={genre === preset.genre && mood === preset.mood ? "default" : "outline"}
                  className="cursor-pointer text-xs py-1.5 px-3"
                  onClick={() => {
                    setGenre(preset.genre);
                    setMood(preset.mood);
                    setKeywords(preset.keywords);
                  }}
                  data-testid={`badge-preset-${preset.label}`}
                >
                  <preset.icon className="mr-1.5 h-3 w-3" />
                  {preset.label}
                </Badge>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="text-lg font-bold mb-4">어떤 곡을 만들고 싶으세요?</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">장르</label>
                <Select value={genre} onValueChange={setGenre}>
                  <SelectTrigger data-testid="select-genre">
                    <SelectValue placeholder="장르를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {genres.map((g) => (
                      <SelectItem key={g} value={g}>{g}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">분위기</label>
                <Select value={mood} onValueChange={setMood}>
                  <SelectTrigger data-testid="select-mood">
                    <SelectValue placeholder="분위기를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {moods.map((m) => (
                      <SelectItem key={m} value={m}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium">키워드 / 소재</label>
              <Textarea
                placeholder="곡에 담고 싶은 이야기, 감정, 소재를 자유롭게 적어주세요"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                rows={3}
                className="resize-none"
                data-testid="input-keywords"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedKeywords.map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="cursor-pointer text-xs"
                    onClick={() => addKeyword(tag)}
                    data-testid={`badge-keyword-${tag.slice(1)}`}
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={resetAll} data-testid="button-back-choose">
                뒤로
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={!genre || !mood || !keywords.trim() || isGenerating}
                onClick={handleAIGenerate}
                data-testid="button-generate-lyrics"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    AI가 가사를 작성하고 있습니다...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    AI 가사 생성하기
                    {creditInfo && creditInfo.freeRemaining > 0 && (
                      <Badge variant="secondary" className="ml-2 text-xs">무료</Badge>
                    )}
                  </>
                )}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === "lyrics" && (
        <div className="animate-in fade-in duration-300">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="text-lg font-bold">AI가 작성한 가사 초안</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setEditingLyrics(!editingLyrics); setEditedLyrics(generatedLyrics[selectedLyrics]); }}
                  data-testid="button-edit-lyrics"
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  {editingLyrics ? "원본 보기" : "직접 수정"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => lyricsGenMutation.mutate()}
                  disabled={lyricsGenMutation.isPending}
                  data-testid="button-regenerate-lyrics"
                >
                  <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${lyricsGenMutation.isPending ? "animate-spin" : ""}`} />
                  다시 생성
                </Button>
              </div>
            </div>

            {editingLyrics ? (
              <Textarea
                value={editedLyrics}
                onChange={(e) => setEditedLyrics(e.target.value)}
                rows={12}
                className="resize-none font-mono text-sm leading-relaxed"
                data-testid="textarea-edit-lyrics"
              />
            ) : (
              <Tabs value={`v${selectedLyrics}`} onValueChange={(v) => setSelectedLyrics(Number(v.replace("v", "")))}>
                <TabsList className="mb-3">
                  {generatedLyrics.map((_, i) => (
                    <TabsTrigger key={i} value={`v${i}`} data-testid={`tab-lyrics-${i}`}>
                      버전 {i + 1}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {generatedLyrics.map((lyric, i) => (
                  <TabsContent key={i} value={`v${i}`}>
                    <div
                      className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm leading-relaxed max-h-80 overflow-y-auto"
                      data-testid={`text-lyrics-${i}`}
                    >
                      {lyric}
                    </div>
                  </TabsContent>
                ))}
              </Tabs>
            )}

            <Button
              className="mt-6 w-full"
              size="lg"
              disabled={musicGenMutation.isPending}
              onClick={() => musicGenMutation.mutate()}
              data-testid="button-generate-music"
            >
              {musicGenMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  AI가 멜로디를 생성하고 있습니다...
                </>
              ) : (
                <>
                  <Music className="mr-2 h-4 w-4" />
                  이 가사로 멜로디 생성하기
                </>
              )}
            </Button>

            {musicGenMutation.isPending && (
              <div className="mt-6 space-y-3 animate-in fade-in duration-500" data-testid="music-generation-progress">
                <div className="relative overflow-hidden rounded-md border bg-muted/20 p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                    <div className="relative flex h-8 w-8 items-center justify-center">
                      <div className="absolute inset-0 animate-ping rounded-full bg-primary/20" />
                      <div className="relative flex h-6 w-6 items-center justify-center rounded-full bg-primary/30">
                        {(() => { const StageIcon = generationStages[genStage].icon; return <StageIcon className="h-3.5 w-3.5 text-primary" />; })()}
                      </div>
                    </div>
                    <span>{generationStages[genStage].label}</span>
                  </div>

                  <div className="space-y-2">
                    {generationStages.map((stage, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <div className={`h-1.5 w-1.5 rounded-full transition-colors duration-500 ${
                          i < genStage ? "bg-primary" : i === genStage ? "bg-primary animate-pulse" : "bg-muted-foreground/30"
                        }`} />
                        <span className={i <= genStage ? "text-foreground" : "text-muted-foreground/50"}>
                          {stage.label}
                        </span>
                        {i < genStage && <Check className="h-3 w-3 text-primary" />}
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex gap-1">
                    {Array.from({ length: 40 }).map((_, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-full bg-primary/30"
                        style={{
                          height: `${Math.random() * 20 + 4}px`,
                          animation: `pulse ${1 + Math.random() * 2}s ease-in-out infinite`,
                          animationDelay: `${i * 50}ms`,
                        }}
                      />
                    ))}
                  </div>

                  <p className="mt-3 text-xs text-muted-foreground text-center">
                    고품질 음악 생성에는 1~3분 정도 소요됩니다
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {step === "music" && (
        <div className="animate-in fade-in duration-300">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="text-lg font-bold">AI가 생성한 멜로디</h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => musicGenMutation.mutate()}
                disabled={musicGenMutation.isPending}
                data-testid="button-regenerate-music"
              >
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${musicGenMutation.isPending ? "animate-spin" : ""}`} />
                다시 생성
              </Button>
            </div>

            {musicResults.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                생성된 멜로디가 없습니다. 다시 시도해 주세요.
              </p>
            ) : (
              <div className="space-y-4">
                {musicResults.map((track, i) => (
                  <div
                    key={i}
                    className={`rounded-md border p-4 cursor-pointer transition-colors ${
                      selectedMusic === i
                        ? "border-primary bg-primary/5"
                        : "hover-elevate"
                    }`}
                    onClick={() => setSelectedMusic(i)}
                    data-testid={`card-music-${i}`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                          selectedMusic === i
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {i + 1}
                      </div>
                      <span className="text-sm font-medium">{track.title || `버전 ${i + 1}`}</span>
                      {selectedMusic === i && (
                        <Badge variant="default" className="text-xs">선택됨</Badge>
                      )}
                    </div>
                    <AudioPlayer src={track.url} compact />
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <Button
                variant="outline"
                onClick={() => setStep("lyrics")}
                data-testid="button-back-to-lyrics"
              >
                가사 수정하기
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={musicResults.length === 0 || projectMutation.isPending}
                onClick={() => projectMutation.mutate()}
                data-testid="button-create-project"
              >
                {projectMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <MessageCircle className="mr-2 h-4 w-4" />
                )}
                전문 프로듀서와 완성하기
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === "done" && (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <Card className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold">AI 초안이 완성되었습니다!</h2>
            <p className="mt-2 text-muted-foreground">
              AI가 만든 가사와 멜로디 초안이 저장되었습니다.
            </p>
            <div className="mt-5 rounded-md border bg-muted/30 p-4 text-left text-sm space-y-2">
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">1</div>
                <p className="text-muted-foreground">담당 매니저가 초안을 검토하고 <span className="font-medium text-foreground">1:1 채팅</span>으로 연락드립니다</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">2</div>
                <p className="text-muted-foreground">채팅에서 수정 사항과 방향을 함께 조율합니다</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">3</div>
                <p className="text-muted-foreground">전문 프로듀서가 완성곡을 제작해 드립니다</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 mt-6">
              <Button size="lg" onClick={() => navigate("/mypage")} data-testid="button-go-mypage">
                <MessageCircle className="mr-2 h-4 w-4" />
                마이페이지에서 채팅 확인하기
              </Button>
              <Button variant="ghost" size="sm" onClick={resetAll} data-testid="button-new-song">
                새 곡 만들기
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === "direct-form" && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
          <Card className="p-6">
            <h2 className="text-lg font-bold mb-1">1:1 제작 상담 신청하기</h2>
            <p className="text-sm text-muted-foreground mb-6">
              간단한 정보를 입력해 주시면, 담당 매니저가 1:1 채팅으로 연락드립니다.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">곡 제목 (가제)</label>
                <Input
                  placeholder="예: 우리의 첫 만남"
                  value={directTitle}
                  onChange={(e) => setDirectTitle(e.target.value)}
                  data-testid="input-direct-title"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">원하는 장르</label>
                <Input
                  placeholder="예: 팝 발라드, R&B"
                  value={directGenre}
                  onChange={(e) => setDirectGenre(e.target.value)}
                  data-testid="input-direct-genre"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">예상 예산</label>
                <Select value={directBudget} onValueChange={setDirectBudget}>
                  <SelectTrigger data-testid="select-direct-budget">
                    <SelectValue placeholder="예산 범위 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {budgets.map((b) => (
                      <SelectItem key={b} value={b}>{b}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">희망 일정</label>
                <Select value={directTimeline} onValueChange={setDirectTimeline}>
                  <SelectTrigger data-testid="select-direct-timeline">
                    <SelectValue placeholder="일정 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {timelines.map((t) => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium">레퍼런스 곡 (선택)</label>
              <Input
                placeholder="참고할 곡 제목이나 유튜브 링크"
                value={directReference}
                onChange={(e) => setDirectReference(e.target.value)}
                data-testid="input-direct-reference"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium">상세 설명</label>
              <Textarea
                placeholder="곡에 담고 싶은 이야기, 특별한 요청사항 등을 자유롭게 적어주세요."
                value={directDescription}
                onChange={(e) => setDirectDescription(e.target.value)}
                rows={4}
                className="resize-none"
                data-testid="input-direct-description"
              />
            </div>

            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={resetAll} data-testid="button-back-choose-direct">
                뒤로
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={directMutation.isPending}
                onClick={() => {
                  if (!user) { setShowLoginModal(true); return; }
                  directMutation.mutate();
                }}
                data-testid="button-submit-consultation"
              >
                {directMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <MessageCircle className="mr-2 h-4 w-4" />
                )}
                제작 상담 신청하기
              </Button>
            </div>
          </Card>
        </div>
      )}

      {step === "direct-done" && (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <Card className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold">상담 신청이 완료되었습니다!</h2>
            <p className="mt-2 text-muted-foreground">
              요청하신 내용이 전달되었습니다.
            </p>
            <div className="mt-5 rounded-md border bg-muted/30 p-4 text-left text-sm space-y-2">
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">1</div>
                <p className="text-muted-foreground">담당 매니저가 요청 내용을 확인하고 <span className="font-medium text-foreground">1:1 채팅</span>으로 연락드립니다</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">2</div>
                <p className="text-muted-foreground">채팅에서 원하는 곡의 방향과 예산을 상의합니다</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">3</div>
                <p className="text-muted-foreground">전문 프로듀서가 맞춤곡을 제작해 드립니다</p>
              </div>
            </div>
            <div className="flex flex-col gap-2 mt-6">
              <Button size="lg" onClick={() => navigate("/mypage")} data-testid="button-go-mypage-direct">
                <MessageCircle className="mr-2 h-4 w-4" />
                마이페이지에서 채팅 확인하기
              </Button>
              <Button variant="ghost" size="sm" onClick={resetAll} data-testid="button-new-consultation">
                다시 신청하기
              </Button>
            </div>
          </Card>
        </div>
      )}

      {showCreditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="mx-4 w-full max-w-lg p-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold">크레딧 충전</h2>
                <p className="text-sm text-muted-foreground">
                  {creditInfo && creditInfo.freeRemaining <= 0
                    ? "오늘 무료 생성 횟수를 모두 사용했습니다."
                    : "AI 곡 생성에 필요한 크레딧을 충전하세요."}
                </p>
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setShowCreditModal(false)}
                data-testid="button-close-credit-modal"
              >
                <XIcon className="h-4 w-4" />
              </Button>
            </div>

            {creditInfo && (
              <div className="mb-4 rounded-md border bg-muted/30 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">보유 크레딧</span>
                  <span className="font-bold flex items-center gap-1">
                    <Coins className="h-3.5 w-3.5 text-amber-500" />
                    {creditInfo.balance}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="text-muted-foreground">오늘 남은 무료</span>
                  <span className="font-bold">{creditInfo.freeRemaining}회</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {creditPackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`relative rounded-md border p-4 ${
                    pkg.popular ? "border-primary bg-primary/5" : ""
                  }`}
                  data-testid={`card-package-${pkg.id}`}
                >
                  {pkg.popular && (
                    <Badge variant="default" className="absolute -top-2.5 right-3 text-xs">
                      인기
                    </Badge>
                  )}
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="font-bold">{pkg.label}</h3>
                      <p className="text-sm text-muted-foreground">
                        {pkg.credits}회 생성 가능 ({pkg.perCredit})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-lg">{pkg.price}</span>
                      <Button
                        size="sm"
                        disabled={purchaseMutation.isPending}
                        onClick={() => purchaseMutation.mutate(pkg.id)}
                        data-testid={`button-purchase-${pkg.id}`}
                      >
                        {purchaseMutation.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "결제"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-4 text-xs text-muted-foreground text-center">
              테스트 모드: 결제 버튼을 누르면 자동으로 충전됩니다
            </p>
          </Card>
        </div>
      )}

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="mx-4 w-full max-w-sm p-6 text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Music className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-lg font-bold">로그인이 필요합니다</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              곡 만들기 서비스를 이용하려면 먼저 로그인해 주세요.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button
                onClick={async () => {
                  await signInWithGoogle();
                  setShowLoginModal(false);
                }}
                data-testid="button-login-modal-google"
              >
                Google로 로그인
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowLoginModal(false)}
                data-testid="button-login-modal-close"
              >
                닫기
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
