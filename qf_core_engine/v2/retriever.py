"""Web Retriever - DuckDuckGo/Brave scraper"""

import re
import time
import requests
from typing import List, Dict
from bs4 import BeautifulSoup
from urllib.parse import quote_plus, urlparse, unquote, parse_qs

class WebRetriever:
    """Retrieve web content using DuckDuckGo HTML scraping (no API needed)"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
        
    def search(self, query: str, max_results: int = 20) -> List[Dict[str, str]]:
        """Search and return top results"""
        results = []
        
        # Try multiple search engines
        results.extend(self._search_duckduckgo(query, max_results))
        
        # If we need more results, try other sources
        if len(results) < max_results:
            results.extend(self._search_searx(query, max_results - len(results)))
            
        return results[:max_results]
        
    def _extract_actual_url(self, ddg_url: str) -> str:
        """Extract the actual URL from DuckDuckGo redirect URL"""
        if not ddg_url:
            return ddg_url
            
        # Handle DuckDuckGo redirect URLs (//duckduckgo.com/l/?uddg=...)
        if 'duckduckgo.com/l/' in ddg_url:
            try:
                # Fix URL if it starts with //
                if ddg_url.startswith('//'):
                    ddg_url = 'https:' + ddg_url
                    
                # Parse the URL and extract the uddg parameter
                parsed = urlparse(ddg_url)
                params = parse_qs(parsed.query)
                
                if 'uddg' in params and params['uddg']:
                    # Return the decoded actual URL
                    return unquote(params['uddg'][0])
            except Exception as e:
                print(f"Failed to extract actual URL from {ddg_url}: {e}")
                
        return ddg_url
    
    def _search_duckduckgo(self, query: str, max_results: int) -> List[Dict[str, str]]:
        """Scrape DuckDuckGo HTML results"""
        results = []
        
        try:
            url = f"https://html.duckduckgo.com/html/?q={quote_plus(query)}"
            response = self.session.get(url, timeout=10)
            
            if response.status_code == 200:
                soup = BeautifulSoup(response.text, 'html.parser')
                
                # Find result links
                for result in soup.find_all('div', class_='result'):
                    title_elem = result.find('a', class_='result__a')
                    snippet_elem = result.find('a', class_='result__snippet')
                    
                    if title_elem and snippet_elem:
                        title = title_elem.get_text(strip=True)
                        raw_url = title_elem.get('href', '')
                        # Extract the actual URL from DuckDuckGo redirect
                        url = self._extract_actual_url(raw_url)
                        snippet = snippet_elem.get_text(strip=True)
                        
                        # Extract domain
                        domain = urlparse(url).netloc if url else ''
                        
                        results.append({
                            'title': title,
                            'url': url,
                            'snippet': snippet,
                            'domain': domain,
                            'source': 'duckduckgo'
                        })
                        
                        if len(results) >= max_results:
                            break
                            
        except Exception as e:
            print(f"DuckDuckGo search error: {e}")
            
        return results
        
    def _search_searx(self, query: str, max_results: int) -> List[Dict[str, str]]:
        """Try public Searx instances"""
        results = []
        
        # Public Searx instances (may change)
        searx_instances = [
            "https://searx.be",
            "https://searx.info", 
            "https://searx.xyz"
        ]
        
        for instance in searx_instances:
            try:
                url = f"{instance}/search?q={quote_plus(query)}&format=json"
                response = self.session.get(url, timeout=5)
                
                if response.status_code == 200:
                    data = response.json()
                    
                    for result in data.get('results', [])[:max_results]:
                        results.append({
                            'title': result.get('title', ''),
                            'url': result.get('url', ''),
                            'snippet': result.get('content', ''),
                            'domain': urlparse(result.get('url', '')).netloc,
                            'source': 'searx'
                        })
                        
                    if results:
                        break
                        
            except Exception:
                continue
                
        return results
        
    def fetch_page_content(self, url: str) -> str:
        """Fetch full page content"""
        try:
            response = self.session.get(url, timeout=10)
            if response.status_code == 200:
                return response.text
        except Exception as e:
            print(f"Failed to fetch {url}: {e}")
            
        return ""
        
    def extract_text_from_html(self, html: str) -> str:
        """Extract clean text from HTML"""
        try:
            soup = BeautifulSoup(html, 'html.parser')
            
            # Remove script and style tags
            for script in soup(['script', 'style']):
                script.decompose()
                
            # Get text
            text = soup.get_text()
            
            # Clean up whitespace
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text = ' '.join(chunk for chunk in chunks if chunk)
            
            return text[:5000]  # Limit to 5000 chars
            
        except Exception:
            return ""