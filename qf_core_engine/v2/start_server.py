#!/usr/bin/env python3
"""Start QF Core Engine v2 server"""

import subprocess
import sys
import os
from pathlib import Path

def main():
    """Start the QF Core Engine v2 server"""
    # Change to v2 directory
    v2_dir = Path(__file__).parent
    os.chdir(v2_dir)
    
    print("""
╔═══════════════════════════════════════════════════════════╗
║           QF Core Engine v2 - Ultra Reasoning             ║
║                                                           ║
║  "Every Brain. One Interface."                           ║
║                                                           ║
║  Features:                                                ║
║  • Multi-stage reasoning pipeline                         ║
║  • Web retrieval from 20+ sources                         ║
║  • Advanced logic and math capabilities                   ║
║  • Self-training architecture                             ║
║  • No external LLM APIs required                          ║
║                                                           ║
║  Starting server on port 8001...                          ║
╚═══════════════════════════════════════════════════════════╝
    """)
    
    # Start FastAPI server
    subprocess.run([
        sys.executable, 
        "-m", 
        "uvicorn", 
        "api:app",
        "--host", "0.0.0.0",
        "--port", "8001",
        "--reload"
    ])

if __name__ == "__main__":
    main()