import { Link } from "wouter";
import { usePageTitle } from "@/hooks/use-page-title";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ShoppingBag, ArrowRight, Music, Mic, Headphones, Heart, Film, GraduationCap, PartyPopper } from "lucide-react";

const services = [
  {
    title: "Make my song",
    subtitle: "나만의 곡 만들기",
    description:
      "AI가 가사와 멜로디 초안을 생성하고, 전문 프로듀서와 함께 완성합니다. AI 없이 바로 전문가와 시작할 수도 있습니다.",
    href: "/make",
    icon: Sparkles,
    gradient: "from-violet-500/20 to-purple-600/20",
    iconColor: "text-violet-400",
    badge: "AI + Pro",
  },
  {
    title: "Pick my song",
    subtitle: "기성곡 마켓플레이스",
    description:
      "고품질의 기성곡을 탐색하고 바로 사용하세요. 장르, 분위기별 필터로 원하는 곡을 빠르게 찾을 수 있습니다.",
    href: "/pick",
    icon: ShoppingBag,
    gradient: "from-amber-500/20 to-orange-500/20",
    iconColor: "text-amber-400",
    badge: "Marketplace",
  },
];

const stats = [
  { label: "제작 완료 곡", value: "1,000+" },
  { label: "만족도", value: "98%" },
  { label: "전문 작곡가", value: "50+" },
  { label: "발매 플랫폼", value: "15+" },
];

export default function Home() {
  usePageTitle("Make my Song - AI 음악 제작 플랫폼");
  return (
    <div className="flex flex-col">
      <section className="relative overflow-hidden min-h-[600px] sm:min-h-[700px]">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background" />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-primary/8 hero-glow" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-violet-500/8 hero-glow" style={{ animationDelay: "2.5s" }} />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full bg-purple-400/6 hero-glow" style={{ animationDelay: "1.2s" }} />

          <svg className="absolute top-[15%] left-[8%] w-16 h-16 text-primary/15 hero-float hidden sm:block" style={{ animationDelay: "0.5s" }} viewBox="0 0 64 64" fill="none">
            <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="1.5" className="hero-pulse-ring" />
            <path d="M26 20v24l20-12z" fill="currentColor" opacity="0.6" />
          </svg>

          <svg className="absolute top-[20%] right-[10%] w-20 h-20 text-violet-400/12 hero-float-reverse hidden sm:block" viewBox="0 0 80 80" fill="none">
            <path d="M40 8C40 8 52 20 52 40C52 60 40 72 40 72C40 72 28 60 28 40C28 20 40 8 40 8Z" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 40C8 40 20 28 40 28C60 28 72 40 72 40C72 40 60 52 40 52C20 52 8 40 8 40Z" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <svg className="absolute bottom-[25%] left-[5%] w-14 h-14 text-purple-300/10 hero-float hidden sm:block" style={{ animationDelay: "1s" }} viewBox="0 0 56 56" fill="none">
            <rect x="4" y="4" width="48" height="48" rx="12" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="28" cy="28" r="10" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <svg className="absolute bottom-[20%] right-[7%] w-12 h-12 text-primary/10 hero-float-reverse hidden sm:block" style={{ animationDelay: "2s" }} viewBox="0 0 48 48" fill="none">
            <path d="M24 4L28 18H44L31 27L35 42L24 33L13 42L17 27L4 18H20L24 4Z" stroke="currentColor" strokeWidth="1.5" fill="currentColor" opacity="0.3" />
          </svg>

          <svg className="absolute top-[55%] left-[15%] w-10 h-10 text-violet-300/8 hero-float hidden lg:block" style={{ animationDelay: "3s" }} viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
          </svg>

          <svg className="absolute top-[40%] right-[18%] w-8 h-8 text-purple-400/10 hero-float-reverse hidden lg:block" style={{ animationDelay: "1.5s" }} viewBox="0 0 32 32" fill="none">
            <path d="M16 2L30 16L16 30L2 16Z" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <div className="absolute bottom-[30%] left-1/2 -translate-x-1/2 flex items-end gap-[3px] opacity-[0.08] hidden sm:flex">
            {[0.6, 0.9, 0.5, 1, 0.7, 0.85, 0.55, 0.95, 0.65, 0.8, 0.5, 0.9, 0.7, 1, 0.6, 0.85, 0.75, 0.55, 0.9, 0.65].map((h, i) => (
              <div
                key={i}
                className="w-[3px] rounded-full bg-primary hero-eq-bar"
                style={{ height: `${h * 60}px`, animationDelay: `${i * 0.08}s` }}
              />
            ))}
          </div>

          <svg className="absolute bottom-0 left-0 w-[200%] h-20 text-primary/[0.04] hero-wave-drift" viewBox="0 0 1440 80" fill="none" preserveAspectRatio="none">
            <path d="M0 40C240 10 480 70 720 40C960 10 1200 70 1440 40V80H0Z" fill="currentColor" />
          </svg>
          <svg className="absolute bottom-0 left-0 w-[200%] h-16 text-violet-400/[0.03] hero-wave-drift" style={{ animationDelay: "-4s", animationDuration: "16s" }} viewBox="0 0 1440 64" fill="none" preserveAspectRatio="none">
            <path d="M0 32C200 52 400 12 720 32C1040 52 1240 12 1440 32V64H0Z" fill="currentColor" />
          </svg>
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:py-40">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-in fade-in duration-500">
              <Badge variant="secondary" className="mb-6">
                <Music className="mr-1.5 h-3 w-3" />
                AI Music Production
              </Badge>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl animate-in fade-in slide-in-from-bottom-4 duration-700 leading-tight sm:leading-tight lg:leading-tight" style={{ animationDelay: "150ms" }}>
              누구나 만들고, 누구나 발매하는{" "}
              <span className="inline-block bg-gradient-to-r from-primary via-purple-400 to-violet-400 bg-clip-text text-transparent">
                나만의 음악
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground animate-in fade-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "300ms" }}>
              AI 기술과 전문 작곡가의 협업으로, 누구나 쉽게 나만의 곡을 만들고
              발매할 수 있는 음악 제작 플랫폼입니다.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700" style={{ animationDelay: "450ms" }}>
              <Button
                size="lg"
                data-testid="button-hero-make"
                onClick={() => {
                  document.getElementById("services-section")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Sparkles className="mr-2 h-4 w-4" />
                곡 만들기
              </Button>
              <Button
                variant="outline"
                size="lg"
                data-testid="button-hero-pick"
                asChild
              >
                <Link href="/pick">
                  마켓 둘러보기
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y bg-card/50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:grid-cols-4 sm:px-6">
          {stats.map((stat, i) => (
            <div key={stat.label} className="text-center animate-in fade-in duration-500" style={{ animationDelay: `${i * 80}ms` }}>
              <p className="text-2xl font-bold sm:text-3xl" data-testid={`text-stat-value-${i}`}>
                {stat.value}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="services-section" className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mb-12 text-center">
          <h2 className="text-2xl font-bold sm:text-3xl">두 가지 방법으로 음악을 만나보세요</h2>
          <p className="mt-3 text-muted-foreground">
            당신의 목적에 맞는 서비스를 선택하세요
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
          {services.map((svc, i) => (
            <div
              key={svc.title}
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <Link href={svc.href}>
                <Card
                  className="group relative flex h-full cursor-pointer flex-col overflow-visible p-6 hover-elevate"
                  data-testid={`card-service-${i}`}
                >
                  <div
                    className={`mb-4 flex h-12 w-12 items-center justify-center rounded-md bg-gradient-to-br ${svc.gradient}`}
                  >
                    <svc.icon className={`h-6 w-6 ${svc.iconColor}`} />
                  </div>
                  <Badge variant="outline" className="mb-3 w-fit text-xs">
                    {svc.badge}
                  </Badge>
                  <h3 className="text-lg font-bold">{svc.title}</h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">{svc.subtitle}</p>
                  <p className="mt-3 flex-1 text-sm text-muted-foreground leading-relaxed">
                    {svc.description}
                  </p>
                  <div className="mt-4 flex items-center gap-1 text-sm font-medium text-primary">
                    시작하기
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Card>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-12 text-center">
            <h2 className="text-2xl font-bold sm:text-3xl">이런 분들이 이용하고 있어요</h2>
            <p className="mt-3 text-muted-foreground">다양한 목적에 맞는 곡을 만들어 드립니다</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-w-5xl mx-auto">
            {[
              { icon: Heart, title: "프로포즈 / 기념일", desc: "사랑하는 사람에게 세상에 하나뿐인 곡을 선물하세요", color: "text-red-400" },
              { icon: Film, title: "유튜브 / 콘텐츠", desc: "영상에 딱 맞는 오리지널 배경음악이 필요할 때", color: "text-blue-400" },
              { icon: PartyPopper, title: "축하 / 이벤트", desc: "생일, 결혼식, 돌잔치에 특별한 축하곡을", color: "text-amber-400" },
              { icon: GraduationCap, title: "앨범 / 데뷔", desc: "나만의 음원을 만들고 주요 플랫폼에 발매하세요", color: "text-violet-400" },
            ].map((item, i) => (
              <Card
                key={item.title}
                className="p-5 text-center overflow-visible animate-in fade-in slide-in-from-bottom-4 duration-500"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <item.icon className={`mx-auto mb-3 h-8 w-8 ${item.color}`} />
                <h3 className="font-bold text-sm">{item.title}</h3>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t bg-card/30">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <h2 className="mb-12 text-center text-2xl font-bold sm:text-3xl">
            이렇게 진행됩니다
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "방법 선택",
                desc: "AI로 초안을 먼저 만들거나, 바로 전문 프로듀서에게 상담을 신청하세요.",
              },
              {
                step: "02",
                icon: Mic,
                title: "1:1 채팅 & 협업",
                desc: "담당 매니저와 1:1 채팅으로 소통하며 곡을 함께 완성해 나갑니다.",
              },
              {
                step: "03",
                icon: Headphones,
                title: "완성 & 발매",
                desc: "완성된 곡을 다운로드하고, 멜론/스포티파이 등 주요 플랫폼에 자동 발매하세요.",
              },
            ].map((item, i) => (
              <div
                key={item.step}
                className="text-center animate-in fade-in slide-in-from-bottom-4 duration-500"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <item.icon className="h-6 w-6 text-primary" />
                </div>
                <span className="text-xs font-bold text-primary">STEP {item.step}</span>
                <h3 className="mt-2 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <Music className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-sm font-semibold">Make my Song</span>
            </div>
            <p className="text-xs text-muted-foreground">
              &copy; 2025 Hema Studio. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
