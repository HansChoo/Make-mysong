import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { GoogleGenAI } from "@google/genai";
import { insertProjectSchema, insertSongSchema } from "@shared/schema";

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

각 버전은 1절과 후렴구(코러스)를 포함해야 합니다.
[Verse 1], [Chorus] 등의 구조 태그를 사용해 주세요.
감성적이고 자연스러운 한국어 가사를 작성해 주세요.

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

      const tags = [genre, mood, keywords].filter(Boolean).join(", ");
      const title = `${mood} ${genre}`;

      const generateResponse = await fetch(`${sunoBaseUrl}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${sunoApiKey}`,
        },
        body: JSON.stringify({
          prompt: lyrics,
          tags: tags,
          title: title,
          mv: "chirp-v4",
          custom_mode: true,
        }),
      });

      if (!generateResponse.ok) {
        const errText = await generateResponse.text();
        console.error("SUNO generate error:", errText);
        return res.status(500).json({ error: "Failed to generate music" });
      }

      const generateData = await generateResponse.json();

      if (generateData.data && Array.isArray(generateData.data)) {
        const results = generateData.data.map((item: any) => ({
          url: item.audio_url || item.song_url || "",
          title: item.title || title,
          id: item.id || item.song_id || "",
        }));
        return res.json({ results });
      }

      if (generateData.data?.task_id || generateData.task_id) {
        const taskId = generateData.data?.task_id || generateData.task_id;

        let attempts = 0;
        const maxAttempts = 60;

        while (attempts < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 5000));
          attempts++;

          try {
            const statusResponse = await fetch(
              `${sunoBaseUrl}/api/get?ids=${taskId}`,
              {
                headers: {
                  "Authorization": `Bearer ${sunoApiKey}`,
                },
              }
            );

            if (!statusResponse.ok) continue;

            const statusData = await statusResponse.json();
            const items = Array.isArray(statusData) ? statusData : statusData.data ? (Array.isArray(statusData.data) ? statusData.data : [statusData.data]) : [statusData];

            const completed = items.filter(
              (item: any) => item.status === "complete" || item.audio_url
            );

            if (completed.length > 0) {
              const results = completed.map((item: any) => ({
                url: item.audio_url || "",
                title: item.title || title,
                id: item.id || "",
              }));
              return res.json({ results });
            }
          } catch (pollError) {
            console.error("Poll error:", pollError);
          }
        }

        return res.status(408).json({ error: "Music generation timed out" });
      }

      const fallbackResults = [{
        url: generateData.audio_url || generateData.url || "",
        title: generateData.title || title,
        id: generateData.id || "",
      }];
      res.json({ results: fallbackResults.filter(r => r.url) });

    } catch (error) {
      console.error("Music generation error:", error);
      res.status(500).json({ error: "Failed to generate music" });
    }
  });

  // ── Projects ────────────────────────────────────────────────────
  app.get("/api/projects", async (_req, res) => {
    const all = await storage.getProjects();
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
  app.get("/api/wishlist", async (_req, res) => {
    const all = await storage.getWishlist();
    res.json(all);
  });

  app.get("/api/wishlist/songs", async (_req, res) => {
    const songs = await storage.getWishlistSongs();
    res.json(songs);
  });

  app.post("/api/wishlist", async (req, res) => {
    const { songId } = req.body;
    if (!songId) return res.status(400).json({ error: "songId required" });
    const item = await storage.addToWishlist(songId);
    res.status(201).json(item);
  });

  app.delete("/api/wishlist/:songId", async (req, res) => {
    await storage.removeFromWishlist(Number(req.params.songId));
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

  return httpServer;
}
