import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LayoutDashboard, FolderOpen, Music, CreditCard,
  LogIn, LogOut, Send, MessageCircle, Plus, Pencil,
  Trash2, Loader2, X as XIcon, Eye, Search,
  ChevronDown, ChevronUp, Users, TrendingUp,
  ArrowUpRight, ArrowDownRight, Check,
} from "lucide-react";
import type { Project, Song, ChatMessage, Credits, CreditTransaction } from "@shared/schema";

function AdminLogin({ onLogin }: { onLogin: () => void }) {
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
        credentials: "include",
      });
      if (res.ok) {
        onLogin();
      } else {
        toast({ title: "비밀번호가 올바르지 않습니다", variant: "destructive" });
      }
    } catch {
      toast({ title: "로그인 실패", variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm p-8">
        <div className="text-center mb-6">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Music className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-xl font-bold">관리자 로그인</h1>
          <p className="text-sm text-muted-foreground mt-1">Make my Song 관리 콘솔</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }}>
          <Input
            type="password"
            placeholder="관리자 비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            data-testid="input-admin-password"
          />
          <Button className="w-full mt-4" disabled={loading || !password} data-testid="button-admin-login">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogIn className="mr-2 h-4 w-4" />}
            로그인
          </Button>
        </form>
      </Card>
    </div>
  );
}

function DashboardTab() {
  const { data, isLoading } = useQuery<{
    stats: { totalProjects: number; activeChats: number; totalSongs: number; totalCredits: number };
    recentProjects: Project[];
    recentTransactions: CreditTransaction[];
  }>({
    queryKey: ["/api/admin/dashboard"],
  });

  if (isLoading) return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!data) return null;

  const { stats, recentProjects, recentTransactions } = data;
  const statCards = [
    { label: "전체 프로젝트", value: stats.totalProjects, icon: FolderOpen, color: "text-blue-500" },
    { label: "진행 중 채팅", value: stats.activeChats, icon: MessageCircle, color: "text-green-500" },
    { label: "마켓 곡 수", value: stats.totalSongs, icon: Music, color: "text-violet-500" },
    { label: "총 크레딧 잔액", value: stats.totalCredits, icon: CreditCard, color: "text-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">{s.label}</p>
              <s.icon className={`h-5 w-5 ${s.color} shrink-0`} />
            </div>
            <p className="mt-2 text-3xl font-bold" data-testid={`text-stat-${s.label}`}>{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <FolderOpen className="h-4 w-4" />
            최근 프로젝트
          </h3>
          <div className="space-y-3">
            {recentProjects.length === 0 && <p className="text-sm text-muted-foreground">프로젝트가 없습니다</p>}
            {recentProjects.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{p.title}</p>
                  <p className="text-xs text-muted-foreground">{p.userId?.slice(0, 12)}... · {new Date(p.createdAt).toLocaleDateString("ko-KR")}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={p.serviceType === "ai" ? "default" : "secondary"}>
                    {p.serviceType === "ai" ? "AI" : "상담"}
                  </Badge>
                  <Badge variant={p.chatStatus === "open" ? "default" : "outline"}>
                    {p.chatStatus === "open" ? "진행중" : "종료"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            최근 크레딧 거래
          </h3>
          <div className="space-y-3">
            {recentTransactions.length === 0 && <p className="text-sm text-muted-foreground">거래 내역이 없습니다</p>}
            {recentTransactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{t.description}</p>
                  <p className="text-xs text-muted-foreground">{t.userId?.slice(0, 12)}... · {new Date(t.createdAt).toLocaleDateString("ko-KR")}</p>
                </div>
                <Badge variant={t.amount > 0 ? "default" : "outline"} className="shrink-0">
                  {t.amount > 0 ? <ArrowUpRight className="mr-1 h-3 w-3" /> : <ArrowDownRight className="mr-1 h-3 w-3" />}
                  {t.amount > 0 ? "+" : ""}{t.amount}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ProjectsTab() {
  const { data: projects = [], isLoading } = useQuery<Project[]>({ queryKey: ["/api/admin/projects"] });
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "closed">("all");
  const [searchQ, setSearchQ] = useState("");
  const { toast } = useToast();

  const { data: messages = [] } = useQuery<ChatMessage[]>({
    queryKey: ["/api/admin/chat", selectedProject?.id],
    enabled: !!selectedProject,
    refetchInterval: selectedProject ? 5000 : false,
  });

  const toggleStatus = useMutation({
    mutationFn: async ({ id, chatStatus }: { id: number; chatStatus: string }) =>
      apiRequest("PATCH", `/api/admin/projects/${id}/chat-status`, { chatStatus }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
      toast({ title: "상태가 변경되었습니다" });
    },
  });

  const sendMessage = useMutation({
    mutationFn: async () => {
      if (!selectedProject || !chatInput.trim()) return;
      return apiRequest("POST", `/api/admin/chat/${selectedProject.id}`, { content: chatInput.trim() });
    },
    onSuccess: () => {
      setChatInput("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/chat", selectedProject?.id] });
    },
  });

  const filtered = projects.filter((p) => {
    if (filter === "open" && p.chatStatus !== "open") return false;
    if (filter === "closed" && p.chatStatus !== "closed") return false;
    if (searchQ && !p.title.toLowerCase().includes(searchQ.toLowerCase()) && !p.userId.includes(searchQ)) return false;
    return true;
  });

  if (selectedProject) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => setSelectedProject(null)} data-testid="button-back-projects">
            <XIcon className="mr-1 h-3.5 w-3.5" /> 목록으로
          </Button>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold truncate">{selectedProject.title}</h3>
            <p className="text-xs text-muted-foreground">
              {selectedProject.serviceType === "ai" ? "AI 제작" : "1:1 상담"} · {selectedProject.userId?.slice(0, 16)}...
            </p>
          </div>
          <Badge variant={selectedProject.chatStatus === "open" ? "default" : "outline"}>
            {selectedProject.chatStatus === "open" ? "진행중" : "종료"}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleStatus.mutate({
              id: selectedProject.id,
              chatStatus: selectedProject.chatStatus === "open" ? "closed" : "open"
            })}
            data-testid="button-toggle-chat-status"
          >
            {selectedProject.chatStatus === "open" ? "채팅 종료" : "채팅 재개"}
          </Button>
        </div>

        {selectedProject.aiLyrics && (
          <Card className="p-4">
            <p className="text-xs font-bold text-muted-foreground mb-2">AI 생성 가사</p>
            <p className="text-sm whitespace-pre-wrap">{selectedProject.aiLyrics}</p>
          </Card>
        )}

        <Card className="p-4">
          <div className="h-80 overflow-y-auto space-y-3 mb-4" data-testid="admin-chat-messages">
            {messages.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">메시지가 없습니다</p>}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.sender === "admin" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${
                  m.sender === "admin" ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}>
                  <p className="text-xs opacity-70 mb-0.5">{m.sender === "admin" ? "관리자" : "고객"}</p>
                  <p>{m.content}</p>
                </div>
              </div>
            ))}
          </div>
          {selectedProject.chatStatus === "open" && (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); sendMessage.mutate(); }}>
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="관리자 메시지 입력..."
                data-testid="input-admin-chat"
              />
              <Button disabled={!chatInput.trim() || sendMessage.isPending} data-testid="button-admin-send">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="프로젝트 또는 사용자 검색..."
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            data-testid="input-search-projects"
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
          <SelectTrigger className="w-32" data-testid="select-project-filter">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체</SelectItem>
            <SelectItem value="open">진행중</SelectItem>
            <SelectItem value="closed">종료</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground">프로젝트가 없습니다</Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <Card
              key={p.id}
              className="p-4 cursor-pointer hover-elevate overflow-visible"
              onClick={() => setSelectedProject(p)}
              data-testid={`card-project-${p.id}`}
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium truncate">{p.title}</p>
                    <Badge variant={p.serviceType === "ai" ? "default" : "secondary"}>
                      {p.serviceType === "ai" ? "AI" : "상담"}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    사용자: {p.userId?.slice(0, 20)}... · {new Date(p.createdAt).toLocaleDateString("ko-KR")}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={p.chatStatus === "open" ? "default" : "outline"}>
                    {p.chatStatus === "open" ? "진행중" : "종료"}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStatus.mutate({ id: p.id, chatStatus: p.chatStatus === "open" ? "closed" : "open" });
                    }}
                    data-testid={`button-toggle-${p.id}`}
                  >
                    {p.chatStatus === "open" ? <XIcon className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function SongsTab() {
  const { data: songsList = [], isLoading } = useQuery<Song[]>({ queryKey: ["/api/admin/songs"] });
  const [editSong, setEditSong] = useState<Partial<Song> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { toast } = useToast();

  const saveSong = useMutation({
    mutationFn: async () => {
      if (!editSong) return;
      if (isNew) {
        return apiRequest("POST", "/api/admin/songs", editSong);
      } else {
        return apiRequest("PATCH", `/api/admin/songs/${editSong.id}`, editSong);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/songs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
      setEditSong(null);
      toast({ title: isNew ? "곡이 추가되었습니다" : "곡이 수정되었습니다" });
    },
    onError: () => toast({ title: "저장 실패", variant: "destructive" }),
  });

  const deleteSong = useMutation({
    mutationFn: async (id: number) => apiRequest("DELETE", `/api/admin/songs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/songs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
      toast({ title: "곡이 삭제되었습니다" });
    },
  });

  const openNew = () => {
    setIsNew(true);
    setEditSong({ title: "", artist: "", genre: "", mood: "", bpm: undefined, musicalKey: "", lyrics: "", audioUrl: "", imageUrl: "", duration: "", price: "", featured: false });
  };

  const openEdit = (song: Song) => {
    setIsNew(false);
    setEditSong({ ...song });
  };

  if (editSong) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => setEditSong(null)}>
            <XIcon className="mr-1 h-3.5 w-3.5" /> 취소
          </Button>
          <h3 className="font-bold">{isNew ? "새 곡 추가" : "곡 수정"}</h3>
        </div>
        <Card className="p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm font-medium mb-1.5 block">곡 제목 *</label>
              <Input value={editSong.title || ""} onChange={(e) => setEditSong({ ...editSong, title: e.target.value })} data-testid="input-song-title" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">아티스트 *</label>
              <Input value={editSong.artist || ""} onChange={(e) => setEditSong({ ...editSong, artist: e.target.value })} data-testid="input-song-artist" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">장르 *</label>
              <Input value={editSong.genre || ""} onChange={(e) => setEditSong({ ...editSong, genre: e.target.value })} data-testid="input-song-genre" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">분위기 *</label>
              <Input value={editSong.mood || ""} onChange={(e) => setEditSong({ ...editSong, mood: e.target.value })} data-testid="input-song-mood" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">BPM</label>
              <Input type="number" value={editSong.bpm ?? ""} onChange={(e) => setEditSong({ ...editSong, bpm: e.target.value ? Number(e.target.value) : undefined })} data-testid="input-song-bpm" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">키</label>
              <Input value={editSong.musicalKey || ""} onChange={(e) => setEditSong({ ...editSong, musicalKey: e.target.value })} data-testid="input-song-key" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">가격</label>
              <Input value={editSong.price || ""} onChange={(e) => setEditSong({ ...editSong, price: e.target.value })} placeholder="예: 300,000원" data-testid="input-song-price" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">재생 시간</label>
              <Input value={editSong.duration || ""} onChange={(e) => setEditSong({ ...editSong, duration: e.target.value })} placeholder="예: 3:24" data-testid="input-song-duration" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block">오디오 URL</label>
              <Input value={editSong.audioUrl || ""} onChange={(e) => setEditSong({ ...editSong, audioUrl: e.target.value })} data-testid="input-song-audio" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block">이미지 URL</label>
              <Input value={editSong.imageUrl || ""} onChange={(e) => setEditSong({ ...editSong, imageUrl: e.target.value })} data-testid="input-song-image" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium mb-1.5 block">가사</label>
              <Textarea value={editSong.lyrics || ""} onChange={(e) => setEditSong({ ...editSong, lyrics: e.target.value })} rows={6} data-testid="input-song-lyrics" />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap pt-2">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={editSong.featured || false}
                onChange={(e) => setEditSong({ ...editSong, featured: e.target.checked })}
                className="rounded"
              />
              추천곡으로 설정
            </label>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditSong(null)}>취소</Button>
              <Button
                onClick={() => saveSong.mutate()}
                disabled={!editSong.title || !editSong.artist || !editSong.genre || !editSong.mood || saveSong.isPending}
                data-testid="button-save-song"
              >
                {saveSong.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                {isNew ? "추가" : "저장"}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">총 {songsList.length}곡</p>
        <Button onClick={openNew} data-testid="button-add-song">
          <Plus className="mr-2 h-4 w-4" /> 새 곡 추가
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : songsList.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground">등록된 곡이 없습니다</Card>
      ) : (
        <div className="space-y-2">
          {songsList.map((song) => (
            <Card key={song.id} className="p-4 overflow-visible" data-testid={`card-song-${song.id}`}>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium truncate">{song.title}</p>
                    {song.featured && <Badge>추천</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {song.artist} · {song.genre} · {song.mood}
                    {song.price ? ` · ${song.price}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(song)} data-testid={`button-edit-song-${song.id}`}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => { if (confirm("정말 삭제하시겠습니까?")) deleteSong.mutate(song.id); }}
                    data-testid={`button-delete-song-${song.id}`}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function CreditsTab() {
  const { data: creditsList = [], isLoading: creditsLoading } = useQuery<Credits[]>({ queryKey: ["/api/admin/credits"] });
  const { data: transactions = [], isLoading: txLoading } = useQuery<CreditTransaction[]>({ queryKey: ["/api/admin/transactions"] });
  const [adjustModal, setAdjustModal] = useState<{ userId: string; balance: number } | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustDesc, setAdjustDesc] = useState("");
  const { toast } = useToast();

  const adjustMutation = useMutation({
    mutationFn: async () => {
      if (!adjustModal) return;
      return apiRequest("POST", "/api/admin/credits/adjust", {
        userId: adjustModal.userId,
        amount: Number(adjustAmount),
        description: adjustDesc || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/credits"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/dashboard"] });
      setAdjustModal(null);
      setAdjustAmount("");
      setAdjustDesc("");
      toast({ title: "크레딧이 조정되었습니다" });
    },
    onError: () => toast({ title: "조정 실패", variant: "destructive" }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <Users className="h-4 w-4" />
          사용자 크레딧 잔액
        </h3>
        {creditsLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : creditsList.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">크레딧 데이터가 없습니다</Card>
        ) : (
          <div className="space-y-2">
            {creditsList.map((c) => (
              <Card key={c.id} className="p-4 overflow-visible" data-testid={`card-credit-${c.id}`}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-mono truncate">{c.userId}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="secondary" className="text-sm font-bold">{c.balance} 크레딧</Badge>
                    <Button variant="outline" size="sm" onClick={() => setAdjustModal({ userId: c.userId, balance: c.balance })} data-testid={`button-adjust-${c.id}`}>
                      조정
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div>
        <h3 className="font-bold mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4" />
          최근 거래 내역
        </h3>
        {txLoading ? (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : transactions.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">거래 내역이 없습니다</Card>
        ) : (
          <div className="space-y-2">
            {transactions.slice(0, 50).map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm truncate">{t.description}</p>
                  <p className="text-xs text-muted-foreground">{t.userId?.slice(0, 16)}... · {new Date(t.createdAt).toLocaleDateString("ko-KR")} {new Date(t.createdAt).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
                <Badge variant={t.amount > 0 ? "default" : "outline"} className="shrink-0">
                  {t.amount > 0 ? "+" : ""}{t.amount}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </div>

      {adjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <Card className="mx-4 w-full max-w-sm p-6 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold mb-1">크레딧 조정</h3>
            <p className="text-sm text-muted-foreground mb-4">
              사용자: {adjustModal.userId.slice(0, 20)}...
              <br />현재 잔액: {adjustModal.balance} 크레딧
            </p>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-1.5 block">조정 수량 (+ 추가 / - 차감)</label>
                <Input
                  type="number"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="예: 10 또는 -5"
                  data-testid="input-adjust-amount"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">사유 (선택)</label>
                <Input
                  value={adjustDesc}
                  onChange={(e) => setAdjustDesc(e.target.value)}
                  placeholder="예: 이벤트 지급"
                  data-testid="input-adjust-desc"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => { setAdjustModal(null); setAdjustAmount(""); setAdjustDesc(""); }}>
                취소
              </Button>
              <Button
                className="flex-1"
                disabled={!adjustAmount || Number(adjustAmount) === 0 || adjustMutation.isPending}
                onClick={() => adjustMutation.mutate()}
                data-testid="button-confirm-adjust"
              >
                {adjustMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                조정 적용
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  const { isLoading: authLoading } = useQuery({
    queryKey: ["admin-auth-check"],
    queryFn: async () => {
      const res = await fetch("/api/admin/me", { credentials: "include" });
      if (res.ok) {
        setAuthed(true);
        return true;
      }
      setAuthed(false);
      return false;
    },
    retry: false,
  });

  if (authLoading || authed === null) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  if (!authed) {
    return <AdminLogin onLogin={() => setAuthed(true)} />;
  }

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
    setAuthed(false);
    queryClient.clear();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Music className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <span className="text-sm font-bold">Make my Song</span>
              <Badge variant="outline" className="ml-2 text-[10px]">Admin</Badge>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-admin-logout">
            <LogOut className="mr-2 h-4 w-4" />
            로그아웃
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Tabs defaultValue="dashboard">
          <TabsList className="mb-6 w-full justify-start overflow-x-auto" data-testid="admin-tabs">
            <TabsTrigger value="dashboard" className="gap-1.5" data-testid="tab-dashboard">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">대시보드</span>
            </TabsTrigger>
            <TabsTrigger value="projects" className="gap-1.5" data-testid="tab-projects">
              <FolderOpen className="h-4 w-4" />
              <span className="hidden sm:inline">프로젝트</span>
            </TabsTrigger>
            <TabsTrigger value="songs" className="gap-1.5" data-testid="tab-songs">
              <Music className="h-4 w-4" />
              <span className="hidden sm:inline">마켓 곡 관리</span>
            </TabsTrigger>
            <TabsTrigger value="credits" className="gap-1.5" data-testid="tab-credits">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">크레딧</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard"><DashboardTab /></TabsContent>
          <TabsContent value="projects"><ProjectsTab /></TabsContent>
          <TabsContent value="songs"><SongsTab /></TabsContent>
          <TabsContent value="credits"><CreditsTab /></TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
