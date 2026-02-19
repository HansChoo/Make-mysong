import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, MessageCircle, Loader2, Check, Music, Headphones, FileAudio } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

const budgets = ["50만원 미만", "50~100만원", "100~200만원", "200~500만원", "500만원 이상", "상담 후 결정"];
const timelines = ["1주 이내", "2주 이내", "1개월 이내", "2개월 이내", "여유있게"];

export default function Make() {
  const [submitted, setSubmitted] = useState(false);
  const [title, setTitle] = useState("");
  const [genre, setGenre] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [reference, setReference] = useState("");
  const { toast } = useToast();
  const [, navigate] = useLocation();
  usePageTitle("전문가 맞춤 제작 | Make my Song");

  const mutation = useMutation({
    mutationFn: async () => {
      const notes = `예산: ${budget}\n일정: ${timeline}\n레퍼런스: ${reference}\n상세 설명: ${description}`;
      const res = await apiRequest("POST", "/api/projects", {
        title: title || "맞춤곡 제작 상담",
        serviceType: "custom",
        genre,
        mood: "",
        keywords: "",
        notes,
        status: "consultation",
      });
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: "상담 신청이 완료되었습니다!" });
    },
    onError: () => {
      toast({ title: "상담 신청 실패", description: "다시 시도해 주세요.", variant: "destructive" });
    },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-10 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Badge variant="secondary" className="mb-4">
          <Users className="mr-1.5 h-3 w-3" />
          Professional Production
        </Badge>
        <h1 className="text-3xl font-bold">Make my song</h1>
        <p className="mt-2 text-muted-foreground">
          전문 작곡가와 1:1 상담으로 나만의 맞춤곡을 제작하세요
        </p>
      </div>

      <div className="mb-12 grid gap-6 md:grid-cols-3">
        {[
          {
            icon: Music,
            title: "작곡 & 편곡",
            desc: "장르별 전문 작곡가가 곡을 만들고, 원하는 스타일로 편곡합니다.",
          },
          {
            icon: Headphones,
            title: "녹음 & 믹싱",
            desc: "프로페셔널 스튜디오에서 녹음하고, 최고 품질로 믹싱/마스터링합니다.",
          },
          {
            icon: FileAudio,
            title: "발매 & IP",
            desc: "멜론, 스포티파이 등 주요 플랫폼에 발매하고, 저작권을 확보합니다.",
          },
        ].map((item, i) => (
          <div key={item.title} className="animate-in fade-in duration-500" style={{ animationDelay: `${i * 100}ms` }}>
            <Card className="p-5 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-blue-500/10">
                <item.icon className="h-5 w-5 text-blue-400" />
              </div>
              <h3 className="font-bold">{item.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </Card>
          </div>
        ))}
      </div>

      {!submitted ? (
        <div className="animate-in fade-in duration-300">
          <Card className="p-6">
            <h2 className="text-lg font-bold mb-1">제작 상담 신청하기</h2>
            <p className="text-sm text-muted-foreground mb-6">
              간단한 정보를 입력해 주시면, 담당자가 1:1 채팅으로 연락드립니다.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">곡 제목 (가제)</label>
                <Input
                  placeholder="예: 우리의 첫 만남"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  data-testid="input-title"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">원하는 장르</label>
                <Input
                  placeholder="예: 팝 발라드, R&B"
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  data-testid="input-genre"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">예상 예산</label>
                <Select value={budget} onValueChange={setBudget}>
                  <SelectTrigger data-testid="select-budget">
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
                <Select value={timeline} onValueChange={setTimeline}>
                  <SelectTrigger data-testid="select-timeline">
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
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                data-testid="input-reference"
              />
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-medium">상세 설명</label>
              <Textarea
                placeholder="곡에 담고 싶은 이야기, 특별한 요청사항 등을 자유롭게 적어주세요."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="resize-none"
                data-testid="input-description"
              />
            </div>

            <Button
              className="mt-6 w-full"
              size="lg"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
              data-testid="button-submit-consultation"
            >
              {mutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <MessageCircle className="mr-2 h-4 w-4" />
              )}
              제작 상담 신청하기
            </Button>
          </Card>
        </div>
      ) : (
        <div className="animate-in fade-in zoom-in-95 duration-300">
          <Card className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Check className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold">상담 신청이 완료되었습니다!</h2>
            <p className="mt-2 text-muted-foreground">
              담당자가 곧 채팅으로 연락드리겠습니다.
              <br />
              마이페이지에서 프로젝트를 확인하세요.
            </p>
            <div className="flex justify-center gap-3 mt-6">
              <Button variant="outline" onClick={() => setSubmitted(false)} data-testid="button-new-consultation">
                다시 신청하기
              </Button>
              <Button onClick={() => navigate("/mypage")} data-testid="button-go-mypage-make">
                마이페이지로 이동
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
