"""Text Cleaner - Extract clean text from web pages"""

import re
from typing import Optional
from bs4 import BeautifulSoup

class TextCleaner:
    """Clean and extract main content from HTML"""
    
    def __init__(self):
        # Tags to remove completely
        self.remove_tags = ['script', 'style', 'meta', 'link', 'noscript', 'header', 'footer', 'nav']
        
        # Tags that often contain main content
        self.content_tags = ['article', 'main', 'section', 'div', 'p']
        
    def clean(self, html: str, url: str = "") -> str:
        """Extract clean text from HTML"""
        if not html:
            return ""
            
        try:
            soup = BeautifulSoup(html, 'html.parser')
            
            # Remove unwanted tags
            for tag in self.remove_tags:
                for element in soup.find_all(tag):
                    element.decompose()
                    
            # Try to find main content
            main_content = self._find_main_content(soup)
            
            if main_content:
                text = self._extract_text(main_content)
            else:
                text = self._extract_text(soup)
                
            # Clean the text
            text = self._clean_text(text)
            
            return text
            
        except Exception as e:
            print(f"Error cleaning HTML: {e}")
            return ""
            
    def _find_main_content(self, soup: BeautifulSoup) -> Optional[BeautifulSoup]:
        """Try to identify main content area"""
        
        # Look for article tag first
        article = soup.find('article')
        if article:
            return article
            
        # Look for main tag
        main = soup.find('main')
        if main:
            return main
            
        # Look for content divs
        content_patterns = ['content', 'main', 'article', 'post', 'entry', 'text']
        
        for pattern in content_patterns:
            # Check id
            element = soup.find(attrs={'id': re.compile(pattern, re.I)})
            if element and len(element.get_text(strip=True)) > 100:
                return element
                
            # Check class
            element = soup.find(attrs={'class': re.compile(pattern, re.I)})
            if element and len(element.get_text(strip=True)) > 100:
                return element
                
        # Find largest text block
        return self._find_largest_text_block(soup)
        
    def _find_largest_text_block(self, soup: BeautifulSoup) -> Optional[BeautifulSoup]:
        """Find the element with the most text content"""
        max_length = 0
        best_element = None
        
        for tag in self.content_tags:
            for element in soup.find_all(tag):
                text_length = len(element.get_text(strip=True))
                if text_length > max_length:
                    max_length = text_length
                    best_element = element
                    
        return best_element if max_length > 100 else None
        
    def _extract_text(self, element: BeautifulSoup) -> str:
        """Extract text from element"""
        # Get all text
        texts = []
        
        for elem in element.find_all(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'td', 'th']):
            text = elem.get_text(strip=True)
            if text and len(text) > 20:  # Skip very short text
                texts.append(text)
                
        return '\n'.join(texts)
        
    def _clean_text(self, text: str) -> str:
        """Clean extracted text"""
        # Remove extra whitespace
        text = re.sub(r'\s+', ' ', text)
        
        # Remove special characters but keep punctuation
        text = re.sub(r'[^\w\s\.\,\!\?\:\;\-\(\)\[\]\{\}\"\']+', ' ', text)
        
        # Fix spacing around punctuation
        text = re.sub(r'\s+([.,!?;:])', r'\1', text)
        
        # Remove repeated punctuation
        text = re.sub(r'([.,!?;:])\1+', r'\1', text)
        
        # Limit length
        if len(text) > 5000:
            text = text[:5000] + "..."
            
        return text.strip()