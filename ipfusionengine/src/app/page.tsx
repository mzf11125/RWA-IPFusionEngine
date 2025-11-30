import Link from 'next/link';
import { Sparkles, Shield, Link as LinkIcon } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))]"></div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <h1 className="text-6xl font-bold text-white mb-6 tracking-tight">
              RWA-IPFusion
              <span className="bg-gradient-to-r from-blue-400 to-purple-600 text-transparent bg-clip-text"> Engine</span>
            </h1>
            
            <p className="text-xl text-slate-300 mb-8 max-w-3xl mx-auto">
              Transform real-world assets into IP-registered NFTs using AI generation and originality verification
            </p>

            <div className="flex gap-4 justify-center mb-16">
              <Link
                href="/dashboard"
                className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                Launch Dashboard
              </Link>
              <Link
                href="https://github.com/mzf11125/RWA-IPFusionEngine"
                target="_blank"
                className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium transition-colors"
              >
                View on GitHub
              </Link>
            </div>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mt-20">
            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
              <div className="w-12 h-12 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
                <Sparkles className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">AI Generation</h3>
              <p className="text-slate-400">
                Generate unique content using ABV.dev GenAI with automatic registration to Story Protocol
              </p>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
              <div className="w-12 h-12 bg-purple-500/10 rounded-lg flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Originality Verification</h3>
              <p className="text-slate-400">
                Verify content authenticity with Yakoa and get smart registration recommendations
              </p>
            </div>

            <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
              <div className="w-12 h-12 bg-green-500/10 rounded-lg flex items-center justify-center mb-4">
                <LinkIcon className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">IP Registration</h3>
              <p className="text-slate-400">
                Seamless registration to Story Protocol with IPFS storage and royalty configuration
              </p>
            </div>
          </div>

          {/* API Endpoints */}
          <div className="mt-20 bg-slate-800/30 backdrop-blur-sm border border-slate-700 rounded-xl p-8">
            <h2 className="text-2xl font-bold text-white mb-6">API Endpoints</h2>
            <div className="space-y-4 font-mono text-sm">
              <div className="flex items-center gap-4">
                <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded">POST</span>
                <code className="text-slate-300">/api/generate</code>
                <span className="text-slate-500">Generate AI content</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded">POST</span>
                <code className="text-slate-300">/api/verify</code>
                <span className="text-slate-500">Verify originality</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded">POST</span>
                <code className="text-slate-300">/api/register</code>
                <span className="text-slate-500">Register to Story Protocol</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded">GET</span>
                <code className="text-slate-300">/api/status/{'{jobId}'}</code>
                <span className="text-slate-500">Check job status</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
