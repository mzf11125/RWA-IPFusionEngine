# RWA-IPFusionEngine 🚀

> **Transform Real-World Assets into IP-Registered NFTs** — A backend-first, agent-driven system that generates AI content via ABV.dev or verifies originality via Yakoa, then automatically registers assets on Story Protocol with IPFS storage.

[![Next.js](https://img.shields.io/badge/Next.js-16.0-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.0-2D3748)](https://www.prisma.io/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [API Documentation](#api-documentation)
- [CLI Usage](#cli-usage)
- [Deployment](#deployment)
- [Development](#development)
- [Demo](#demo)

## 🌟 Overview

RWA-IPFusionEngine provides two powerful modes for IP asset creation and registration:

### Mode 1: Generate & Register (ABV.dev)
- Generate AI content (images, text, video) using ABV.dev GenAI
- Automatic upload to Supabase Storage
- Auto-pin to IPFS via Pinata for permanent storage
- **Auto-register to Story Protocol** via ABV.dev integration
- Configurable royalty settings

### Mode 2: Verify & Recommend (Yakoa)
- Verify content originality using Yakoa API
- Get originality scores and similarity matches
- Smart recommendations for IP registration
- Manual Story Protocol registration for verified original content

## ✨ Features

- 🎨 **AI Content Generation** — Text-to-image, text-to-text, image-to-image via ABV.dev
- 🔍 **Originality Verification** — Yakoa-powered authenticity checking
- ⛓️ **Story Protocol Integration** — Seamless IP asset registration with royalties
- 📦 **Distributed Storage** — Supabase + IPFS (Pinata) for permanent asset storage
- 🔄 **Worker Queue System** — BullMQ + Upstash Redis for reliable job processing
- 🎯 **REST API** — Clean API for programmatic access
- 💻 **CLI Tool** — Command-line interface for power users
- 🎨 **Dashboard UI** — Minimal Next.js frontend for monitoring
- 📊 **Job Tracking** — Real-time status updates and polling
- 🔐 **API Key Auth** — Secure API access with optional demo mode

## 🏗️ Architecture

```
┌─────────────────────┐
│  Next.js Frontend   │
│   + Dashboard UI    │
└──────────┬──────────┘
           │
           v
┌─────────────────────┐         ┌──────────────────┐
│   API Routes        │────────>│  Orchestrator    │
│ /api/generate       │         │  (Job Coord)     │
│ /api/verify         │         └────────┬─────────┘
│ /api/register       │                  │
│ /api/status/[id]    │                  v
└─────────────────────┘         ┌──────────────────┐
                                │  BullMQ Queue    │
                                │  (Upstash Redis) │
                                └────────┬─────────┘
                                         │
                  ┌──────────────────────┼──────────────────────┐
                  v                      v                      v
         ┌────────────────┐     ┌────────────────┐    ┌────────────────┐
         │ GenAI Worker   │     │ Yakoa Worker   │    │ Registrar      │
         │ (ABV.dev)      │     │ (Verification) │    │ Worker         │
         └────────┬───────┘     └────────┬───────┘    │ (Story)        │
                  │                      │             └────────┬───────┘
                  v                      v                      │
         ┌────────────────┐     ┌────────────────┐             │
         │ Supabase       │     │ Yakoa API      │             │
         │ Storage        │     │                │             │
         └────────┬───────┘     └────────────────┘             │
                  │                                             │
                  v                                             │
         ┌────────────────┐                                    │
         │ Pinata IPFS    │<───────────────────────────────────┘
         │ (Permanent)    │
         └────────┬───────┘
                  │
                  v
         ┌────────────────┐
         │ Story Protocol │
         │ (IP Registry)  │
         └────────────────┘
```

### Data Flow

#### Generate Flow:
1. User submits prompt → `POST /api/generate`
2. Orchestrator creates job in Postgres
3. GenAI Worker calls ABV.dev → generates content
4. Upload to Supabase Storage
5. Pin to IPFS via Pinata
6. ABV.dev auto-registers to Story Protocol
7. Update DB with Story Asset ID + IPFS CID
8. Return results to user

#### Verify Flow:
1. User submits content URL → `POST /api/verify`
2. Orchestrator creates verification job
3. Yakoa Worker calls Yakoa API → originality check
4. Calculate recommendation based on score
5. If original + high score → recommend registration
6. User can trigger `POST /api/register` manually
7. Registrar Worker mints IP on Story Protocol

## 🛠️ Tech Stack

### Frontend
- **Next.js 16** (App Router)
- **React 19** with React Compiler
- **TypeScript 5.9**
- **Tailwind CSS 4**
- **Lucide Icons**

### Backend
- **Next.js API Routes** (serverless)
- **Prisma 7** (PostgreSQL ORM)
- **BullMQ** (job queue)
- **Upstash Redis** (queue backend)

### Integrations
- **ABV.dev** — AI generation + Story Protocol
- **Yakoa** — Originality verification
- **Story Protocol** — IP registry
- **Supabase** — Object storage
- **Pinata** — IPFS pinning

### Infrastructure
- **Vercel** — Hosting (Next.js app)
- **Upstash** — Managed Redis
- **Supabase** — PostgreSQL + Storage
- **Render/Railway** — Worker processes (optional)
## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and pnpm
- PostgreSQL database (Supabase recommended)
- Upstash Redis account
- API keys: ABV.dev, Yakoa, Supabase, Pinata

### Installation

```bash
git clone https://github.com/mzf11125/RWA-IPFusionEngine.git
cd RWA-IPFusionEngine/ipfusionengine
pnpm install
```

### Configuration

```bash
cp .env.example .env.local
# Edit .env.local with your API keys
```

### Database Setup

```bash
pnpm db:generate  # Generate Prisma client
pnpm db:push      # Push schema to database
```

### Run Development

```bash
# Terminal 1: Next.js app
pnpm dev

# Terminal 2: Workers
pnpm workers

# Terminal 3: Test
pnpm demo
```

## 📚 API Documentation

### POST /api/generate
Generate AI content and auto-register to Story Protocol

```json
{
  "mode": "text2image",
  "prompt": "A futuristic cafe kiosk",
  "options": {
    "name": "Cafe Design",
    "description": "AI-generated architecture",
    "royalty": {
      "percentage": 5,
      "recipient": "0x..."
    }
  }
}
```

### POST /api/verify
Verify content originality via Yakoa

```json
{
  "url": "https://example.com/image.jpg",
  "metadata": {
    "title": "My Artwork",
    "creator": "Artist Name"
  }
}
```

### POST /api/register
Register verified content to Story Protocol

```json
{
  "contentUrl": "https://gateway.pinata.cloud/ipfs/Qm...",
  "ipfsCid": "QmXxx...",
  "metadata": {
    "name": "My IP Asset",
    "description": "Description"
  },
  "royaltyConfig": {
    "percentage": 10,
    "recipient": "0x..."
  }
}
```

### GET /api/status/{jobId}
Check job status and results

## 💻 CLI Usage

```bash
# Generate AI content
pnpm cli generate --prompt "A futuristic city" --wait

# Verify originality
pnpm cli verify --url "https://example.com/image.jpg" --wait

# Register to Story Protocol
pnpm cli register \
  --content-url "..." \
  --ipfs-cid "..." \
  --name "..." \
  --description "..."

# Check status
pnpm cli status --job-id <jobId>

# Run demo
pnpm demo
```

## 🚢 Deployment

### Vercel (Next.js App)

```bash
vercel
# Add environment variables in dashboard
vercel --prod
```

### Workers (Render/Railway)

1. Create new service
2. Build: `pnpm install`
3. Start: `pnpm workers`
4. Add environment variables
5. Deploy

## 🎯 Use Cases

1. **AI Content Creation for RWA**
   - Generate architectural designs
   - Create product mockups
   - Design brand assets
   - Auto-register as IP

2. **Content Verification**
   - Verify artwork originality
   - Check document authenticity
   - Detect plagiarism
   - Get registration recommendations

3. **IP Asset Management**
   - Register verified content
   - Configure royalties
   - Track on-chain assets
   - Manage metadata

## 🔒 Security

- API key authentication
- Rate limiting
- Input sanitization
- Secure storage
- Environment variable protection

## 📊 Database Schema

```prisma
model User {
  id     String @id @default(cuid())
  apiKey String @unique
  jobs   Job[]
}

model Job {
  id           String    @id @default(cuid())
  type         JobType
  status       JobStatus
  storyAssetId String?
  assets       Asset[]
}

model Asset {
  id           String  @id @default(cuid())
  ipfsCid      String?
  storyAssetId String? @unique
  royalties    Royalty[]
}

model Royalty {
  id           String @id @default(cuid())
  configJson   Json
  tokenAddress String?
}
```

## 🧪 Testing

```bash
# Run tests
pnpm test

# Run demo
pnpm demo

# CLI tests
pnpm cli generate --prompt "Test" --wait
pnpm cli verify --url "https://picsum.photos/800" --wait
```

## 📈 Roadmap

- [ ] Coinbase Embedded Wallet
- [ ] Tenderly integration
- [ ] Goldsky event streaming
- [ ] WebSocket real-time updates
- [ ] Batch processing
- [ ] Advanced analytics
- [ ] Multi-chain support

## 🤝 Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🙏 Acknowledgments

- **ABV.dev** — AI generation + Story Protocol
- **Yakoa** — Originality verification
- **Story Protocol** — IP registry
- **Supabase** — Storage + Database
- **Pinata** — IPFS pinning

## 📞 Support

- GitHub Issues: [Report Bug](https://github.com/mzf11125/RWA-IPFusionEngine/issues)
- Documentation: [Full Docs](https://github.com/mzf11125/RWA-IPFusionEngine)
- Email: support@rwafusion.dev

---

**Built for ABV.dev + Yakoa Hackathon 🏆**

For detailed implementation notes, see [SUBMISSION.md](SUBMISSION.md) and [IMPLEMENTATION_COMPLETE.md](IMPLEMENTATION_COMPLETE.md).
