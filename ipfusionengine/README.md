# RWA-IPFusionEngine 🚀

> **Transform Real-World Assets into IP-Registered NFTs** — Backend-first system with AI generation (ABV.dev) and originality verification (Yakoa), auto-registered on Story Protocol with IPFS storage.

[![Next.js](https://img.shields.io/badge/Next.js-16.0-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7.0-2D3748)](https://www.prisma.io/)

## Quick Links

- 🏠 [Live Demo](https://rwa-ipfusion-engine.vercel.app) (Coming Soon)
- 📖 [Full Documentation](../readme.md)
- 🎥 [Video Walkthrough](https://youtube.com/...)
- 💬 [Discord Community](#)

## Features

- 🎨 AI content generation via ABV.dev
- 🔍 Originality verification via Yakoa
- ⛓️ Auto-registration to Story Protocol
- 📦 IPFS storage via Pinata
- 🔄 BullMQ worker queues
- 💻 CLI + REST API + Dashboard

## Quick Start

```bash
# Install dependencies
pnpm install

# Setup environment
cp .env.example .env.local
# Edit .env.local with your API keys

# Setup database
pnpm db:generate
pnpm db:push

# Run development
pnpm dev          # Terminal 1: Next.js app
pnpm workers      # Terminal 2: Background workers

# Test
pnpm demo         # Run demo script
pnpm cli generate --prompt "A futuristic city" --wait
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/generate` | Generate AI content |
| POST | `/api/verify` | Verify originality |
| POST | `/api/register` | Register to Story Protocol |
| GET | `/api/status/{jobId}` | Check job status |

## CLI Commands

```bash
# Generate
pnpm cli generate --prompt "..." --wait

# Verify
pnpm cli verify --url "..." --wait

# Register
pnpm cli register --content-url "..." --ipfs-cid "..." --name "..." --description "..."

# Status
pnpm cli status --job-id "..."
```

## Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS 4
- **Backend**: Next.js API Routes, Prisma, BullMQ
- **Storage**: Supabase + Pinata IPFS
- **APIs**: ABV.dev, Yakoa, Story Protocol
- **Queue**: Upstash Redis + BullMQ

## Project Structure

```
src/
├── app/
│   ├── api/          # API routes
│   └── dashboard/    # UI
├── lib/              # Clients & utils
├── workers/          # Background processors
├── components/       # React components
scripts/
├── cli.ts           # CLI tool
└── demo.sh          # Demo script
prisma/
└── schema.prisma    # Database schema
```

## Environment Variables

See `.env.example` for all required environment variables.

## Documentation

Full documentation available in [../readme.md](../readme.md)

## License

MIT License - see [LICENSE](../LICENSE) for details

---

Built for ABV.dev + Yakoa Hackathon 🏆
