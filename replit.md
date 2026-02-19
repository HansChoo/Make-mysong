# Make my Song - AI Music Production Platform

## Overview
Korean-language music production platform with two main services:
1. **Make my song** - Unified flow: choose between AI-powered songwriting (Gemini lyrics + SUNO music) or direct 1:1 consultation with a professional producer
2. **Pick my song (Marketplace)** - Browse and purchase pre-made songs

All interactions create per-project 1:1 chat rooms with open/closed status, managed through MyPage.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui components
- **Backend**: Express.js REST API
- **Database**: PostgreSQL (Neon-backed via Replit)
- **AI**: Gemini 2.5-flash (via Replit AI Integrations) for lyrics, SUNO API v4 for music generation

## Key Files
- `shared/schema.ts` - Data models (projects, songs, wishlist, chatMessages)
- `server/routes.ts` - API routes (AI generation, CRUD for projects/songs/wishlist/chat)
- `server/storage.ts` - Database storage interface
- `server/seed.ts` - Seed data with 6 Korean sample songs
- `client/src/App.tsx` - Main app with routing
- `client/src/components/header.tsx` - Navigation header (Make my song, Pick my song, My Page)
- `client/src/components/audio-player.tsx` - Audio playback component
- `client/src/components/theme-provider.tsx` - Dark/light theme toggle
- `client/src/pages/home.tsx` - Landing page with 2 service cards
- `client/src/pages/make.tsx` - Unified song creation (AI flow + direct consultation)
- `client/src/pages/pick.tsx` - Song marketplace with filters
- `client/src/pages/mypage.tsx` - User's projects, per-project 1:1 chat, and wishlist

## Pages & Routes
- `/` - Home (landing page with 2 services)
- `/make` - Make my song (choice gate: AI or direct consultation)
- `/pick` - Pick my song marketplace
- `/mypage` - My page (active chats, closed projects, wishlist)

## Make Page Flow
- **Choose gate**: "AI로 초안 만들기" or "바로 전문가와 만들기"
- **AI flow**: input → lyrics → music → done (4-step progress indicator)
  - Creates project with serviceType: "ai", chatStatus: "open"
- **Direct flow**: consultation form (title, genre, budget, timeline, reference, description)
  - Creates project with serviceType: "custom", chatStatus: "open"

## MyPage Tabs
- **진행 중**: Active projects (chatStatus: open) with 1:1 chat
- **종료**: Closed projects (chatStatus: closed) with read-only chat
- **위시리스트**: Saved songs from marketplace

## API Routes
- `POST /api/ai/generate-lyrics` - Generate lyrics via Gemini
- `POST /api/ai/generate-music` - Generate music via SUNO API
- `GET/POST /api/projects` - CRUD projects
- `PATCH /api/projects/:id` - Update project
- `PATCH /api/projects/:id/chat-status` - Update chat status (open/closed)
- `GET/POST /api/songs` - CRUD songs
- `GET/POST/DELETE /api/wishlist` - Manage wishlist
- `GET /api/wishlist/songs` - Get wishlisted songs with details
- `GET/POST /api/chat/:projectId` - Chat messages (polls every 5s)

## Environment Secrets
- `SUNO_API_BASE_URL` - SUNO API endpoint
- `SUNO_API_KEY` - SUNO API key
- `SESSION_SECRET` - Session secret
- Gemini API key handled automatically via Replit AI Integrations

## Design
- Purple/violet color scheme (primary: 262 83% 58%)
- Dark mode default with toggle
- Korean UI throughout
- CSS animations (no framer-motion)
- Responsive design with mobile menu

## SUNO API Integration Details
- Provider: sunoapi.org (api.sunoapi.org)
- Endpoint: POST `/api/v1/generate` to create task
- Polling: GET `/api/v1/generate/record-info?taskId=` every 10s, max 40 attempts
- Status progression: PENDING → TEXT_SUCCESS → FIRST_SUCCESS → SUCCESS
- Response path: `statusData.data.response.sunoData[]` (array)
- Audio URL field: `audioUrl` (camelCase, NOT `audio_url`)
- Returns 2 tracks per generation with: audioUrl, title, id, duration, imageUrl
- Required params: prompt, title, style, model ("V4"), customMode, instrumental, callBackUrl

## Recent Changes
- 2026-02-19: Merged Make AI + Make consultation into unified /make page with choice gate
- 2026-02-19: Home page simplified to 2 main services (Make my song, Pick my song)
- 2026-02-19: Per-project 1:1 chat system with open/closed status in MyPage
- 2026-02-19: Pick page inquiry creates project with chat and redirects to MyPage
- 2026-02-19: Navigation consolidated to Make/Pick/MyPage
- 2026-02-19: AI lyrics prompt updated to verse-prechorus-chorus structure
- 2026-02-19: Removed old make-ai.tsx (replaced by unified make.tsx)
- Database seeded with 6 Korean sample songs
