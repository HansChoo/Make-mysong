import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FolderOpen, Heart, Music, Clock, Sparkles, Users, ShoppingBag } from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import type { Project, Song } from "@shared/schema";
import { Link } from "wouter";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  ai_completed: { label: "AI 완성", variant: "default" },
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

export default function MyPage() {
  usePageTitle("마이페이지 | Make my Song");

  const { data: projects = [], isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const { data: wishlistSongs = [], isLoading: wishlistLoading } = useQuery<Song[]>({
    queryKey: ["/api/wishlist/songs"],
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <h1 className="text-3xl font-bold" data-testid="text-mypage-title">마이페이지</h1>
        <p className="mt-2 text-muted-foreground">
          내 프로젝트와 위시리스트를 관리하세요
        </p>
      </div>

      <Tabs defaultValue="projects" className="animate-in fade-in duration-300">
        <TabsList className="mb-6">
          <TabsTrigger value="projects" data-testid="tab-projects">
            <FolderOpen className="mr-1.5 h-3.5 w-3.5" />
            프로젝트 ({projects.length})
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
          ) : projects.length === 0 ? (
            <Card className="p-10 text-center">
              <FolderOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">아직 프로젝트가 없습니다</p>
              <p className="mt-1 text-sm text-muted-foreground">
                AI로 곡을 만들거나 제작 상담을 신청해 보세요
              </p>
              <div className="flex justify-center gap-3 mt-4">
                <Link href="/make-ai">
                  <Button data-testid="button-start-ai">
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    AI로 만들기
                  </Button>
                </Link>
                <Link href="/make">
                  <Button variant="outline" data-testid="button-start-custom">
                    <Users className="mr-1.5 h-3.5 w-3.5" />
                    상담 신청
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              {projects.map((project, i) => {
                const status = statusMap[project.status] || { label: project.status, variant: "outline" as const };
                const ServiceIcon = serviceIcons[project.serviceType] || Music;
                return (
                  <div
                    key={project.id}
                    className="animate-in fade-in duration-300"
                    style={{ animationDelay: `${i * 50}ms` }}
                  >
                    <Card className="p-4 hover-elevate" data-testid={`card-project-${project.id}`}>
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
                            {project.mood && <span>{project.mood}</span>}
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {new Date(project.createdAt!).toLocaleDateString("ko-KR")}
                            </span>
                          </div>

                          {project.aiLyrics && (
                            <div className="mt-3">
                              <p className="text-xs font-medium text-muted-foreground mb-1">AI 생성 가사</p>
                              <div className="max-h-20 overflow-hidden rounded-md bg-muted/30 p-2 text-xs leading-relaxed whitespace-pre-wrap">
                                {project.aiLyrics.slice(0, 200)}
                                {project.aiLyrics.length > 200 && "..."}
                              </div>
                            </div>
                          )}

                          {project.aiMusicUrl && (
                            <div className="mt-3">
                              <p className="text-xs font-medium text-muted-foreground mb-1">
                                AI 생성 음악: {project.aiMusicTitle || ""}
                              </p>
                              <AudioPlayer src={project.aiMusicUrl} compact />
                            </div>
                          )}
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
