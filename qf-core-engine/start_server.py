#!/usr/bin/env python3
"""Startup script for QF Core Engine server"""

import subprocess
import sys
import os
from pathlib import Path

def install_dependencies():
    """Install required Python packages"""
    print("Installing QF Core Engine dependencies...")
    requirements_file = Path(__file__).parent / "requirements.txt"
    
    subprocess.check_call([
        sys.executable, "-m", "pip", "install", "-r", str(requirements_file), "--quiet"
    ])
    
    # Download spaCy model
    print("Downloading spaCy language model...")
    subprocess.check_call([
        sys.executable, "-m", "spacy", "download", "en_core_web_sm", "--quiet"
    ])

def start_server():
    """Start the FastAPI server"""
    print("\n" + "="*50)
    print("Starting QF Core Engine...")
    print("Every Brain. One Interface.")
    print("="*50 + "\n")
    
    # Change to the qf-core-engine directory
    os.chdir(Path(__file__).parent)
    
    # Start the server
    subprocess.run([
        sys.executable, "-m", "uvicorn", 
        "api_server:app", 
        "--host", "0.0.0.0", 
        "--port", "8001",  # Different port from main app
        "--reload"
    ])

if __name__ == "__main__":
    try:
        # Install dependencies on first run
        if not (Path(__file__).parent / "models").exists():
            install_dependencies()
        
        # Start the server
        start_server()
    except KeyboardInterrupt:
        print("\nQF Core Engine shutting down...")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)