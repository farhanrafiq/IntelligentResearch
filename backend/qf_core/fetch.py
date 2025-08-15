"""
Content Fetcher - Fetches web content with httpx
"""

import asyncio
import httpx
import logging
from typing import List, Dict, Any
from datetime import datetime

logger = logging.getLogger(__name__)

class ContentFetcher:
    """Fetches content from URLs asynchronously"""
    
    def __init__(self):
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }
        self.timeout = 8.0  # 8 seconds per URL
        self.max_total_time = 20.0  # 20 seconds cap total
    
    async def fetch_all(self, search_results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Fetch content from all URLs
        
        Args:
            search_results: List of search results with URLs
            
        Returns:
            List of fetched content
        """
        start_time = datetime.now()
        fetched_content = []
        
        async with httpx.AsyncClient(headers=self.headers, timeout=self.timeout) as client:
            tasks = []
            for result in search_results[:10]:  # Limit to top 10 URLs
                tasks.append(self._fetch_single(client, result))
            
            # Fetch with timeout
            try:
                results = await asyncio.wait_for(
                    asyncio.gather(*tasks, return_exceptions=True),
                    timeout=self.max_total_time
                )
                
                for result in results:
                    if isinstance(result, dict) and result.get("content"):
                        fetched_content.append(result)
                        
            except asyncio.TimeoutError:
                logger.warning("Fetch timeout reached")
        
        elapsed = (datetime.now() - start_time).total_seconds()
        logger.info(f"Fetched {len(fetched_content)} pages in {elapsed:.2f}s")
        
        return fetched_content
    
    async def _fetch_single(self, client: httpx.AsyncClient, search_result: Dict[str, Any]) -> Dict[str, Any]:
        """Fetch a single URL"""
        url = search_result.get("url", "")
        
        try:
            response = await client.get(url)
            
            if response.status_code == 200:
                return {
                    "url": url,
                    "title": search_result.get("title", ""),
                    "domain": search_result.get("domain", ""),
                    "content": response.text,
                    "content_type": response.headers.get("content-type", "")
                }
            else:
                logger.warning(f"Failed to fetch {url}: {response.status_code}")
                return {}
                
        except Exception as e:
            logger.error(f"Error fetching {url}: {str(e)}")
            return {}