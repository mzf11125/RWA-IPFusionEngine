#!/bin/bash
# RWA-IPFusion Engine Demo Script
# This script demonstrates the full workflow of the system

set -e

API_BASE="${NEXT_PUBLIC_APP_URL:-http://localhost:3000}"

echo "🚀 RWA-IPFusion Engine Demo"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check if server is running
echo "📡 Checking if server is running..."
if ! curl -s "$API_BASE" > /dev/null; then
    echo "❌ Error: Server is not running at $API_BASE"
    echo "   Start the server with: pnpm dev"
    exit 1
fi
echo "✓ Server is running"
echo ""

# Demo 1: Generate AI content and auto-register to Story Protocol
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "DEMO 1: AI Generation + Story Protocol Registration"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Generating: 'A futuristic modular cafe kiosk in a cyberpunk city'"
echo ""

GENERATE_RESPONSE=$(curl -s -X POST "$API_BASE/api/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "mode": "text2image",
    "prompt": "A futuristic modular cafe kiosk in a cyberpunk city at sunset, photorealistic, 4k",
    "options": {
      "name": "Cyberpunk Cafe Kiosk",
      "description": "AI-generated futuristic cafe design for RWA tokenization",
      "category": "Digital Art",
      "tags": ["architecture", "cyberpunk", "cafe"]
    }
  }')

JOB_ID=$(echo $GENERATE_RESPONSE | jq -r '.jobId')
echo "✓ Generation job created: $JOB_ID"
echo ""

# Poll for completion
echo "⏳ Waiting for generation to complete (this may take 30-60 seconds)..."
for i in {1..60}; do
    STATUS_RESPONSE=$(curl -s "$API_BASE/api/status/$JOB_ID")
    STATUS=$(echo $STATUS_RESPONSE | jq -r '.status')
    
    if [ "$STATUS" = "COMPLETED" ]; then
        echo ""
        echo "✓ Generation completed!"
        echo ""
        echo "Results:"
        echo "  Output URL: $(echo $STATUS_RESPONSE | jq -r '.outputUrl')"
        echo "  Story Asset ID: $(echo $STATUS_RESPONSE | jq -r '.storyAssetId')"
        echo "  IPFS CID: $(echo $STATUS_RESPONSE | jq -r '.assets[0].ipfsCid')"
        break
    elif [ "$STATUS" = "FAILED" ]; then
        echo ""
        echo "❌ Generation failed: $(echo $STATUS_RESPONSE | jq -r '.error')"
        exit 1
    fi
    
    echo -n "."
    sleep 5
done

echo ""
echo ""

# Demo 2: Verify content originality
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "DEMO 2: Content Originality Verification"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Verifying: Sample artwork URL"
echo ""

VERIFY_RESPONSE=$(curl -s -X POST "$API_BASE/api/verify" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://picsum.photos/800/600",
    "metadata": {
      "title": "Sample Artwork",
      "creator": "Demo User"
    }
  }')

VERIFY_JOB_ID=$(echo $VERIFY_RESPONSE | jq -r '.jobId')
echo "✓ Verification job created: $VERIFY_JOB_ID"
echo ""

echo "⏳ Waiting for verification to complete..."
for i in {1..60}; do
    VERIFY_STATUS=$(curl -s "$API_BASE/api/status/$VERIFY_JOB_ID")
    STATUS=$(echo $VERIFY_STATUS | jq -r '.status')
    
    if [ "$STATUS" = "COMPLETED" ]; then
        echo ""
        echo "✓ Verification completed!"
        echo ""
        echo "Results:"
        echo "  Originality Score: $(echo $VERIFY_STATUS | jq -r '.originalityScore')%"
        echo "  Is Original: $(echo $VERIFY_STATUS | jq -r '.isOriginal')"
        echo "  Should Register: $(echo $VERIFY_STATUS | jq -r '.shouldRegister')"
        break
    elif [ "$STATUS" = "FAILED" ]; then
        echo ""
        echo "❌ Verification failed"
        break
    fi
    
    echo -n "."
    sleep 5
done

echo ""
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Demo Complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Next steps:"
echo "  - View dashboard: $API_BASE/dashboard"
echo "  - Check job status: pnpm cli status --job-id <jobId>"
echo "  - View API docs: $API_BASE/api/generate (GET request)"
echo ""
