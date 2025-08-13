"""Extract and clean text from HTML pages"""
import trafilatura
from bs4 import BeautifulSoup
from typing import List, Dict, Any
import re
import hashlib
from .startup import load_config

def extract_text(html: str, url: str = "") -> str:
    """
    Extract clean text from HTML
    Uses trafilatura with bs4 fallback
    """
    try:
        # Try trafilatura first (best quality)
        text = trafilatura.extract(
            html,
            include_comments=False,
            include_tables=True,
            deduplicate=True,
            url=url
        )
        
        if text and len(text) > 100:
            return text
    except:
        pass
    
    # Fallback to BeautifulSoup
    try:
        soup = BeautifulSoup(html, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "header", "footer"]):
            script.decompose()
        
        # Get text
        text = soup.get_text()
        
        # Clean up whitespace
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = ' '.join(chunk for chunk in chunks if chunk)
        
        return text
    except:
        return ""

def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 150) -> List[str]:
    """
    Split text into overlapping chunks
    """
    if not text:
        return []
    
    words = text.split()
    chunks = []
    
    for i in range(0, len(words), chunk_size - overlap):
        chunk = ' '.join(words[i:i + chunk_size])
        if len(chunk) > 50:  # Minimum chunk size
            chunks.append(chunk)
    
    return chunks

def deduplicate_chunks(chunks: List[Dict[str, Any]], threshold: float = 0.9) -> List[Dict[str, Any]]:
    """
    Remove near-duplicate chunks using simple hash comparison
    """
    seen_hashes = set()
    unique_chunks = []
    
    for chunk_data in chunks:
        # Create a simple hash of normalized text
        text = chunk_data.get('text', '').lower()
        text = re.sub(r'\s+', ' ', text)  # Normalize whitespace
        text_hash = hashlib.md5(text[:500].encode()).hexdigest()  # Hash first 500 chars
        
        if text_hash not in seen_hashes:
            seen_hashes.add(text_hash)
            unique_chunks.append(chunk_data)
    
    return unique_chunks

def process_pages(pages: Dict[str, str]) -> List[Dict[str, Any]]:
    """
    Process multiple pages into chunks
    Returns list of {text, url, source_title}
    """
    config = load_config()
    extract_config = config["extract"]
    
    all_chunks = []
    
    for url, html in pages.items():
        # Extract text
        text = extract_text(html, url)
        
        if not text:
            continue
        
        # Chunk the text
        text_chunks = chunk_text(
            text,
            extract_config["chunk_size"],
            extract_config["chunk_overlap"]
        )
        
        # Limit chunks per page
        text_chunks = text_chunks[:extract_config["max_chunks_per_page"]]
        
        # Add metadata
        for chunk in text_chunks:
            all_chunks.append({
                'text': chunk,
                'url': url,
                'source_title': url.split('/')[2] if '/' in url else url  # Domain as title
            })
    
    # Deduplicate
    all_chunks = deduplicate_chunks(all_chunks)
    
    return all_chunks