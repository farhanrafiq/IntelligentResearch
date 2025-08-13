"""Web search using DuckDuckGo (no API keys required)"""
from duckduckgo_search import DDGS
from typing import List, Dict, Any
import asyncio
from .startup import load_config

def search_web(query: str, max_results: int = None) -> List[Dict[str, Any]]:
    """
    Search the web using DuckDuckGo
    Returns list of {title, url, snippet}
    """
    config = load_config()
    if max_results is None:
        max_results = config["search"]["max_results"]
    
    results = []
    try:
        with DDGS() as ddgs:
            search_results = ddgs.text(
                query,
                max_results=max_results,
                safesearch=config["search"]["safe_search"]
            )
            
            for r in search_results:
                # Normalize to standard format
                if r.get('href', '').startswith(('http://', 'https://')):
                    results.append({
                        'title': r.get('title', ''),
                        'url': r.get('href', ''),
                        'snippet': r.get('body', '')
                    })
                    
    except Exception as e:
        print(f"Search error: {e}")
        # Return empty results on error
        
    return results

async def search_web_async(query: str, num_results: int = None) -> List[Dict[str, Any]]:
    """Async wrapper for web search"""
    loop = asyncio.get_event_loop()
    return await loop.run_in_executor(None, search_web, query, num_results)