#!/bin/bash
# Install Python dependencies and start Q-Eli S1 backend

echo "Installing Q-Eli S1 backend dependencies..."
pip install -q -r backend/requirements.txt

echo "Starting Q-Eli S1 backend on port 8000..."
cd backend && python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload