import { useState, useEffect, useRef } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  FolderOpen, Heart, Music, Clock, Sparkles, Users, ShoppingBag,
  MessageCircle, Send, ArrowLeft, X as XIcon, LogIn,
} from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import type { Project, Song, ChatMessage } from "@shared/schema";
import { Link } from "wouter";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  ai_completed: { label: "AI 초안 완성", variant: "default" },
  consultation: { label: "상담 대기", variant: "secondary" },
  inquiry: { label: "문의 접수", variant: "secondary" },
  in_progress: { label: "제작 중", variant: "default" },
  completed: { label: "완료", variant: "outline" },
  cancelled: { label: "취소", variant: "destructive" },
};

const serviceIcons: Record<string, typeof Sparkles> = {
  ai: Sparkles,
  custom: Users,
  pick: ShoppingBag,
};

function ChatRoom({ project, onBack }: { project: Project; onBack: () => void }) {
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const isClosed = project.chatStatus === "closed";

  const { data: messages = [], isLoading } = useQuery<ChatMessage[]>({
    queryKey: ["/api/chat", project.id],
    refetchInterval: 5000,
  });

  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", `/api/chat/${project.id}`, {
        sender: "user",
        content,
      });
      return res.json();
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/chat", project.id] });
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed || isClosed) return;
    sendMutation.mutate(trimmed);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[400px] animate-in fade-in duration-300">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <Button size="icon" variant="ghost" onClick={onBack} data-testid="button-chat-back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold truncate" data-testid="text-chat-title">{project.title}</h2>
          <div className="flex items-center gap-2">
            <Badge variant={isClosed ? "outline" : "default"} className="text-xs">
              {isClosed ? "종료된 채팅" : "진행 중"}
            </Badge>
          </div>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-2/3" />
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-12">
              <MessageCircle className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">
                아직 메시지가 없습니다.
                <br />
                담당 매니저가 곧 연락드리겠습니다.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                data-testid={`chat-message-${msg.id}`}
              >
                <div
                  className={`max-w-[75%] rounded-md px-3 py-2 text-sm ${
                    msg.sender === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                  <p className={`mt-1 text-xs ${
                    msg.sender === "user" ? "text-primary-foreground/60" : "text-muted-foreground"
                  }`}>
                    {new Date(msg.createdAt!).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>

        {!isClosed && (
          <div className="border-t p-3">
            <div className="flex gap-2">
              <Input
                placeholder="메시지를 입력하세요..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
                data-testid="input-chat-message"
              />
              <Button
                size="icon"
                disabled={!message.trim() || sendMutation.isPending}
                onClick={handleSend}
                data-testid="button-send-message"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {isClosed && (
          <div className="border-t p-3 text-center">
            <p className="text-xs text-muted-foreground">이 채팅은 종료되었습니다</p>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function MyPage() {
  const { userId, user, signInWithGoogle } = useAuth();
  usePageTitle("마이페이지 | Make my Song");
  const [activeChat, setActiveChat] = useState<Project | null>(null);

  const { data: projects = [], isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects", `?userId=${userId}`],
    enabled: !!user,
  });

  const { data: wishlistSongs = [], isLoading: wishlistLoading } = useQuery<Song[]>({
    queryKey: ["/api/wishlist/songs", `?userId=${userId}`],
    enabled: !!user,
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
          <Music className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-2xl font-bold" data-testid="text-mypage-login-title">마이페이지</h1>
        <p className="mt-3 text-muted-foreground">
          로그인하면 내 프로젝트 채팅과 위시리스트를 관리할 수 있습니다.
        </p>
        <Button size="lg" className="mt-6" onClick={signInWithGoogle} data-testid="button-mypage-login">
          <LogIn className="mr-2 h-4 w-4" />
          Google로 로그인
        </Button>
        <div className="mt-8 grid gap-3 text-left">
          <div className="rounded-md border bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <MessageCircle className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-sm font-medium">1:1 전담 채팅</p>
                <p className="text-xs text-muted-foreground">담당 매니저와 실시간으로 소통하세요</p>
              </div>
            </div>
          </div>
          <div className="rounded-md border bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-sm font-medium">AI 곡 생성 내역</p>
                <p className="text-xs text-muted-foreground">생성한 가사와 멜로디를 다시 확인하세요</p>
              </div>
            </div>
          </div>
          <div className="rounded-md border bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <Heart className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="text-sm font-medium">위시리스트</p>
                <p className="text-xs text-muted-foreground">관심 있는 기성곡을 모아보세요</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const openProjects = projects.filter((p) => p.chatStatus !== "closed");
  const closedProjects = projects.filter((p) => p.chatStatus === "closed");

  if (activeChat) {
    const fresh = projects.find((p) => p.id === activeChat.id) || activeChat;
    return (
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <ChatRoom project={fresh} onBack={() => setActiveChat(null)} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h1 className="text-3xl font-bold" data-testid="text-mypage-title">마이페이지</h1>
        <p className="mt-2 text-muted-foreground">
          내 프로젝트 채팅과 위시리스트를 관리하세요
        </p>
      </div>

      <Tabs defaultValue="projects" className="animate-in fade-in duration-300">
        <TabsList className="mb-6">
          <TabsTrigger value="projects" data-testid="tab-projects">
            <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
            진행 중 ({openProjects.length})
          </TabsTrigger>
          <TabsTrigger value="closed" data-testid="tab-closed">
            <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
            종료 ({closedProjects.length})
          </TabsTrigger>
          <TabsTrigger value="wishlist" data-testid="tab-wishlist">
            <Heart className="mr-1.5 h-3.5 w-3.5" />
            위시리스트 ({wishlistSongs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="projects">
          {projectsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-5 w-1/3 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </Card>
              ))}
            </div>
          ) : openProjects.length === 0 ? (
            <Card className="p-10 text-center">
              <MessageCircle className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">진행 중인 프로젝트가 없습니다</p>
              <p className="mt-1 text-sm text-muted-foreground">
                곡을 만들거나 기성곡을 구매하면 1:1 채팅이 개설됩니다
              </p>
              <div className="flex justify-center gap-3 mt-4">
                <Link href="/make">
                  <Button data-testid="button-start-make">
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    곡 만들기
                  </Button>
                </Link>
                <Link href="/pick">
                  <Button variant="outline" data-testid="button-browse-pick">
                    <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
                    기성곡 둘러보기
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {openProjects.map((project, i) => {
                const status = statusMap[project.status] || { label: project.status, variant: "outline" as const };
                const ServiceIcon = serviceIcons[project.serviceType] || Music;
                return (
                  <div
                    key={project.id}
                    className="animate-in fade-in duration-300"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <Card
                      className="p-4 cursor-pointer hover-elevate"
                      onClick={() => setActiveChat(project)}
                      data-testid={`card-project-${project.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
                          <ServiceIcon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold truncate" data-testid={`text-project-title-${project.id}`}>
                              {project.title}
                            </h3>
                            <Badge variant={status.variant} className="text-xs">
                              {status.label}
                            </Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                            {project.genre && (
                              <span className="flex items-center gap-1">
                                <Music className="h-3 w-3" />
                                {project.genre}
                              </span>
                            )}
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(project.createdAt!).toLocaleDateString("ko-KR")}
                            </span>
                          </div>
                          <div className="mt-2 flex items-center gap-1 text-xs text-primary font-medium">
                            <MessageCircle className="h-3 w-3" />
                            1:1 채팅 열기
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="closed">
          {closedProjects.length === 0 ? (
            <Card className="p-10 text-center">
              <FolderOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">종료된 프로젝트가 없습니다</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {closedProjects.map((project, i) => {
                const status = statusMap[project.status] || { label: project.status, variant: "outline" as const };
                const ServiceIcon = serviceIcons[project.serviceType] || Music;
                return (
                  <div
                    key={project.id}
                    className="animate-in fade-in duration-300"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <Card
                      className="p-4 cursor-pointer hover-elevate opacity-70"
                      onClick={() => setActiveChat(project)}
                      data-testid={`card-closed-project-${project.id}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
                          <ServiceIcon className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold truncate">{project.title}</h3>
                            <Badge variant="outline" className="text-xs">종료</Badge>
                          </div>
                          <div className="mt-1 text-sm text-muted-foreground">
                            {new Date(project.createdAt!).toLocaleDateString("ko-KR")}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="wishlist">
          {wishlistLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="h-40 w-full rounded-md mb-3" />
                  <Skeleton className="h-4 w-3/4" />
                </Card>
              ))}
            </div>
          ) : wishlistSongs.length === 0 ? (
            <Card className="p-10 text-center">
              <Heart className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">위시리스트가 비어 있습니다</p>
              <p className="mt-1 text-sm text-muted-foreground">
                기성곡 마켓에서 마음에 드는 곡을 찾아보세요
              </p>
              <Link href="/pick">
                <Button className="mt-4" data-testid="button-browse-songs">
                  <ShoppingBag className="mr-1.5 h-3.5 w-3.5" />
                  기성곡 둘러보기
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistSongs.map((song, i) => (
                <div
                  key={song.id}
                  className="animate-in fade-in duration-300"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <Card className="p-4" data-testid={`card-wishlist-${song.id}`}>
                    <div className="mb-3 aspect-square overflow-hidden rounded-md bg-gradient-to-br from-primary/20 to-purple-500/20">
                      <div className="flex h-full items-center justify-center">
                        <Music className="h-10 w-10 text-primary/30" />
                      </div>
                    </div>
                    <h3 className="font-bold truncate">{song.title}</h3>
                    <p className="text-sm text-muted-foreground">{song.artist}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-xs">{song.genre}</Badge>
                      <Badge variant="outline" className="text-xs">{song.mood}</Badge>
                    </div>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
