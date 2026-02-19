import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sun, Moon, LogIn, LogOut, Music, Home } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const navItems = [
  { label: "Make", href: "/make" },
  { label: "Pick", href: "/pick" },
  { label: "My", href: "/mypage" },
];

export function Header() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user, loading, signInWithGoogle, signOut } = useAuth();
  const isHome = location === "/";

  return (
    <>
      {!isHome && (
        <div className="fixed top-4 left-4 z-50 flex items-center gap-1.5">
          <Link href="/">
            <Button
              size="icon"
              variant="outline"
              className="rounded-full bg-background/80 backdrop-blur-xl"
              data-testid="link-home"
            >
              <Home className="h-4 w-4" />
            </Button>
          </Link>
          <div className="flex items-center gap-1 rounded-full bg-background/80 backdrop-blur-xl border px-1 py-1">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={location === item.href ? "secondary" : "ghost"}
                  size="sm"
                  data-testid={`link-nav-${item.href.slice(1)}`}
                  className="rounded-full text-xs font-medium"
                >
                  {item.label}
                </Button>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
        {!loading && (
          user ? (
            <div className="flex items-center gap-2 rounded-full bg-background/80 backdrop-blur-xl border px-2 py-1.5">
              <Avatar className="h-7 w-7">
                <AvatarImage src={user.photoURL || undefined} alt={user.displayName || ""} />
                <AvatarFallback className="text-xs">
                  {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium sm:inline" data-testid="text-user-name">
                {user.displayName || user.email}
              </span>
              <Button
                size="icon"
                variant="ghost"
                onClick={signOut}
                data-testid="button-sign-out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={signInWithGoogle}
              data-testid="button-sign-in"
              className="rounded-full bg-background/80 backdrop-blur-xl"
            >
              <LogIn className="mr-1.5 h-3.5 w-3.5" />
              로그인
            </Button>
          )
        )}
        <Button
          size="icon"
          variant="outline"
          onClick={toggleTheme}
          data-testid="button-theme-toggle"
          className="rounded-full bg-background/80 backdrop-blur-xl"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>
    </>
  );
}
