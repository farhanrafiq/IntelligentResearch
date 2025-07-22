"""Web search module for QF Core Engine"""

import requests
from bs4 import BeautifulSoup
import html2text
from typing import List, Dict, Optional
import re
from urllib.parse import quote_plus, urlparse
import time
import logging
from config import SEARCH_ENGINES, MAX_SEARCH_RESULTS, REQUEST_TIMEOUT, USER_AGENT

logger = logging.getLogger(__name__)

class WebSearcher:
    def __init__(self):
        self.headers = {
            'User-Agent': USER_AGENT,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1'
        }
        self.h2t = html2text.HTML2Text()
        self.h2t.ignore_links = False
        self.h2t.ignore_images = True
        self.h2t.ignore_emphasis = False
        self.h2t.body_width = 0

    def search(self, query: str, engine: str = "duckduckgo") -> List[Dict[str, str]]:
        """Search the web and return results"""
        try:
            if engine not in SEARCH_ENGINES:
                engine = "duckduckgo"
            
            search_url = SEARCH_ENGINES[engine] + quote_plus(query)
            response = requests.get(search_url, headers=self.headers, timeout=REQUEST_TIMEOUT)
            response.raise_for_status()
            
            if engine == "duckduckgo":
                return self._parse_duckduckgo(response.text)
            elif engine == "google":
                return self._parse_google(response.text)
            elif engine == "brave":
                return self._parse_brave(response.text)
            
        except Exception as e:
            logger.error(f"Search error with {engine}: {str(e)}")
            # Try fallback engine
            if engine != "duckduckgo":
                return self.search(query, "duckduckgo")
            return []

    def _parse_duckduckgo(self, html: str) -> List[Dict[str, str]]:
        """Parse DuckDuckGo search results"""
        soup = BeautifulSoup(html, 'html.parser')
        results = []
        
        for result in soup.find_all('div', class_='result'):
            link_elem = result.find('a', class_='result__a')
            if link_elem:
                url = link_elem.get('href', '')
                title = link_elem.get_text(strip=True)
                snippet = result.find('a', class_='result__snippet')
                snippet_text = snippet.get_text(strip=True) if snippet else ''
                
                if url and title:
                    results.append({
                        'url': url,
                        'title': title,
                        'snippet': snippet_text
                    })
                    
                if len(results) >= MAX_SEARCH_RESULTS:
                    break
        
        return results

    def _parse_google(self, html: str) -> List[Dict[str, str]]:
        """Parse Google search results"""
        soup = BeautifulSoup(html, 'html.parser')
        results = []
        
        for g in soup.find_all('div', class_='g'):
            link = g.find('a')
            if link and link.get('href'):
                url = link.get('href')
                title = g.find('h3')
                title_text = title.get_text(strip=True) if title else ''
                snippet = g.find('span', class_='st') or g.find('div', class_='VwiC3b')
                snippet_text = snippet.get_text(strip=True) if snippet else ''
                
                if url.startswith('http') and title_text:
                    results.append({
                        'url': url,
                        'title': title_text,
                        'snippet': snippet_text
                    })
                    
                if len(results) >= MAX_SEARCH_RESULTS:
                    break
        
        return results

    def _parse_brave(self, html: str) -> List[Dict[str, str]]:
        """Parse Brave search results"""
        soup = BeautifulSoup(html, 'html.parser')
        results = []
        
        for item in soup.find_all('div', class_='snippet'):
            link = item.find('a', class_='result-header')
            if link:
                url = link.get('href', '')
                title = link.get_text(strip=True)
                desc = item.find('div', class_='snippet-description')
                snippet = desc.get_text(strip=True) if desc else ''
                
                if url and title:
                    results.append({
                        'url': url,
                        'title': title,
                        'snippet': snippet
                    })
                    
                if len(results) >= MAX_SEARCH_RESULTS:
                    break
        
        return results

    def fetch_content(self, url: str) -> Optional[str]:
        """Fetch and extract text content from a URL"""
        try:
            response = requests.get(url, headers=self.headers, timeout=REQUEST_TIMEOUT)
            response.raise_for_status()
            
            # Try newspaper3k first
            try:
                from newspaper import Article
                article = Article(url)
                article.download(html=response.text)
                article.parse()
                if article.text:
                    return self._clean_text(article.text)
            except:
                pass
            
            # Fallback to BeautifulSoup
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Remove script and style elements
            for script in soup(["script", "style"]):
                script.decompose()
            
            # Try to find main content areas
            content_areas = soup.find_all(['article', 'main', 'div'], class_=re.compile('content|article|post|entry'))
            if content_areas:
                text = ' '.join([area.get_text() for area in content_areas])
            else:
                text = soup.get_text()
            
            # Convert to markdown
            html_content = str(soup)
            markdown_text = self.h2t.handle(html_content)
            
            return self._clean_text(markdown_text or text)
            
        except Exception as e:
            logger.error(f"Error fetching {url}: {str(e)}")
            return None

    def _clean_text(self, text: str) -> str:
        """Clean and normalize text"""
        # Remove excessive whitespace
        text = re.sub(r'\s+', ' ', text)
        # Remove very short lines
        lines = [line.strip() for line in text.split('\n') if len(line.strip()) > 20]
        text = '\n'.join(lines)
        # Limit length
        if len(text) > 10000:
            text = text[:10000] + "..."
        return text.strip()

    def search_and_extract(self, query: str) -> List[Dict[str, str]]:
        """Search and extract content from top results"""
        results = self.search(query)
        extracted_results = []
        
        for result in results[:MAX_SEARCH_RESULTS]:
            content = self.fetch_content(result['url'])
            if content:
                extracted_results.append({
                    'url': result['url'],
                    'title': result['title'],
                    'snippet': result['snippet'],
                    'content': content
                })
                time.sleep(0.5)  # Be polite to servers
        
        return extracted_results