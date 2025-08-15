"""
Content Extractor - Extracts and cleans text from HTML
"""

import re
import logging
from typing import List, Dict, Any
from bs4 import BeautifulSoup
import trafilatura

logger = logging.getLogger(__name__)

class ContentExtractor:
    """Extracts and cleans content from HTML"""
    
    def __init__(self):
        self.chunk_size = 900  # tokens
        self.chunk_overlap = 150
    
    async def extract_all(self, fetched_content: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Extract text from all fetched content
        
        Args:
            fetched_content: List of fetched HTML content
            
        Returns:
            List of text chunks
        """
        all_chunks = []
        
        for content in fetched_content:
            chunks = await self._extract_single(content)
            all_chunks.extend(chunks)
        
        # Deduplicate by similarity
        deduped = self._deduplicate_chunks(all_chunks)
        
        logger.info(f"Extracted {len(deduped)} chunks from {len(fetched_content)} pages")
        return deduped
    
    async def _extract_single(self, content: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Extract text from a single page"""
        html = content.get("content", "")
        url = content.get("url", "")
        title = content.get("title", "")
        domain = content.get("domain", "")
        
        # Try trafilatura first
        text = None
        try:
            text = trafilatura.extract(html)
        except:
            pass
        
        # Fallback to BeautifulSoup
        if not text:
            try:
                soup = BeautifulSoup(html, "html.parser")
                
                # Remove script and style elements
                for script in soup(["script", "style"]):
                    script.decompose()
                
                text = soup.get_text()
                
                # Clean up text
                lines = (line.strip() for line in text.splitlines())
                chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
                text = ' '.join(chunk for chunk in chunks if chunk)
                
            except Exception as e:
                logger.error(f"Error extracting text: {str(e)}")
                return []
        
        if not text:
            return []
        
        # Chunk the text
        chunks = self._chunk_text(text)
        
        # Add metadata to each chunk
        result_chunks = []
        for i, chunk in enumerate(chunks):
            result_chunks.append({
                "text": chunk,
                "url": url,
                "title": title,
                "domain": domain,
                "chunk_index": i
            })
        
        return result_chunks
    
    def _chunk_text(self, text: str) -> List[str]:
        """Chunk text into overlapping segments"""
        words = text.split()
        chunks = []
        
        # Estimate tokens (roughly 1.3 words per token)
        words_per_chunk = int(self.chunk_size / 1.3)
        overlap_words = int(self.chunk_overlap / 1.3)
        
        i = 0
        while i < len(words):
            chunk_words = words[i:i + words_per_chunk]
            chunks.append(' '.join(chunk_words))
            i += words_per_chunk - overlap_words
        
        return chunks
    
    def _deduplicate_chunks(self, chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Remove duplicate chunks based on similarity"""
        # Simple deduplication based on exact text match
        seen_texts = set()
        unique_chunks = []
        
        for chunk in chunks:
            text = chunk.get("text", "")
            
            # Normalize text for comparison
            normalized = re.sub(r'\s+', ' ', text.lower().strip())
            
            if normalized not in seen_texts and len(normalized) > 50:
                seen_texts.add(normalized)
                unique_chunks.append(chunk)
        
        return unique_chunks