#!/usr/bin/env python3
"""
Simple launcher for QF Core Engine
This creates a minimal version without heavy ML dependencies
"""

import subprocess
import sys
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def install_minimal_requirements():
    """Install minimal requirements for the engine"""
    minimal_packages = [
        'fastapi==0.104.1',
        'uvicorn==0.24.0',
        'httpx==0.25.1',
        'beautifulsoup4==4.12.2',
        'duckduckgo-search==3.9.5',
        'scikit-learn==1.3.2',
        'pydantic==2.5.0'
    ]
    
    for package in minimal_packages:
        logger.info(f"Installing {package}...")
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', package])

if __name__ == "__main__":
    logger.info("Starting QF Core Engine setup...")
    
    # Install minimal requirements
    install_minimal_requirements()
    
    logger.info("Setup complete! Starting API server...")
    
    # Start the API server
    import uvicorn
    from api_server import app
    
    uvicorn.run(app, host="0.0.0.0", port=8001)