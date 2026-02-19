# Make my Song - AI Music Production Platform

## Overview
Korean-language music production platform with three services:
1. **Make my song (AI)** - AI-powered songwriting using Gemini for lyrics and SUNO API for music
2. **Make my song (Consultation)** - Professional 1:1 custom song production
3. **Pick my song (Marketplace)** - Browse and purchase pre-made songs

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
- `client/src/components/header.tsx` - Navigation header
- `client/src/components/audio-player.tsx` - Audio playback component
- `client/src/components/theme-provider.tsx` - Dark/light theme toggle
- `client/src/pages/home.tsx` - Landing page
- `client/src/pages/make-ai.tsx` - AI song creation (4-step workflow)
- `client/src/pages/make.tsx` - Professional consultation form
- `client/src/pages/pick.tsx` - Song marketplace with filters
- `client/src/pages/mypage.tsx` - User's projects and wishlist

## Pages & Routes
- `/` - Home (landing page)
- `/make-ai` - AI song creation
- `/make` - Professional consultation
- `/pick` - Song marketplace
- `/mypage` - My page (projects & wishlist)

## API Routes
- `POST /api/ai/generate-lyrics` - Generate lyrics via Gemini
- `POST /api/ai/generate-music` - Generate music via SUNO API
- `GET/POST /api/projects` - CRUD projects
- `GET/POST /api/songs` - CRUD songs
- `GET/POST/DELETE /api/wishlist` - Manage wishlist
- `GET/POST /api/chat/:projectId` - Chat messages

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
- 2026-02-19: Initial build complete with all 5 pages
- Removed framer-motion due to React compatibility issues, replaced with CSS animations
- Database seeded with 6 Korean sample songs
- Fixed SUNO API: corrected field name from audio_url to audioUrl, response path to response.sunoData
