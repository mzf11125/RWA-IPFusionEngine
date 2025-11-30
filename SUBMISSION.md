# RWA-IPFusionEngine — Hackathon Submission

## Project Information

- **Project Name**: RWA-IPFusionEngine
- **Repository**: https://github.com/mzf11125/RWA-IPFusionEngine
- **Live Demo**: TBD (Deploy to Vercel)
- **Video Walkthrough**: TBD (Record 2-minute demo)
- **Challenges**: ABV.dev GenAI IP Registration + Yakoa API Challenge

## One-Line Summary

A backend-first, agent-driven system that transforms real-world assets into IP-registered NFTs through AI generation (ABV.dev) or originality verification (Yakoa), with automatic Story Protocol registration and IPFS storage.

## Architecture Overview

### System Components

```
User Input (CLI/API/Dashboard)
         ↓
API Gateway (Next.js API Routes)
         ↓
Orchestrator (Job Coordination)
         ↓
Worker Queue (BullMQ + Upstash Redis)
         ↓
    ┌────┴────┬────────────┐
    ↓         ↓            ↓
GenAI     Yakoa      Registrar
Worker    Worker      Worker
    ↓         ↓            ↓
ABV.dev   Yakoa API   Story Protocol
    ↓                      ↓
Supabase Storage      IP Asset
    ↓                 Registration
Pinata IPFS
```

### Key Features

1. **Dual Mode Operation**:
   - **Mode A**: Generate AI content → Upload to Supabase → Pin to IPFS → Auto-register to Story Protocol via ABV.dev
   - **Mode B**: Verify content originality via Yakoa → Get recommendations → Register verified content to Story Protocol

2. **Backend-First Architecture**:
   - Serverless API (Next.js API Routes on Vercel)
   - Worker processes (BullMQ on Render/Railway/local)
   - Persistent storage (Postgres + Supabase + IPFS)
   - Queue-based job processing for reliability

3. **Three Interface Options**:
   - REST API for programmatic access
   - CLI tool for power users
   - Minimal dashboard for visual monitoring

## Technical Implementation

### Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 16 + React 19 | Server-rendered UI with App Router |
| **API** | Next.js API Routes | Serverless REST endpoints |
| **Database** | PostgreSQL + Prisma 7 | Job tracking and metadata |
| **Queue** | BullMQ + Upstash Redis | Reliable job processing |
| **Storage** | Supabase Storage | Temporary file storage |
| **IPFS** | Pinata | Permanent decentralized storage |
| **AI Generation** | ABV.dev | GenAI + Story Protocol integration |
| **Verification** | Yakoa | Originality checking |
| **IP Registry** | Story Protocol | On-chain IP asset registration |

### Database Schema

```prisma
model User {
  id     String @id @default(cuid())
  apiKey String @unique
  jobs   Job[]
}

model Job {
  id           String    @id @default(cuid())
  type         JobType   // GENERATE | VERIFY | REGISTER
  status       JobStatus // PENDING | PROCESSING | COMPLETED | FAILED
  storyAssetId String?
  assets       Asset[]
}

model Asset {
  id           String  @id @default(cuid())
  ipfsCid      String?
  storyAssetId String? @unique
  royalties    Royalty[]
}
```

### Workflow Details

#### Generate & Register Flow

1. User submits prompt via `/api/generate`
2. Orchestrator creates job in DB (status: PENDING)
3. Job enqueued to GenAI Worker queue
4. Worker calls ABV.dev API for content generation
5. ABV.dev generates content + auto-registers to Story Protocol
6. Generated file downloaded and uploaded to Supabase
7. File pinned to IPFS via Pinata for permanence
8. DB updated with:
   - Output URL (Supabase)
   - IPFS CID
   - Story Asset ID
   - Transaction hash
9. Job status → COMPLETED
10. User receives all metadata via `/api/status/{jobId}`

#### Verify & Recommend Flow

1. User submits content URL via `/api/verify`
2. Orchestrator creates verification job
3. Job enqueued to Yakoa Worker queue
4. Worker calls Yakoa API with content URL
5. Yakoa returns:
   - Originality score (0-100%)
   - Similarity matches
   - Source detection
6. System calculates recommendation:
   - Score ≥90%: Highly recommended for registration
   - Score 75-89%: Recommended with attribution
   - Score 60-74%: Review required
   - Score <60%: Not recommended
7. If recommended, user can trigger `/api/register`
8. Registrar Worker mints IP asset on Story Protocol

## API Documentation

### Generate Content

```bash
POST /api/generate
{
  "mode": "text2image",
  "prompt": "A futuristic modular cafe kiosk",
  "options": {
    "name": "Cafe Design",
    "description": "AI-generated architecture",
    "royalty": {
      "percentage": 5,
      "recipient": "0x..."
    }
  }
}

Response: { "jobId": "...", "status": "PENDING" }
```

### Verify Originality

```bash
POST /api/verify
{
  "url": "https://example.com/artwork.jpg",
  "metadata": {
    "title": "My Artwork",
    "creator": "John Doe"
  }
}

Response: { "jobId": "...", "status": "PENDING" }
```

### Check Status

```bash
GET /api/status/{jobId}

Response: {
  "jobId": "...",
  "status": "COMPLETED",
  "outputUrl": "https://...",
  "storyAssetId": "story-asset-123",
  "assets": [{ "ipfsCid": "Qm..." }]
}
```

## CLI Usage

```bash
# Generate AI content
pnpm cli generate --prompt "A futuristic city" --wait

# Verify originality
pnpm cli verify --url "https://example.com/image.jpg" --wait

# Check status
pnpm cli status --job-id clx123abc

# Run full demo
pnpm demo
```

## Deployment Instructions

### Prerequisites

1. **Supabase Account**:
   - Create project
   - Create storage bucket named `rwa-assets`
   - Get API credentials

2. **Upstash Redis**:
   - Create database
   - Get REST URL and token

3. **Pinata Account**:
   - Get API key and JWT

4. **ABV.dev API Key**:
   - Sign up and get API key

5. **Yakoa API Key**:
   - Sign up and get API key

### Step 1: Database Setup

```bash
# Install dependencies
pnpm install

# Setup environment
cp .env.example .env.local
# Fill in all API keys

# Initialize database
pnpm db:generate
pnpm db:push
```

### Step 2: Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
# Deploy production
vercel --prod
```

### Step 3: Deploy Workers

**Option A: Render/Railway**
1. Create new service
2. Connect GitHub repo
3. Set build: `pnpm install`
4. Set start: `pnpm workers`
5. Add all environment variables
6. Deploy

**Option B: Docker**
```bash
docker build -t rwa-workers .
docker run -d --env-file .env rwa-workers
```

**Option C: Local Development**
```bash
# Terminal 1
pnpm dev

# Terminal 2
pnpm workers
```

## Demo Script

The included `scripts/demo.sh` demonstrates:

1. **AI Generation Flow**:
   - Generates "Futuristic cafe kiosk in cyberpunk city"
   - Shows upload to Supabase
   - Shows IPFS pinning
   - Shows Story Protocol registration
   - Displays Story Asset ID and IPFS CID

2. **Verification Flow**:
   - Verifies sample artwork
   - Shows originality score
   - Shows registration recommendation

Run with:
```bash
pnpm demo
```

## Challenges Addressed

### ABV.dev GenAI IP Registration Challenge

✅ **Content Generation**: Uses ABV.dev for text2image, text2text generation
✅ **Story Protocol Integration**: Leverages ABV.dev's built-in Story Protocol auto-registration
✅ **Metadata Management**: Comprehensive metadata including name, description, category, tags
✅ **Royalty Configuration**: Supports royalty percentage and recipient wallet
✅ **IPFS Storage**: Automatic pinning to IPFS for permanent storage
✅ **End-to-end Workflow**: Complete pipeline from prompt to registered IP asset

### Yakoa API Challenge

✅ **Originality Verification**: Integrated Yakoa API for content authenticity checking
✅ **Similarity Detection**: Identifies potential matches and sources
✅ **Smart Recommendations**: Algorithm-based registration recommendations
✅ **Score-based Workflow**: Different thresholds for different confidence levels
✅ **Registration Trigger**: Seamless flow from verification to registration

## Innovations & Unique Features

1. **Backend-First Design**: Production-ready serverless architecture
2. **Worker Queue System**: Reliable, retryable job processing
3. **Dual Storage**: Supabase (fast access) + IPFS (permanence)
4. **Three Interfaces**: API + CLI + Dashboard for different users
5. **Comprehensive Metadata**: Full provenance tracking from creation to registration
6. **Auto-IPFS Pinning**: Automatic upload flow from Supabase → Pinata
7. **Job Tracking**: Real-time status updates with polling support
8. **Error Handling**: Retry logic, exponential backoff, failure recovery

## Future Enhancements

- [ ] Coinbase Embedded Wallet integration for seamless auth
- [ ] Tenderly integration for transaction debugging
- [ ] Goldsky for on-chain event streaming
- [ ] Juxtamode for remix collections
- [ ] WebSocket support for real-time updates
- [ ] Batch processing for multiple assets
- [ ] Advanced royalty splitting
- [ ] AI model selection (multiple providers)

## Video Demo Script (2 minutes)

**0:00-0:15** — Introduction
- Show landing page
- Explain dual-mode system

**0:15-0:45** — Generate Flow Demo
- Run CLI command: `pnpm cli generate --prompt "Futuristic cafe"`
- Show job creation
- Poll status
- Display results: outputUrl, storyAssetId, ipfsCid

**0:45-1:15** — Verify Flow Demo
- Run CLI command: `pnpm cli verify --url "..."`
- Show originality score
- Show recommendation

**1:15-1:45** — Dashboard Demo
- Show dashboard UI
- Submit generation request
- Watch real-time progress
- View completed results

**1:45-2:00** — Closing
- Recap features
- Show architecture diagram
- Call to action

## Team & Contact

- **Developer**: [Your Name]
- **GitHub**: [@mzf11125](https://github.com/mzf11125)
- **Email**: your-email@example.com
- **Twitter**: @yourhandle

## Repository Structure

```
RWA-IPFusionEngine/
├── ipfusionengine/          # Main application
│   ├── src/
│   │   ├── app/             # Next.js pages & API
│   │   ├── lib/             # Clients & utilities
│   │   ├── workers/         # Background processors
│   │   └── components/      # React components
│   ├── scripts/
│   │   ├── cli.ts           # CLI tool
│   │   └── demo.sh          # Demo script
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   ├── .env.example         # Environment template
│   └── package.json
├── readme.md                # Main documentation
├── SUBMISSION.md            # This file
└── LICENSE
```

## License

MIT License — Free to use, modify, and distribute.

---

**Built with ❤️ for the ABV.dev + Yakoa Hackathon**

For questions or support, please open an issue on GitHub or contact via email.
