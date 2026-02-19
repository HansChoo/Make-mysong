import { useEffect } from "react";

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = "Make my Song - AI 음악 제작 플랫폼";
    };
  }, [title]);
}
