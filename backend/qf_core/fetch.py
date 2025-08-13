"""Fetch and download web pages with timeout and size limits"""
import httpx
import asyncio
from typing import Optional, Dict, Any
from .startup import load_config

async def fetch_page(url: str) -> Optional[str]:
    """
    Fetch HTML content from URL
    Returns HTML string or None on error
    """
    config = load_config()
    fetch_config = config["fetch"]
    
    try:
        async with httpx.AsyncClient(
            timeout=fetch_config["timeout_per_request"],
            headers=fetch_config["headers"],
            follow_redirects=True
        ) as client:
            response = await client.get(url)
            
            # Check size limit
            content_length = response.headers.get('content-length')
            if content_length:
                if int(content_length) > fetch_config["max_size_mb"] * 1024 * 1024:
                    print(f"Page too large: {url}")
                    return None
            
            # Check if HTML content
            content_type = response.headers.get('content-type', '')
            if 'text/html' not in content_type and 'text/plain' not in content_type:
                print(f"Non-HTML content: {url}")
                return None
                
            return response.text
            
    except Exception as e:
        print(f"Fetch error for {url}: {e}")
        return None

async def fetch_multiple(urls: list) -> Dict[str, str]:
    """
    Fetch multiple URLs concurrently
    Returns dict of {url: html_content}
    """
    config = load_config()
    global_timeout = config["fetch"]["global_timeout"]
    
    async def fetch_with_timeout(url):
        try:
            return url, await asyncio.wait_for(fetch_page(url), timeout=global_timeout/len(urls))
        except asyncio.TimeoutError:
            return url, None
    
    tasks = [fetch_with_timeout(url) for url in urls]
    results = await asyncio.gather(*tasks)
    
    # Filter out None results
    return {url: content for url, content in results if content is not None}