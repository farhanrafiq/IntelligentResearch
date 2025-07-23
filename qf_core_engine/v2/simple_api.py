#!/usr/bin/env python3
"""Simplified QF Core Engine v2 API server"""

from http.server import HTTPServer, BaseHTTPRequestHandler
import json
import asyncio
from typing import Dict, Optional
import logging

# Import v2 components
from integration import process_query, record_feedback, run_training_cycle, get_training_status

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class RequestHandler(BaseHTTPRequestHandler):
    """HTTP Request Handler for QF Core Engine v2"""
    
    def _set_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def do_OPTIONS(self):
        self._set_headers()
    
    def do_GET(self):
        if self.path == '/health':
            self._set_headers()
            self.wfile.write(json.dumps({"status": "healthy", "version": "2.0"}).encode())
        elif self.path == '/qf-core/status':
            self._set_headers()
            status = get_training_status()
            self.wfile.write(json.dumps(status).encode())
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
    
    def do_POST(self):
        if self.path == '/qf-core/ask' or self.path == '/process':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length == 0:
                    self._set_headers(400)
                    self.wfile.write(json.dumps({"error": "No content provided"}).encode())
                    return
                    
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                
                query = data.get('query', '')
                mode = data.get('mode', 'normal')
                context = data.get('context', None)
                
                if not query:
                    self._set_headers(400)
                    self.wfile.write(json.dumps({"error": "Query is required"}).encode())
                    return
                
                # Process with v2 pipeline
                result = asyncio.run(process_query(query, mode, context))
                
                self._set_headers()
                self.wfile.write(json.dumps(result).encode())
                
            except Exception as e:
                logger.error(f"Error processing request: {e}")
                self._set_headers(500)
                self.wfile.write(json.dumps({"error": str(e)}).encode())
                
        elif self.path == '/qf-core/feedback':
            try:
                content_length = int(self.headers.get('Content-Length', 0))
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
                
                interaction_id = data.get('interaction_id')
                vote = data.get('vote')
                
                if not interaction_id or not vote:
                    self._set_headers(400)
                    self.wfile.write(json.dumps({"error": "interaction_id and vote are required"}).encode())
                    return
                
                success = record_feedback(interaction_id, vote)
                self._set_headers()
                self.wfile.write(json.dumps({"success": success}).encode())
                
            except Exception as e:
                logger.error(f"Error recording feedback: {e}")
                self._set_headers(500)
                self.wfile.write(json.dumps({"error": str(e)}).encode())
                
        elif self.path == '/qf-core/train':
            try:
                result = run_training_cycle()
                self._set_headers()
                self.wfile.write(json.dumps(result).encode())
            except Exception as e:
                logger.error(f"Error running training: {e}")
                self._set_headers(500)
                self.wfile.write(json.dumps({"error": str(e)}).encode())
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Not found"}).encode())

def main():
    """Start the QF Core Engine v2 server"""
    port = 8001
    
    server = HTTPServer(('0.0.0.0', port), RequestHandler)
    
    print(f"""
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
║  Status: Running                                          ║
║  Port: {port}                                              ║
║  Mode: Simplified (Built-in HTTP server)                  ║
╚═══════════════════════════════════════════════════════════╝
    """)
    
    try:
        logger.info(f"Starting QF Core Engine v2 on port {port}")
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Shutting down QF Core Engine v2...")
        server.shutdown()

if __name__ == "__main__":
    main()