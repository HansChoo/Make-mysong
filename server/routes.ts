import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { GoogleGenAI } from "@google/genai";
import { insertProjectSchema, insertSongSchema } from "@shared/schema";
import crypto from "crypto";

const ai = new GoogleGenAI({
  apiKey: process.env.AI_INTEGRATIONS_GEMINI_API_KEY,
  httpOptions: {
    apiVersion: "",
    baseUrl: process.env.AI_INTEGRATIONS_GEMINI_BASE_URL,
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ── AI: Generate Lyrics ─────────────────────────────────────────
  app.post("/api/ai/generate-lyrics", async (req, res) => {
    try {
      const { genre, mood, keywords } = req.body;
      if (!genre || !mood || !keywords) {
        return res.status(400).json({ error: "genre, mood, keywords are required" });
      }

      const prompt = `당신은 한국어 작사 전문가입니다. 다음 조건에 맞는 노래 가사를 3가지 버전으로 작성해 주세요.

조건:
- 장르: ${genre}
- 분위기: ${mood}
- 키워드/소재: ${keywords}

각 버전은 1절 구조로 작성해 주세요:
- [Verse 1] (1절)
- [Pre-Chorus] (프리코러스 / 도입부)
- [Chorus] (후렴구)

각 섹션은 2~4줄로 작성합니다.
감성적이고 자연스러운 한국어 가사를 작성해 주세요.
가사는 듣는 사람의 마음을 움직일 수 있도록 감정이 잘 전달되어야 합니다.

응답 형식: JSON 배열로 3개의 가사 문자열을 반환해 주세요.
예: ["가사1", "가사2", "가사3"]
반드시 유효한 JSON 형식으로만 응답하세요.`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { maxOutputTokens: 8192 },
      });

      const text = response.text || "";
      let lyrics: string[] = [];

      try {
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          lyrics = JSON.parse(jsonMatch[0]);
        }
      } catch {
        lyrics = text.split(/\n\n---\n\n|\n\n\*\*\*\n\n/).filter(Boolean).slice(0, 3);
      }

      if (lyrics.length === 0) {
        lyrics = [text];
      }

      res.json({ lyrics });
    } catch (error) {
      console.error("Lyrics generation error:", error);
      res.status(500).json({ error: "Failed to generate lyrics" });
    }
  });

  // ── AI: Generate Music (SUNO) ───────────────────────────────────
  app.post("/api/ai/generate-music", async (req, res) => {
    try {
      const { lyrics, genre, mood, keywords } = req.body;
      if (!lyrics) {
        return res.status(400).json({ error: "lyrics are required" });
      }

      const sunoBaseUrl = process.env.SUNO_API_BASE_URL;
      const sunoApiKey = process.env.SUNO_API_KEY;

      if (!sunoBaseUrl || !sunoApiKey) {
        return res.status(500).json({ error: "SUNO API not configured" });
      }

      const style = [genre, mood].filter(Boolean).join(", ");
      const songTitle = `${mood || ""} ${genre || ""}`.trim().slice(0, 80) || "AI Generated Song";

      const generateResponse = await fetch(`${sunoBaseUrl}/api/v1/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sunoApiKey}`,
        },
        body: JSON.stringify({
          prompt: lyrics,
          style: style,
          title: songTitle,
          model: "V4",
          customMode: true,
          instrumental: false,
          callBackUrl: `https://${req.headers.host || "localhost"}/api/suno-callback`,
        }),
      });

      if (!generateResponse.ok) {
        const errText = await generateResponse.text();
        console.error("SUNO generate error:", generateResponse.status, errText);
        return res.status(500).json({ error: "음악 생성에 실패했습니다. SUNO API를 확인해 주세요." });
      }

      const generateData = await generateResponse.json();
      console.log("SUNO generate response:", JSON.stringify(generateData));

      if (generateData.code !== 200) {
        console.error("SUNO API error:", generateData.msg);
        return res.status(500).json({ error: generateData.msg || "SUNO API 오류가 발생했습니다." });
      }

      const taskId = generateData.data?.taskId;
      if (!taskId) {
        return res.status(500).json({ error: "작업 ID를 받지 못했습니다." });
      }

      console.log("SUNO task created:", taskId);

      let attempts = 0;
      const maxAttempts = 40;

      while (attempts < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 10000));
        attempts++;

        try {
          const statusResponse = await fetch(
            `${sunoBaseUrl}/api/v1/generate/record-info?taskId=${taskId}`,
            {
              headers: {
                "Authorization": `Bearer ${sunoApiKey}`,
              },
            }
          );

          if (!statusResponse.ok) {
            console.error("SUNO poll error:", statusResponse.status);
            continue;
          }

          const statusData = await statusResponse.json();
          console.log(`SUNO poll #${attempts} status:`, statusData.data?.status);

          if (statusData.code !== 200) continue;

          const taskStatus = statusData.data?.status;

          if (taskStatus === "SUCCESS" || taskStatus === "FIRST_SUCCESS") {
            const sunoData = statusData.data?.response?.sunoData;
            if (sunoData && Array.isArray(sunoData)) {
              const validItems = sunoData.filter((item: any) => item.audioUrl);

              if (validItems.length > 0) {
                const results = validItems.map((item: any) => ({
                  url: item.audioUrl || "",
                  title: item.title || songTitle,
                  id: item.id || "",
                  duration: item.duration || 0,
                  imageUrl: item.imageUrl || "",
                }));
                console.log("SUNO generation complete:", results.length, "tracks");
                return res.json({ results });
              }
            }

            if (taskStatus === "FIRST_SUCCESS") {
              console.log("First track ready, waiting for all tracks...");
            }
          }

          if (taskStatus === "FAILED") {
            const errorMsg = statusData.data?.errorMessage || "음악 생성에 실패했습니다.";
            console.error("SUNO generation failed:", errorMsg);
            return res.status(500).json({ error: errorMsg });
          }
        } catch (pollError) {
          console.error("Poll error:", pollError);
        }
      }

      return res.status(408).json({ error: "음악 생성 시간이 초과되었습니다. 다시 시도해 주세요." });

    } catch (error) {
      console.error("Music generation error:", error);
      res.status(500).json({ error: "음악 생성 중 오류가 발생했습니다." });
    }
  });

  // ── SUNO Callback (receives notifications, not used actively) ──
  app.post("/api/suno-callback", async (req, res) => {
    console.log("SUNO callback received:", JSON.stringify(req.body).slice(0, 500));
    res.status(200).json({ received: true });
  });

  // ── Projects ────────────────────────────────────────────────────
  app.get("/api/projects", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const all = await storage.getProjects(userId);
    res.json(all);
  });

  app.get("/api/projects/:id", async (req, res) => {
    const project = await storage.getProject(Number(req.params.id));
    if (!project) return res.status(404).json({ error: "Not found" });
    res.json(project);
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const parsed = insertProjectSchema.parse(req.body);
      const project = await storage.createProject(parsed);
      res.status(201).json(project);
    } catch (error) {
      console.error("Create project error:", error);
      res.status(400).json({ error: "Invalid project data" });
    }
  });

  app.patch("/api/projects/:id", async (req, res) => {
    const updated = await storage.updateProject(Number(req.params.id), req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  // ── Songs ───────────────────────────────────────────────────────
  app.get("/api/songs", async (_req, res) => {
    const all = await storage.getSongs();
    res.json(all);
  });

  app.get("/api/songs/:id", async (req, res) => {
    const song = await storage.getSong(Number(req.params.id));
    if (!song) return res.status(404).json({ error: "Not found" });
    res.json(song);
  });

  app.post("/api/songs", async (req, res) => {
    try {
      const parsed = insertSongSchema.parse(req.body);
      const song = await storage.createSong(parsed);
      res.status(201).json(song);
    } catch (error) {
      res.status(400).json({ error: "Invalid song data" });
    }
  });

  // ── Wishlist ────────────────────────────────────────────────────
  app.get("/api/wishlist", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const all = await storage.getWishlist(userId);
    res.json(all);
  });

  app.get("/api/wishlist/songs", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const songs = await storage.getWishlistSongs(userId);
    res.json(songs);
  });

  app.post("/api/wishlist", async (req, res) => {
    const { userId, songId } = req.body;
    if (!userId || !songId) return res.status(400).json({ error: "userId and songId required" });
    const item = await storage.addToWishlist(userId, songId);
    res.status(201).json(item);
  });

  app.delete("/api/wishlist/:songId", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ error: "userId required" });
    await storage.removeFromWishlist(userId, Number(req.params.songId));
    res.status(204).send();
  });

  // ── Chat Messages ──────────────────────────────────────────────
  app.get("/api/chat/:projectId", async (req, res) => {
    const messages = await storage.getChatMessages(Number(req.params.projectId));
    res.json(messages);
  });

  app.post("/api/chat/:projectId", async (req, res) => {
    const { sender, content } = req.body;
    if (!sender || !content) return res.status(400).json({ error: "sender and content required" });
    const msg = await storage.createChatMessage({
      projectId: Number(req.params.projectId),
      sender,
      content,
    });
    res.status(201).json(msg);
  });

  // ── Credits ───────────────────────────────────────────────────
  const FREE_DAILY_LIMIT = 2;

  app.get("/api/credits/:userId", async (req, res) => {
    const { userId } = req.params;
    const creditData = await storage.getOrCreateCredits(userId);
    const todayUsage = await storage.getTodayUsageCount(userId);
    const freeRemaining = Math.max(0, FREE_DAILY_LIMIT - todayUsage);
    res.json({ balance: creditData.balance, todayUsage, freeRemaining });
  });

  app.post("/api/credits/check", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const todayUsage = await storage.getTodayUsageCount(userId);
    const freeRemaining = Math.max(0, FREE_DAILY_LIMIT - todayUsage);
    const creditData = await storage.getOrCreateCredits(userId);
    const canGenerate = freeRemaining > 0 || creditData.balance > 0;
    const usesFree = freeRemaining > 0;
    res.json({ canGenerate, usesFree, freeRemaining, balance: creditData.balance });
  });

  app.post("/api/credits/use", async (req, res) => {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: "userId required" });
    const todayUsage = await storage.getTodayUsageCount(userId);
    const freeRemaining = Math.max(0, FREE_DAILY_LIMIT - todayUsage);
    if (freeRemaining > 0) {
      await storage.createCreditTransaction({
        userId,
        type: "usage",
        amount: 0,
        description: `무료 AI 생성 (${todayUsage + 1}/${FREE_DAILY_LIMIT})`,
      });
      const creditData = await storage.getOrCreateCredits(userId);
      return res.json({ success: true, usedFree: true, balance: creditData.balance });
    }
    const creditData = await storage.getOrCreateCredits(userId);
    if (creditData.balance <= 0) {
      return res.status(402).json({ error: "크레딧이 부족합니다. 크레딧을 충전해 주세요." });
    }
    await storage.deductCredit(userId);
    await storage.createCreditTransaction({
      userId,
      type: "usage",
      amount: -1,
      description: "AI 곡 생성 (크레딧 사용)",
    });
    const updated = await storage.getOrCreateCredits(userId);
    return res.json({ success: true, usedFree: false, balance: updated.balance });
  });

  app.post("/api/credits/purchase", async (req, res) => {
    const { userId, packageId } = req.body;
    if (!userId || !packageId) return res.status(400).json({ error: "userId and packageId required" });

    const packages: Record<string, { credits: number; price: string; label: string }> = {
      basic: { credits: 5, price: "5,000원", label: "기본 패키지" },
      standard: { credits: 12, price: "10,000원", label: "스탠다드 패키지" },
      premium: { credits: 30, price: "20,000원", label: "프리미엄 패키지" },
    };

    const pkg = packages[packageId];
    if (!pkg) return res.status(400).json({ error: "Invalid package" });

    const updated = await storage.addCredits(userId, pkg.credits);
    await storage.createCreditTransaction({
      userId,
      type: "purchase",
      amount: pkg.credits,
      description: `${pkg.label} 구매 (${pkg.price}) - ${pkg.credits} 크레딧`,
    });

    return res.json({
      success: true,
      balance: updated.balance,
      purchased: pkg.credits,
      label: pkg.label,
    });
  });

  app.get("/api/credits/history/:userId", async (req, res) => {
    const transactions = await storage.getCreditTransactions(req.params.userId);
    res.json(transactions);
  });

  app.patch("/api/projects/:id/chat-status", async (req, res) => {
    const { chatStatus } = req.body;
    if (!chatStatus || !["open", "closed"].includes(chatStatus)) {
      return res.status(400).json({ error: "chatStatus must be 'open' or 'closed'" });
    }
    const updated = await storage.updateProject(Number(req.params.id), { chatStatus });
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  // ── Admin Auth ────────────────────────────────────────────────
  const adminTokens = new Map<string, number>();
  const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCKOUT_MS = 15 * 60 * 1000;
  const TOKEN_EXPIRY_MS = 24 * 60 * 60 * 1000;

  function cleanExpiredTokens() {
    const now = Date.now();
    for (const [token, expiry] of adminTokens) {
      if (now > expiry) adminTokens.delete(token);
    }
  }

  function requireAdmin(req: Request, res: Response, next: NextFunction) {
    cleanExpiredTokens();
    const token = req.cookies?.admin_token;
    if (!token || !adminTokens.has(token)) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    next();
  }

  app.post("/api/admin/login", (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const attempt = loginAttempts.get(ip);
    if (attempt && attempt.count >= MAX_LOGIN_ATTEMPTS && Date.now() - attempt.lastAttempt < LOCKOUT_MS) {
      return res.status(429).json({ error: "Too many attempts. Try again later." });
    }

    const { password } = req.body;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword || password !== adminPassword) {
      const current = loginAttempts.get(ip) || { count: 0, lastAttempt: 0 };
      loginAttempts.set(ip, { count: current.count + 1, lastAttempt: Date.now() });
      return res.status(401).json({ error: "Invalid password" });
    }

    loginAttempts.delete(ip);
    cleanExpiredTokens();
    const token = crypto.randomBytes(32).toString("hex");
    adminTokens.set(token, Date.now() + TOKEN_EXPIRY_MS);
    const isProd = process.env.NODE_ENV === "production";
    res.cookie("admin_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      maxAge: TOKEN_EXPIRY_MS,
      path: "/",
    });
    res.json({ success: true });
  });

  app.post("/api/admin/logout", (req, res) => {
    const token = req.cookies?.admin_token;
    if (token) adminTokens.delete(token);
    res.clearCookie("admin_token", { path: "/" });
    res.json({ success: true });
  });

  app.get("/api/admin/me", (req, res) => {
    cleanExpiredTokens();
    const token = req.cookies?.admin_token;
    if (!token || !adminTokens.has(token)) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    res.json({ authenticated: true });
  });

  // ── Admin: Dashboard ──────────────────────────────────────────
  app.get("/api/admin/dashboard", requireAdmin, async (_req, res) => {
    const stats = await storage.getDashboardStats();
    const recentProjects = (await storage.getAllProjects()).slice(0, 10);
    const recentTransactions = (await storage.getAllCreditTransactions()).slice(0, 10);
    res.json({ stats, recentProjects, recentTransactions });
  });

  // ── Admin: Projects ───────────────────────────────────────────
  app.get("/api/admin/projects", requireAdmin, async (_req, res) => {
    const all = await storage.getAllProjects();
    res.json(all);
  });

  app.patch("/api/admin/projects/:id", requireAdmin, async (req, res) => {
    const updated = await storage.updateProject(Number(req.params.id), req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.patch("/api/admin/projects/:id/chat-status", requireAdmin, async (req, res) => {
    const { chatStatus } = req.body;
    if (!chatStatus || !["open", "closed"].includes(chatStatus)) {
      return res.status(400).json({ error: "chatStatus must be 'open' or 'closed'" });
    }
    const updated = await storage.updateProject(Number(req.params.id), { chatStatus });
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  // ── Admin: Chat ───────────────────────────────────────────────
  app.get("/api/admin/chat/:projectId", requireAdmin, async (req, res) => {
    const messages = await storage.getChatMessages(Number(req.params.projectId));
    res.json(messages);
  });

  app.post("/api/admin/chat/:projectId", requireAdmin, async (req, res) => {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "content required" });
    const msg = await storage.createChatMessage({
      projectId: Number(req.params.projectId),
      sender: "admin",
      content,
    });
    res.status(201).json(msg);
  });

  // ── Admin: Songs ──────────────────────────────────────────────
  app.get("/api/admin/songs", requireAdmin, async (_req, res) => {
    const all = await storage.getSongs();
    res.json(all);
  });

  app.post("/api/admin/songs", requireAdmin, async (req, res) => {
    try {
      const parsed = insertSongSchema.parse(req.body);
      const song = await storage.createSong(parsed);
      res.status(201).json(song);
    } catch (error) {
      res.status(400).json({ error: "Invalid song data" });
    }
  });

  app.patch("/api/admin/songs/:id", requireAdmin, async (req, res) => {
    const updated = await storage.updateSong(Number(req.params.id), req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.delete("/api/admin/songs/:id", requireAdmin, async (req, res) => {
    await storage.deleteSong(Number(req.params.id));
    res.status(204).send();
  });

  // ── Admin: Credits ────────────────────────────────────────────
  app.get("/api/admin/credits", requireAdmin, async (_req, res) => {
    const all = await storage.getAllCredits();
    res.json(all);
  });

  app.post("/api/admin/credits/adjust", requireAdmin, async (req, res) => {
    const { userId, amount, description } = req.body;
    if (!userId || amount === undefined) return res.status(400).json({ error: "userId and amount required" });
    const updated = await storage.adjustCredits(userId, amount, description || `관리자 조정: ${amount > 0 ? "+" : ""}${amount}`);
    res.json(updated);
  });

  app.get("/api/admin/transactions", requireAdmin, async (_req, res) => {
    const all = await storage.getAllCreditTransactions();
    res.json(all);
  });

  return httpServer;
}
