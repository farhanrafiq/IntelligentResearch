#!/bin/bash
# Start script for QF Core Engine (optional Python API)

echo "QF Core Engine Startup Script"
echo "============================="
echo "Note: The Node.js implementation already includes web scraping"
echo "This Python version adds advanced NLP capabilities"
echo ""
echo "Installing minimal dependencies..."

# Install only essential packages
pip install fastapi uvicorn httpx beautifulsoup4 duckduckgo-search --quiet

echo "Starting QF Core Engine API on port 8001..."
cd qf_core_engine
python3 -m uvicorn api_server:app --host 0.0.0.0 --port 8001