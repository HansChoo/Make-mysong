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
- **Auth**: Firebase Authentication (Google sign-in) with device ID fallback
- **AI**: Gemini 2.5-flash (via Replit AI Integrations) for lyrics, SUNO API v4 for music generation

## Authentication
- Firebase Google sign-in via `signInWithPopup`
- Auth state managed via `AuthProvider` context (client/src/hooks/use-auth.tsx)
- `useAuth()` hook provides: user, loading, signInWithGoogle, signOut, userId
- `userId` = Firebase UID when logged in, fallback to device ID (localStorage `mms_device_id`) when not
- All API routes for projects/wishlist/credits use userId for per-user data isolation

## Credit System
- Device/user-based tracking via userId
- 2 free AI generations per day, then paid credits
- Credit packages: basic (5/5,000원), standard (12/10,000원), premium (30/20,000원)
- Test payment mode: auto-completes on button click
- Tables: credits, creditTransactions

## Key Files
- `shared/schema.ts` - Data models (projects, songs, wishlist, chatMessages, credits, creditTransactions)
- `server/routes.ts` - API routes (AI generation, CRUD for projects/songs/wishlist/chat/credits)
- `server/storage.ts` - Database storage interface
- `server/seed.ts` - Seed data with 6 Korean sample songs
- `client/src/App.tsx` - Main app with routing and AuthProvider
- `client/src/lib/firebase.ts` - Firebase SDK initialization
- `client/src/hooks/use-auth.tsx` - Firebase auth context and useAuth hook
- `client/src/components/header.tsx` - Navigation header with login/logout
- `client/src/components/audio-player.tsx` - Audio playback component
- `client/src/components/theme-provider.tsx` - Dark/light theme toggle
- `client/src/pages/home.tsx` - Landing page with 2 service cards
- `client/src/pages/make.tsx` - Unified song creation (AI flow + direct consultation + credit system)
- `client/src/pages/pick.tsx` - Song marketplace with filters and wishlist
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
- `GET /api/projects?userId=` - Get user's projects
- `POST /api/projects` - Create project (body includes userId)
- `PATCH /api/projects/:id` - Update project
- `PATCH /api/projects/:id/chat-status` - Update chat status (open/closed)
- `GET/POST /api/songs` - CRUD songs
- `GET /api/wishlist?userId=` - Get user's wishlist
- `GET /api/wishlist/songs?userId=` - Get wishlisted songs with details
- `POST /api/wishlist` - Add to wishlist (body: userId, songId)
- `DELETE /api/wishlist/:songId?userId=` - Remove from wishlist
- `GET/POST /api/chat/:projectId` - Chat messages (polls every 5s)
- `GET /api/credits/:userId` - Get credit balance and daily usage
- `POST /api/credits/check` - Check if user can generate
- `POST /api/credits/use` - Use a credit/free generation
- `POST /api/credits/purchase` - Purchase credits (test mode)
- `GET /api/credits/history/:userId` - Transaction history

## Environment Secrets
- `VITE_FIREBASE_PROJECT_ID` - Firebase project ID
- `VITE_FIREBASE_APP_ID` - Firebase app ID
- `VITE_FIREBASE_API_KEY` - Firebase API key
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
- 2026-02-19: Firebase Google authentication integrated with device ID fallback
- 2026-02-19: All projects/wishlist APIs now require userId for per-user data isolation
- 2026-02-19: Credit system with 2 free daily generations + paid packages
- 2026-02-19: SUNO references removed from frontend UI
- 2026-02-19: Merged Make AI + Make consultation into unified /make page with choice gate
- 2026-02-19: Home page simplified to 2 main services (Make my song, Pick my song)
- 2026-02-19: Per-project 1:1 chat system with open/closed status in MyPage
- 2026-02-19: Pick page inquiry creates project with chat and redirects to MyPage
- 2026-02-19: Navigation consolidated to Make/Pick/MyPage
- Database seeded with 6 Korean sample songs
