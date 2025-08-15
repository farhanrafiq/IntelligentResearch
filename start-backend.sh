#!/bin/bash

# Start Q-Eli S1 Backend Server

echo "Starting Q-Eli S1 Backend..."

# Install Python dependencies if needed
if ! python -c "import fastapi" 2>/dev/null; then
    echo "Installing Python dependencies..."
    pip install fastapi uvicorn httpx duckduckgo-search trafilatura beautifulsoup4 scikit-learn sympy numpy
fi

# Start the backend server
echo "Starting backend server on port 8000..."
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

echo "Q-Eli S1 Backend started on http://localhost:8000"