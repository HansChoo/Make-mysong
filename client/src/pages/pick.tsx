import { useState } from "react";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingBag, Search, Heart, MessageCircle, Loader2, Music, LogIn } from "lucide-react";
import { AudioPlayer } from "@/components/audio-player";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import type { Song } from "@shared/schema";

const genreFilters = ["전체", "팝 발라드", "K-Pop", "R&B", "힙합", "록", "EDM", "어쿠스틱", "인디"];
const moodFilters = ["전체", "슬픈", "밝은", "서정적인", "신나는", "따뜻한", "차분한", "로맨틱한", "몽환적인", "강렬한"];

export default function Pick() {
  const { userId, user, signInWithGoogle } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState("전체");
  const [moodFilter, setMoodFilter] = useState("전체");
  const [selectedSong, setSelectedSong] = useState<Song | null>(null);
  const { toast } = useToast();
  usePageTitle("기성곡 마켓플레이스 | Make my Song");

  const { data: songs = [], isLoading } = useQuery<Song[]>({
    queryKey: ["/api/songs"],
  });

  const { data: wishlistData = [] } = useQuery<Array<{ songId: number }>>({
    queryKey: ["/api/wishlist", `?userId=${userId}`],
  });

  const wishlistIds = new Set(wishlistData.map((w) => w.songId));

  const wishlistMutation = useMutation({
    mutationFn: async (songId: number) => {
      if (wishlistIds.has(songId)) {
        await apiRequest("DELETE", `/api/wishlist/${songId}?userId=${userId}`);
      } else {
        await apiRequest("POST", "/api/wishlist", { userId, songId });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  const [, navigate] = useLocation();

  const inquiryMutation = useMutation({
    mutationFn: async (song: Song) => {
      const res = await apiRequest("POST", "/api/projects", {
        userId,
        title: `구매 문의: ${song.title}`,
        serviceType: "pick",
        genre: song.genre,
        mood: song.mood,
        notes: `곡 ID: ${song.id}\n곡명: ${song.title}\n아티스트: ${song.artist}`,
        status: "inquiry",
        chatStatus: "open",
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({ title: "구매 문의가 접수되었습니다!", description: "마이페이지 채팅에서 확인하세요." });
      navigate("/mypage");
    },
  });

  const filtered = songs.filter((s) => {
    const matchSearch =
      !search.trim() ||
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.artist.toLowerCase().includes(search.toLowerCase());
    const matchGenre = genreFilter === "전체" || s.genre === genreFilter;
    const matchMood = moodFilter === "전체" || s.mood === moodFilter;
    return matchSearch && matchGenre && matchMood;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Badge variant="secondary" className="mb-4">
          <ShoppingBag className="mr-1.5 h-3 w-3" />
          Song Marketplace
        </Badge>
        <h1 className="text-3xl font-bold">Pick my song</h1>
        <p className="mt-2 text-muted-foreground">
          고품질 기성곡을 탐색하고 바로 사용하세요
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="곡 제목이나 아티스트 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            data-testid="input-search-songs"
          />
        </div>
        <div className="flex gap-2">
          <Select value={genreFilter} onValueChange={setGenreFilter}>
            <SelectTrigger className="w-[140px]" data-testid="select-genre-filter">
              <SelectValue placeholder="장르" />
            </SelectTrigger>
            <SelectContent>
              {genreFilters.map((g) => (
                <SelectItem key={g} value={g}>{g}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={moodFilter} onValueChange={setMoodFilter}>
            <SelectTrigger className="w-[140px]" data-testid="select-mood-filter">
              <SelectValue placeholder="분위기" />
            </SelectTrigger>
            <SelectContent>
              {moodFilters.map((m) => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-40 w-full rounded-md mb-3" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <ShoppingBag className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-muted-foreground">검색 결과가 없습니다</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((song, i) => (
            <div
              key={song.id}
              className="animate-in fade-in duration-300"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <Card
                className={`overflow-visible cursor-pointer hover-elevate ${
                  selectedSong?.id === song.id ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => setSelectedSong(selectedSong?.id === song.id ? null : song)}
                data-testid={`card-song-${song.id}`}
              >
                <div className="p-4">
                  <div className="relative mb-3 aspect-square overflow-hidden rounded-md bg-gradient-to-br from-primary/20 to-purple-500/20">
                    {song.imageUrl ? (
                      <img
                        src={song.imageUrl}
                        alt={song.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Music className="h-12 w-12 text-primary/30" />
                      </div>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className={`absolute right-2 top-2 h-8 w-8 rounded-full bg-background/80 backdrop-blur-sm ${
                        wishlistIds.has(song.id) ? "text-red-500" : ""
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        wishlistMutation.mutate(song.id);
                      }}
                      data-testid={`button-wishlist-${song.id}`}
                    >
                      <Heart
                        className={`h-4 w-4 ${wishlistIds.has(song.id) ? "fill-current" : ""}`}
                      />
                    </Button>
                  </div>

                  <h3 className="font-bold truncate" data-testid={`text-song-title-${song.id}`}>
                    {song.title}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate">{song.artist}</p>

                  <div className="mt-2 flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="text-xs">{song.genre}</Badge>
                      <Badge variant="outline" className="text-xs">{song.mood}</Badge>
                      {song.bpm && (
                        <Badge variant="outline" className="text-xs">{song.bpm} BPM</Badge>
                      )}
                    </div>
                    {song.price && (
                      <span className="text-sm font-bold text-primary" data-testid={`text-price-${song.id}`}>
                        {song.price}
                      </span>
                    )}
                  </div>

                  {selectedSong?.id === song.id && (
                    <div className="mt-3 border-t pt-3 animate-in fade-in duration-200">
                      {song.musicalKey && (
                        <p className="text-xs text-muted-foreground mb-2">
                          Key: {song.musicalKey} {song.duration && `| ${song.duration}`}
                        </p>
                      )}
                      {song.lyrics && (
                        <div className="mb-3 max-h-32 overflow-y-auto rounded-md bg-muted/30 p-3 text-xs leading-relaxed whitespace-pre-wrap">
                          {song.lyrics}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          className="flex-1"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!user) { setShowLoginModal(true); return; }
                            inquiryMutation.mutate(song);
                          }}
                          disabled={inquiryMutation.isPending}
                          data-testid={`button-inquiry-${song.id}`}
                        >
                          {inquiryMutation.isPending ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          구매 문의
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          ))}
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
              구매 문의를 위해 먼저 로그인해 주세요.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button
                onClick={async () => {
                  await signInWithGoogle();
                  setShowLoginModal(false);
                }}
                data-testid="button-pick-login-google"
              >
                <LogIn className="mr-1.5 h-3.5 w-3.5" />
                Google로 로그인
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowLoginModal(false)}
                data-testid="button-pick-login-close"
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

