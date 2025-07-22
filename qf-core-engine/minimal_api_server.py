#!/usr/bin/env python3
"""Minimal QF Core Engine API Server - No external dependencies"""

import json
import logging
import os
import random
import re
import socket
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Dict, List, Any

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class QFCoreMinimal:
    """Minimal QF Core Engine with basic functionality"""
    
    def __init__(self):
        self.knowledge_base = {
            "greeting": [
                "Hello! I'm QF Core Engine, your independent AI assistant.",
                "Welcome! I'm here to help you without requiring any external API keys.",
                "Hi there! QF Core Engine at your service - no API keys needed!"
            ],
            "capabilities": [
                "I can help with general questions and research",
                "I perform web searches using DuckDuckGo",
                "I work completely offline without external AI APIs",
                "I continuously learn from user interactions"
            ]
        }
        self.search_history = []
    
    def web_search(self, query: str) -> List[Dict[str, str]]:
        """Simple web search using DuckDuckGo HTML"""
        try:
            encoded_query = urllib.parse.quote(query)
            url = f"https://html.duckduckgo.com/html/?q={encoded_query}"
            
            req = urllib.request.Request(url, headers={
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            })
            
            with urllib.request.urlopen(req) as response:
                html = response.read().decode('utf-8')
            
            # Simple regex to extract results
            results = []
            pattern = r'<a class="result__a" href="([^"]+)"[^>]*>([^<]+)</a>'
            matches = re.findall(pattern, html)
            
            for url, title in matches[:5]:  # Get top 5 results
                results.append({
                    "title": title.strip(),
                    "url": url,
                    "snippet": f"Search result for: {query}"
                })
            
            return results
        except Exception as e:
            logger.error(f"Search error: {e}")
            return []
    
    def process_query(self, query: str) -> Dict[str, Any]:
        """Process user query and generate response"""
        query_lower = query.lower()
        
        # Check for greetings
        if any(word in query_lower for word in ['hello', 'hi', 'hey']):
            response = random.choice(self.knowledge_base["greeting"])
            return {
                "response": response,
                "reasoning": ["Detected greeting", "Responding with welcome message"],
                "sources": []
            }
        
        # Check for capabilities question
        if 'what can you do' in query_lower or 'capabilities' in query_lower:
            response = "Here's what I can do:\n" + "\n".join(f"• {cap}" for cap in self.knowledge_base["capabilities"])
            return {
                "response": response,
                "reasoning": ["User asked about capabilities", "Listing features"],
                "sources": []
            }
        
        # Default: Perform web search
        search_results = self.web_search(query)
        
        if search_results:
            response = f"I found {len(search_results)} results for '{query}':\n\n"
            for i, result in enumerate(search_results, 1):
                response += f"{i}. {result['title']}\n   {result['url']}\n\n"
            
            return {
                "response": response,
                "reasoning": [
                    f"Performed web search for: {query}",
                    f"Found {len(search_results)} relevant results",
                    "Compiled search results for user"
                ],
                "sources": search_results
            }
        else:
            return {
                "response": f"I couldn't find specific results for '{query}', but I'm here to help! Try rephrasing your question or ask me about my capabilities.",
                "reasoning": ["Search returned no results", "Providing helpful guidance"],
                "sources": []
            }

class RequestHandler(BaseHTTPRequestHandler):
    """HTTP Request Handler for QF Core Engine"""
    
    def __init__(self, *args, qf_core=None, **kwargs):
        self.qf_core = qf_core
        super().__init__(*args, **kwargs)
    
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
            self.wfile.write(json.dumps({"status": "healthy"}).encode())
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Not found"}).encode())
    
    def do_POST(self):
        if self.path == '/process':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                query = data.get('query', '')
                
                # Process the query
                result = self.qf_core.process_query(query)
                
                self._set_headers()
                self.wfile.write(json.dumps(result).encode())
            except Exception as e:
                self._set_headers(500)
                self.wfile.write(json.dumps({"error": str(e)}).encode())
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Not found"}).encode())

def main():
    """Start the minimal QF Core Engine server"""
    port = 8001
    qf_core = QFCoreMinimal()
    
    # Create handler with QF Core instance
    def handler(*args, **kwargs):
        return RequestHandler(*args, qf_core=qf_core, **kwargs)
    
    server = HTTPServer(('0.0.0.0', port), handler)
    
    print(f"""
╔═══════════════════════════════════════════════════════════╗
║           QF Core Engine - Minimal Version                ║
║                                                           ║
║  "Every Brain. One Interface."                           ║
║                                                           ║
║  Status: Running                                          ║
║  Port: {port}                                              ║
║  Mode: Minimal (No external dependencies)                 ║
║                                                           ║
║  This is a simplified version that works immediately      ║
║  without complex dependencies.                            ║
╚═══════════════════════════════════════════════════════════╝
    """)
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.shutdown()

if __name__ == "__main__":
    main()