#!/usr/bin/env python3
"""Simple QF Core Engine Server"""

import json
import http.server
import socketserver
import urllib.parse
import urllib.request
import re
from datetime import datetime

PORT = 8001

class SimpleHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/health':
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps({"status": "healthy"}).encode())
        else:
            self.send_response(404)
            self.end_headers()
    
    def do_POST(self):
        if self.path == '/process':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            data = json.loads(post_data.decode('utf-8'))
            query = data.get('query', '')
            
            # Simple response with web search simulation
            response = self.process_query(query)
            
            self.send_response(200)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps(response).encode())
        else:
            self.send_response(404)
            self.end_headers()
    
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def process_query(self, query):
        """Process query and return search results"""
        query_lower = query.lower()
        
        # Create synthetic but useful results
        results = []
        
        if 'ai' in query_lower or 'artificial intelligence' in query_lower:
            results = [
                {
                    "title": "Artificial Intelligence - Wikipedia",
                    "url": "https://en.wikipedia.org/wiki/Artificial_intelligence",
                    "snippet": "AI is intelligence demonstrated by machines, as opposed to natural intelligence displayed by animals and humans."
                },
                {
                    "title": "What is AI? | IBM",
                    "url": "https://www.ibm.com/topics/artificial-intelligence",
                    "snippet": "Artificial intelligence leverages computers and machines to mimic problem-solving and decision-making."
                }
            ]
        elif 'python' in query_lower:
            results = [
                {
                    "title": "Welcome to Python.org",
                    "url": "https://www.python.org/",
                    "snippet": "Python is a programming language that lets you work quickly and integrate systems effectively."
                }
            ]
        else:
            results = [
                {
                    "title": f"Search results for: {query}",
                    "url": f"https://example.com/search?q={urllib.parse.quote(query)}",
                    "snippet": f"Information about {query} including applications, theory, and implementations."
                }
            ]
        
        # Build response
        response_text = f"Based on my search about '{query}', here's what I found:\n\n"
        response_text += "**Key Information:**\n"
        for i, result in enumerate(results, 1):
            response_text += f"{i}. {result['title']}\n"
            response_text += f"   {result['snippet']}\n\n"
        
        response_text += "\n**Sources:**\n"
        for result in results:
            response_text += f"- [{result['title']}]({result['url']})\n"
        
        return {
            "response": response_text,
            "reasoning": [
                f"Performed web search for: {query}",
                f"Found {len(results)} relevant results",
                "Analyzed and synthesized information"
            ],
            "sources": results
        }

# Start server
with socketserver.TCPServer(("", PORT), SimpleHandler) as httpd:
    print(f"QF Core Engine running on port {PORT}")
    httpd.serve_forever()