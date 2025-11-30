'use client';

import { useState } from 'react';
import { Sparkles, Shield, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'generate' | 'verify'>('generate');
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  // Generate form state
  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<'text2image' | 'text2text'>('text2image');

  // Verify form state
  const [verifyUrl, setVerifyUrl] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, prompt }),
      });

      const data = await response.json();
      setJobId(data.jobId);
      
      // Poll for status
      pollStatus(data.jobId);
    } catch (error) {
      console.error(error);
      alert('Failed to generate content');
      setLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: verifyUrl }),
      });

      const data = await response.json();
      setJobId(data.jobId);
      
      // Poll for status
      pollStatus(data.jobId);
    } catch (error) {
      console.error(error);
      alert('Failed to verify content');
      setLoading(false);
    }
  };

  const pollStatus = async (id: string) => {
    const maxAttempts = 60;
    let attempts = 0;

    const interval = setInterval(async () => {
      attempts++;

      try {
        const response = await fetch(`/api/status/${id}`);
        const data = await response.json();

        if (data.status === 'COMPLETED') {
          setResult(data);
          setLoading(false);
          clearInterval(interval);
        } else if (data.status === 'FAILED') {
          alert(`Job failed: ${data.error}`);
          setLoading(false);
          clearInterval(interval);
        } else if (attempts >= maxAttempts) {
          alert('Polling timeout');
          setLoading(false);
          clearInterval(interval);
        }
      } catch (error) {
        console.error(error);
      }
    }, 5000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 py-12">
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors mb-4 inline-block">
            ← Back to Home
          </Link>
          <h1 className="text-4xl font-bold text-white mb-2">Dashboard</h1>
          <p className="text-slate-400">Generate AI content or verify originality</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          <button
            onClick={() => setActiveTab('generate')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'generate'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Generate
          </button>
          <button
            onClick={() => setActiveTab('verify')}
            className={`px-6 py-3 rounded-lg font-medium transition-colors flex items-center gap-2 ${
              activeTab === 'verify'
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-4 h-4" />
            Verify
          </button>
        </div>

        {/* Content */}
        <div className="grid md:grid-cols-2 gap-8">
          {/* Form */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
            {activeTab === 'generate' ? (
              <form onSubmit={handleGenerate} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as any)}
                    className="w-full px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white"
                  >
                    <option value="text2image">Text to Image</option>
                    <option value="text2text">Text to Text</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Prompt</label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe what you want to generate..."
                    rows={6}
                    required
                    className="w-full px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate & Register
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Content URL</label>
                  <input
                    type="url"
                    value={verifyUrl}
                    onChange={(e) => setVerifyUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    required
                    className="w-full px-4 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white placeholder-slate-500"
                  />
                </div>

                <p className="text-sm text-slate-400">
                  Verify the originality of your content before registering it as IP
                </p>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4" />
                      Verify Originality
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Results */}
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700 rounded-xl p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Results</h2>
            
            {loading && (
              <div className="flex flex-col items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin mb-4" />
                <p className="text-slate-400">Processing your request...</p>
                {jobId && (
                  <p className="text-xs text-slate-500 mt-2 font-mono">Job ID: {jobId}</p>
                )}
              </div>
            )}

            {result && !loading && (
              <div className="space-y-4">
                <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <p className="text-green-400 font-medium">✓ Completed</p>
                </div>

                {result.type === 'GENERATE' && result.outputUrl && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Generated Content</label>
                    <img src={result.outputUrl} alt="Generated" className="w-full rounded-lg" />
                  </div>
                )}

                {result.storyAssetId && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Story Asset ID</label>
                    <code className="block px-4 py-2 bg-slate-900 rounded text-green-400 text-sm break-all">
                      {result.storyAssetId}
                    </code>
                  </div>
                )}

                {result.originalityScore !== undefined && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Originality Score</label>
                    <div className="text-2xl font-bold text-white">{result.originalityScore}%</div>
                    {result.shouldRegister && (
                      <p className="text-green-400 text-sm mt-2">✓ Recommended for registration</p>
                    )}
                  </div>
                )}

                {result.assets && result.assets[0]?.ipfsCid && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">IPFS CID</label>
                    <code className="block px-4 py-2 bg-slate-900 rounded text-blue-400 text-xs break-all">
                      {result.assets[0].ipfsCid}
                    </code>
                  </div>
                )}
              </div>
            )}

            {!loading && !result && (
              <p className="text-slate-500 text-center py-12">Submit a request to see results</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
