import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sparkles, RefreshCw, Music, ArrowRight, Loader2, Check, Pencil } from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const genres = [
  "팝 발라드", "K-Pop", "R&B", "힙합", "록", "EDM", "어쿠스틱", "재즈", "클래식", "인디",
];
const moods = [
  "슬픈", "밝은", "서정적인", "신나는", "몽환적인", "따뜻한", "강렬한", "차분한", "로맨틱한", "그리운",
];
const suggestedKeywords = [
  "#사랑", "#이별", "#여름", "#비", "#추억", "#봄", "#꿈", "#여행", "#밤", "#바다",
];

export default function MakeAI() {
  const [genre, setGenre] = useState("");
  const [mood, setMood] = useState("");
  const [keywords, setKeywords] = useState("");
  const [step, setStep] = useState<"input" | "lyrics" | "music" | "done">("input");
  const [generatedLyrics, setGeneratedLyrics] = useState<string[]>([]);
  const [selectedLyrics, setSelectedLyrics] = useState(0);
  const [editingLyrics, setEditingLyrics] = useState(false);
  const [editedLyrics, setEditedLyrics] = useState("");
  const [musicResults, setMusicResults] = useState<Array<{ url: string; title: string }>>([]);
  const [selectedMusic, setSelectedMusic] = useState(0);
  const { toast } = useToast();
  const [, navigate] = useLocation();
  usePageTitle("AI로 곡 만들기 | Make my Song");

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
      const lyrics = editingLyrics ? editedLyrics : generatedLyrics[selectedLyrics];
      const res = await apiRequest("POST", "/api/ai/generate-music", {
        lyrics,
        genre,
        mood,
        keywords,
      });
      return res.json();
    },
    onSuccess: (data) => {
      setMusicResults(data.results || []);
      setSelectedMusic(0);
      setStep("music");
    },
    onError: () => {
      toast({
        title: "음악 생성 실패",
        description: "SUNO API 연결을 확인해 주세요.",
        variant: "destructive",
      });
    },
  });

  const projectMutation = useMutation({
    mutationFn: async () => {
      const lyrics = editingLyrics ? editedLyrics : generatedLyrics[selectedLyrics];
      const music = musicResults[selectedMusic];
      const res = await apiRequest("POST", "/api/projects", {
        title: music?.title || `${genre} - ${mood}`,
        serviceType: "ai",
        genre,
        mood,
        keywords,
        aiLyrics: lyrics,
        aiMusicUrl: music?.url || "",
        aiMusicTitle: music?.title || "",
        status: "ai_completed",
      });
      return res.json();
    },
    onSuccess: () => {
      setStep("done");
      toast({ title: "프로젝트가 생성되었습니다!" });
    },
  });

  const addKeyword = (tag: string) => {
    const cleaned = tag.replace("#", "");
    const current = keywords.trim();
    if (current.includes(cleaned)) return;
    setKeywords(current ? `${current}, ${cleaned}` : cleaned);
  };

  const stepIndex = ["input", "lyrics", "music", "done"].indexOf(step);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Badge variant="secondary" className="mb-4">
          <Sparkles className="mr-1.5 h-3 w-3" />
          AI Music Generation
        </Badge>
        <h1 className="text-3xl font-bold">Make my song (AI)</h1>
        <p className="mt-2 text-muted-foreground">
          AI가 당신의 키워드로 가사와 멜로디를 생성합니다
        </p>
      </div>

      <div className="mb-8 flex items-center justify-center gap-2">
        {[
          { key: "input", label: "키워드 입력" },
          { key: "lyrics", label: "가사 선택" },
          { key: "music", label: "멜로디 선택" },
          { key: "done", label: "완성" },
        ].map((s, i) => {
          const si = ["input", "lyrics", "music", "done"].indexOf(s.key);
          return (
            <div key={s.key} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                  step === s.key
                    ? "bg-primary text-primary-foreground"
                    : stepIndex > si
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {stepIndex > si ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  i + 1
                )}
              </div>
              <span className="hidden text-xs font-medium sm:inline">{s.label}</span>
              {i < 3 && <div className="h-px w-6 bg-border sm:w-10" />}
            </div>
          );
        })}
      </div>

      {step === "input" && (
        <div className="animate-in fade-in duration-300">
          <Card className="p-6">
            <h2 className="text-lg font-bold mb-4">곡의 스타일을 선택하세요</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">장르</label>
                <Select value={genre} onValueChange={setGenre}>
                  <SelectTrigger data-testid="select-genre">
                    <SelectValue placeholder="장르 선택" />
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
                    <SelectValue placeholder="분위기 선택" />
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
              <label className="mb-1.5 block text-sm font-medium">소재 & 키워드</label>
              <Textarea
                placeholder="곡의 소재나 키워드를 자유롭게 입력하세요 (예: 첫사랑, 졸업식, 여름밤의 추억)"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                className="resize-none"
                rows={3}
                data-testid="input-keywords"
              />
            </div>

            <div className="mt-3">
              <p className="mb-2 text-xs text-muted-foreground">추천 키워드</p>
              <div className="flex flex-wrap gap-2">
                {suggestedKeywords.map((kw) => (
                  <Badge
                    key={kw}
                    variant="outline"
                    className="cursor-pointer text-xs"
                    onClick={() => addKeyword(kw)}
                    data-testid={`badge-keyword-${kw}`}
                  >
                    {kw}
                  </Badge>
                ))}
              </div>
            </div>

            <Button
              className="mt-6 w-full"
              size="lg"
              disabled={!genre || !mood || !keywords.trim() || lyricsGenMutation.isPending}
              onClick={() => lyricsGenMutation.mutate()}
              data-testid="button-generate-lyrics"
            >
              {lyricsGenMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  AI가 가사를 생성하고 있습니다...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  가사 생성하기
                </>
              )}
            </Button>
          </Card>
        </div>
      )}

      {step === "lyrics" && (
        <div className="animate-in fade-in duration-300">
          <Card className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4 flex-wrap">
              <h2 className="text-lg font-bold">AI가 생성한 가사</h2>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingLyrics(!editingLyrics);
                    if (!editingLyrics) {
                      setEditedLyrics(generatedLyrics[selectedLyrics]);
                    }
                  }}
                  data-testid="button-edit-lyrics"
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  {editingLyrics ? "미리보기" : "직접 수정"}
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
                className="resize-none font-mono text-sm"
                data-testid="textarea-edit-lyrics"
              />
            ) : (
              <Tabs
                value={`v${selectedLyrics}`}
                onValueChange={(v) => setSelectedLyrics(Number(v.replace("v", "")))}
              >
                <TabsList className="mb-4">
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
                  AI가 멜로디를 생성하고 있습니다... (1~2분 소요)
                </>
              ) : (
                <>
                  <Music className="mr-2 h-4 w-4" />
                  이 가사로 멜로디 생성하기
                </>
              )}
            </Button>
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
                  <ArrowRight className="mr-2 h-4 w-4" />
                )}
                전문가와 완성하기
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
            <h2 className="text-xl font-bold">프로젝트가 생성되었습니다!</h2>
            <p className="mt-2 text-muted-foreground">
              선택하신 AI 결과물이 프로젝트에 저장되었습니다.
              <br />
              마이페이지에서 진행 상황을 확인하세요.
            </p>
            <div className="flex justify-center gap-3 mt-6">
              <Button variant="outline" onClick={() => {
                setStep("input");
                setGeneratedLyrics([]);
                setMusicResults([]);
                setKeywords("");
                setGenre("");
                setMood("");
              }} data-testid="button-new-song">
                새 곡 만들기
              </Button>
              <Button onClick={() => navigate("/mypage")} data-testid="button-go-mypage">
                마이페이지로 이동
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
