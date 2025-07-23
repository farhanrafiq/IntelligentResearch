"""
QF Core Engine - Self-contained AI Engine with Real Web Scraping and Advanced Reasoning
"""

import asyncio
import json
import logging
import re
from typing import List, Dict, Any, Optional
from datetime import datetime
import hashlib

# Web scraping
import httpx
from bs4 import BeautifulSoup
from duckduckgo_search import DDGS
import trafilatura
import html2text

# NLP and ML
from sentence_transformers import SentenceTransformer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

# Advanced reasoning modules
from .thinker import Thinker

# Import logic engine
try:
    from .logic_engine import LogicalReasoner
    LOGIC_ENGINE_AVAILABLE = True
except ImportError:
    LOGIC_ENGINE_AVAILABLE = False
    logger.warning("Logic engine not available")

# Import QF Architecture Engine
try:
    from .architecture_engine import MemoryManager, TrainingLoop
    ARCHITECTURE_ENGINE_AVAILABLE = True
except ImportError:
    ARCHITECTURE_ENGINE_AVAILABLE = False
    logger.warning("Architecture engine not available")

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class QFCoreEngine:
    """Main engine for processing queries with real web scraping"""
    
    def __init__(self):
        logger.info("Initializing QF Core Engine...")
        
        # Initialize sentence transformer for semantic understanding
        try:
            self.sentence_model = SentenceTransformer('all-MiniLM-L6-v2')
            logger.info("Sentence transformer loaded successfully")
        except Exception as e:
            logger.warning(f"Could not load sentence transformer: {e}")
            self.sentence_model = None
        
        # Initialize HTML to text converter
        self.html_converter = html2text.HTML2Text()
        self.html_converter.ignore_links = False
        self.html_converter.ignore_images = True
        self.html_converter.ignore_emphasis = False
        
        # Initialize TF-IDF for text analysis
        self.tfidf_vectorizer = TfidfVectorizer(
            max_features=1000,
            stop_words='english',
            ngram_range=(1, 2)
        )
        
        # Storage for self-learning
        self.query_history = []
        self.feedback_data = []
        
        # Initialize advanced reasoning engine
        self.thinker = Thinker(sentence_model=self.sentence_model)
        logger.info("Advanced reasoning engine initialized")
        
        # Initialize logic engine if available
        if LOGIC_ENGINE_AVAILABLE:
            self.logic_reasoner = LogicalReasoner()
            logger.info("Ultra-Hyper Logical Reasoning Module (Q-Eli 1.0) initialized")
        else:
            self.logic_reasoner = None
        
        # Initialize QF Architecture Engine if available
        if ARCHITECTURE_ENGINE_AVAILABLE:
            self.memory_manager = MemoryManager()
            self.training_loop = TrainingLoop(interval_hours=1)
            # Start the autonomous training loop
            self.training_loop.start()
            logger.info("QF Architecture Engine initialized and training loop started")
        else:
            self.memory_manager = None
            self.training_loop = None
        
    async def process_query(self, query: str) -> Dict[str, Any]:
        """Process a query with real web search and content analysis"""
        logger.info(f"Processing query: {query}")
        
        try:
            # Step 1: Check if this is a logic query
            if self.logic_reasoner and self._is_logic_query(query):
                logger.info("Detected logic query, routing to Q-Eli 1.0")
                logic_response = self.logic_reasoner.analyze(query)
                
                return {
                    "answer": logic_response,
                    "bullets": self._extract_logic_bullets(logic_response),
                    "sources": [{
                        "title": "Q-Eli 1.0 Ultra-Hyper Logical Reasoning",
                        "url": "#logic-engine",
                        "snippet": "Formal logic analysis using Q-Eli 1.0",
                        "confidence": 1.0
                    }],
                    "contradictions": [],
                    "intent": {"type": "logical_reasoning", "source": "Q-Eli"},
                    "timestamp": datetime.now().isoformat()
                }
            
            # Step 2: Try advanced reasoning
            thinking_result = self.thinker.think(query)
            
            # If high confidence answer from reasoning, use it directly
            if thinking_result.get('confidence', 0) > 0.8 and thinking_result.get('method') != 'needs_search':
                logger.info(f"Using reasoning engine result with confidence {thinking_result['confidence']}")
                
                # Format for compatibility with existing API
                return {
                    "answer": thinking_result['response'],
                    "bullets": thinking_result.get('reasoning', []),
                    "sources": [{
                        "title": "QF Core Engine Reasoning",
                        "url": "#reasoning",
                        "snippet": f"Solved using {thinking_result.get('method', 'reasoning')}",
                        "confidence": thinking_result.get('confidence', 0.9)
                    }],
                    "contradictions": [],
                    "intent": {"type": thinking_result.get('method', 'reasoning'), "source": "internal"},
                    "timestamp": datetime.now().isoformat()
                }
            
            # Step 3: Understand query intent (enhanced)
            intent = self._analyze_query_intent(query)
            logger.info(f"Query intent: {intent}")
            
            # Step 4: Search the web
            search_results = await self._search_web(query)
            logger.info(f"Found {len(search_results)} search results")
            
            # Step 5: Extract and analyze content from top results
            analyzed_content = await self._extract_and_analyze_content(search_results[:5])
            
            # Step 6: Enhance with thinking if we have web content
            if analyzed_content:
                # Get combined text for thinking
                combined_text = ' '.join([c.get('content', '')[:1000] for c in analyzed_content])
                enhanced_thinking = self.thinker.think(query, combined_text)
                
                # If thinking provides better answer, integrate it
                if enhanced_thinking.get('confidence', 0) > 0.5:
                    thinking_response = enhanced_thinking.get('response', '')
                    web_response = self._generate_response(query, intent, analyzed_content)
                    
                    # Combine both responses
                    response = f"**Analysis:** {thinking_response}\n\n**Web Research:**\n{web_response}"
                else:
                    response = self._generate_response(query, intent, analyzed_content)
            else:
                # No web results, use pure thinking
                response = thinking_result.get('response', self._generate_response(query, intent, []))
            
            # Step 7: Extract key points and contradictions
            bullets = self._extract_key_points(analyzed_content)
            contradictions = self._find_contradictions(analyzed_content)
            
            # Step 8: Format sources with confidence scores
            sources = self._format_sources(analyzed_content)
            
            # Add thinking source if used
            if thinking_result.get('confidence', 0) > 0.3:
                sources.insert(0, {
                    "title": "QF Core Engine Analysis",
                    "url": "#analysis",
                    "snippet": f"Internal reasoning: {thinking_result.get('method', 'analysis')}",
                    "confidence": thinking_result.get('confidence', 0.5)
                })
            
            # Store in history for self-learning
            self._store_query(query, response, sources)
            
            # Store in QF Architecture Engine if available
            if self.memory_manager:
                try:
                    # Prepare reasoning trace
                    reasoning_trace = []
                    if thinking_result:
                        reasoning_trace.append(f"Thinking method: {thinking_result.get('method', 'unknown')}")
                        reasoning_trace.extend(thinking_result.get('reasoning', []))
                    
                    # Store interaction
                    interaction_id = self.memory_manager.store_interaction(
                        query=query,
                        output=response,
                        mode='research',  # Can be enhanced to use actual mode
                        reasoning_trace=reasoning_trace,
                        sources=[{'url': s['url'], 'title': s['title']} for s in sources],
                        metadata={
                            'intent': intent,
                            'thinking_enabled': True,
                            'contradictions_found': len(contradictions),
                            'confidence_level': thinking_result.get('confidence', 0.5)
                        }
                    )
                    logger.info(f"Stored interaction {interaction_id} in Architecture Engine")
                except Exception as e:
                    logger.error(f"Failed to store in Architecture Engine: {e}")
            
            return {
                "answer": response,
                "bullets": bullets,
                "sources": sources,
                "contradictions": contradictions,
                "intent": intent,
                "timestamp": datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error processing query: {e}")
            return {
                "answer": f"I encountered an error while searching for information about '{query}'. Please try again.",
                "bullets": [],
                "sources": [],
                "contradictions": [],
                "error": str(e)
            }
    
    def _analyze_query_intent(self, query: str) -> Dict[str, Any]:
        """Analyze the semantic intent of the query"""
        query_lower = query.lower()
        
        intent = {
            "type": "general",
            "action": "inform",
            "domain": "general",
            "complexity": "simple"
        }
        
        # Determine query type
        if any(word in query_lower for word in ['what is', 'define', 'meaning of']):
            intent["type"] = "definition"
            intent["action"] = "explain"
        elif any(word in query_lower for word in ['how to', 'tutorial', 'guide', 'steps']):
            intent["type"] = "procedural"
            intent["action"] = "instruct"
        elif any(word in query_lower for word in ['why', 'reason', 'cause']):
            intent["type"] = "causal"
            intent["action"] = "analyze"
        elif any(word in query_lower for word in ['compare', 'versus', 'vs', 'difference']):
            intent["type"] = "comparative"
            intent["action"] = "compare"
        elif any(word in query_lower for word in ['best', 'top', 'recommend']):
            intent["type"] = "recommendation"
            intent["action"] = "recommend"
        
        # Determine domain
        if any(word in query_lower for word in ['ai', 'machine learning', 'neural', 'deep learning']):
            intent["domain"] = "ai/ml"
        elif any(word in query_lower for word in ['quantum', 'physics', 'science']):
            intent["domain"] = "science"
        elif any(word in query_lower for word in ['code', 'programming', 'software', 'python', 'javascript']):
            intent["domain"] = "technology"
        
        # Determine complexity
        words = query.split()
        if len(words) > 15 or any(word in query_lower for word in ['advanced', 'complex', 'detailed']):
            intent["complexity"] = "complex"
        elif len(words) > 8:
            intent["complexity"] = "moderate"
        
        return intent
    
    async def _search_web(self, query: str) -> List[Dict[str, str]]:
        """Perform real web search using DuckDuckGo"""
        results = []
        
        try:
            # Search using DuckDuckGo
            ddgs = DDGS()
            search_results = ddgs.text(
                keywords=query,
                region='wt-wt',
                safesearch='moderate',
                max_results=10
            )
            
            for result in search_results:
                results.append({
                    'title': result.get('title', ''),
                    'url': result.get('link', ''),
                    'snippet': result.get('body', ''),
                    'source': 'duckduckgo'
                })
                
        except Exception as e:
            logger.error(f"Error in web search: {e}")
            
        # If DuckDuckGo fails or returns few results, add some reliable sources
        if len(results) < 3:
            # Add Wikipedia as fallback
            wiki_query = query.replace(' ', '_')
            results.append({
                'title': f'{query} - Wikipedia',
                'url': f'https://en.wikipedia.org/wiki/{wiki_query}',
                'snippet': f'Encyclopedia article about {query}',
                'source': 'wikipedia'
            })
        
        return results
    
    async def _extract_and_analyze_content(self, search_results: List[Dict[str, str]]) -> List[Dict[str, Any]]:
        """Extract and analyze content from search results"""
        analyzed_content = []
        
        for result in search_results:
            try:
                # Skip if no URL
                if not result.get('url'):
                    continue
                
                # Try to fetch and extract content
                content = await self._fetch_and_extract_content(result['url'])
                
                if content:
                    # Analyze the content
                    analysis = self._analyze_content(content, result)
                    analyzed_content.append(analysis)
                else:
                    # Use snippet if content extraction fails
                    analyzed_content.append({
                        'title': result['title'],
                        'url': result['url'],
                        'content': result['snippet'],
                        'summary': result['snippet'][:200],
                        'key_points': [result['snippet'][:100]],
                        'confidence': 0.5,
                        'source_type': 'snippet'
                    })
                    
            except Exception as e:
                logger.error(f"Error analyzing content from {result.get('url')}: {e}")
                continue
        
        return analyzed_content
    
    async def _fetch_and_extract_content(self, url: str) -> Optional[str]:
        """Fetch and extract clean text content from URL"""
        try:
            # Skip certain domains that block scraping
            blocked_domains = ['youtube.com', 'twitter.com', 'facebook.com', 'instagram.com']
            if any(domain in url for domain in blocked_domains):
                return None
            
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(
                    url,
                    headers={
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                    },
                    follow_redirects=True
                )
                
                if response.status_code == 200:
                    # Try trafilatura first for better extraction
                    content = trafilatura.extract(response.text)
                    
                    if not content:
                        # Fallback to BeautifulSoup
                        soup = BeautifulSoup(response.text, 'html.parser')
                        
                        # Remove script and style elements
                        for script in soup(["script", "style"]):
                            script.decompose()
                        
                        # Get text
                        content = soup.get_text(separator=' ', strip=True)
                    
                    # Clean and limit content
                    content = ' '.join(content.split())[:3000]  # Limit to 3000 characters
                    return content
                    
        except Exception as e:
            logger.error(f"Error fetching content from {url}: {e}")
            
        return None
    
    def _analyze_content(self, content: str, metadata: Dict[str, str]) -> Dict[str, Any]:
        """Analyze extracted content for key information"""
        # Basic summarization - take first 500 chars as summary
        summary = content[:500].strip()
        if len(content) > 500:
            summary += "..."
        
        # Extract key points using simple heuristics
        sentences = content.split('. ')
        key_points = []
        
        # Look for important sentences
        important_indicators = ['important', 'key', 'main', 'primary', 'essential', 'critical']
        for sentence in sentences[:10]:  # Check first 10 sentences
            if any(indicator in sentence.lower() for indicator in important_indicators):
                key_points.append(sentence.strip())
        
        # If no important sentences found, take first 3 sentences
        if not key_points:
            key_points = [s.strip() for s in sentences[:3] if len(s.strip()) > 20]
        
        # Calculate confidence based on content quality
        confidence = self._calculate_confidence(content, metadata)
        
        return {
            'title': metadata['title'],
            'url': metadata['url'],
            'content': content,
            'summary': summary,
            'key_points': key_points[:5],  # Limit to 5 points
            'confidence': confidence,
            'source_type': 'full_content',
            'word_count': len(content.split())
        }
    
    def _calculate_confidence(self, content: str, metadata: Dict[str, str]) -> float:
        """Calculate confidence score for content"""
        confidence = 0.5  # Base confidence
        
        # Increase confidence for longer content
        word_count = len(content.split())
        if word_count > 500:
            confidence += 0.2
        elif word_count > 200:
            confidence += 0.1
        
        # Increase confidence for known reliable sources
        reliable_domains = ['wikipedia.org', '.edu', '.gov', 'nature.com', 'sciencedirect.com']
        if any(domain in metadata['url'] for domain in reliable_domains):
            confidence += 0.2
        
        # Check for citations or references
        if 'reference' in content.lower() or 'citation' in content.lower():
            confidence += 0.1
        
        return min(confidence, 0.95)  # Cap at 0.95
    
    def _generate_response(self, query: str, intent: Dict[str, Any], analyzed_content: List[Dict[str, Any]]) -> str:
        """Generate ChatGPT-style response from analyzed content"""
        if not analyzed_content:
            return f"I couldn't find reliable information about '{query}'. Please try rephrasing your question or checking your internet connection."
        
        # Start response based on intent
        response = self._get_response_intro(query, intent)
        
        # Synthesize information from all sources
        all_summaries = [content['summary'] for content in analyzed_content]
        all_key_points = []
        for content in analyzed_content:
            all_key_points.extend(content['key_points'])
        
        # Remove duplicates while preserving order
        seen = set()
        unique_points = []
        for point in all_key_points:
            if point not in seen:
                seen.add(point)
                unique_points.append(point)
        
        # Build main response body
        response += "\n\n**Key Information:**\n\n"
        
        # Add synthesized information
        if intent['type'] == 'definition':
            response += self._synthesize_definition(query, analyzed_content)
        elif intent['type'] == 'procedural':
            response += self._synthesize_procedure(query, analyzed_content)
        else:
            response += self._synthesize_general(query, analyzed_content)
        
        # Add conclusion
        response += f"\n\n**Summary:** Based on multiple sources, "
        response += self._generate_conclusion(query, analyzed_content)
        
        return response
    
    def _get_response_intro(self, query: str, intent: Dict[str, Any]) -> str:
        """Generate appropriate introduction based on intent"""
        intros = {
            'definition': f"Let me explain what {query.replace('what is ', '').replace('define ', '')} is:\n",
            'procedural': f"Here's a comprehensive guide on {query.replace('how to ', '')}:\n",
            'causal': f"To understand {query}, let's explore the reasons and factors involved:\n",
            'comparative': f"Let me compare and analyze the aspects of {query}:\n",
            'recommendation': f"Based on current information, here are insights about {query}:\n",
            'general': f"Here's what I found about {query}:\n"
        }
        return intros.get(intent['type'], intros['general'])
    
    def _synthesize_definition(self, query: str, content_list: List[Dict[str, Any]]) -> str:
        """Synthesize a definition from multiple sources"""
        synthesis = ""
        
        # Combine all summaries
        combined_text = ' '.join([c['summary'] for c in content_list])
        
        # Extract definition patterns
        definition_patterns = [
            r'is (?:a|an|the) ([^.]+)',
            r'refers to ([^.]+)',
            r'can be defined as ([^.]+)',
            r'means ([^.]+)'
        ]
        
        definitions = []
        for pattern in definition_patterns:
            matches = re.findall(pattern, combined_text, re.IGNORECASE)
            definitions.extend(matches)
        
        if definitions:
            synthesis += definitions[0] + ".\n\n"
        
        # Add key characteristics
        synthesis += "**Key Characteristics:**\n"
        for i, point in enumerate(content_list[0]['key_points'][:3], 1):
            synthesis += f"{i}. {point}\n"
        
        return synthesis
    
    def _synthesize_procedure(self, query: str, content_list: List[Dict[str, Any]]) -> str:
        """Synthesize procedural information"""
        synthesis = "**Step-by-Step Process:**\n\n"
        
        # Look for numbered or bulleted lists in content
        step_count = 1
        for content in content_list:
            text = content['content']
            
            # Find numbered steps
            step_patterns = [
                r'\d+\.\s*([^\n]+)',
                r'Step \d+:?\s*([^\n]+)',
                r'First,?\s*([^\n]+)',
                r'Then,?\s*([^\n]+)',
                r'Finally,?\s*([^\n]+)'
            ]
            
            for pattern in step_patterns:
                matches = re.findall(pattern, text, re.IGNORECASE)
                for match in matches[:3]:  # Limit steps per source
                    synthesis += f"{step_count}. {match.strip()}\n"
                    step_count += 1
        
        if step_count == 1:  # No steps found
            # Use key points as steps
            for i, content in enumerate(content_list[:3], 1):
                if content['key_points']:
                    synthesis += f"{i}. {content['key_points'][0]}\n"
        
        return synthesis
    
    def _synthesize_general(self, query: str, content_list: List[Dict[str, Any]]) -> str:
        """Synthesize general information"""
        synthesis = ""
        
        # Group information by confidence
        high_confidence = [c for c in content_list if c['confidence'] > 0.7]
        med_confidence = [c for c in content_list if 0.5 <= c['confidence'] <= 0.7]
        
        if high_confidence:
            synthesis += "According to reliable sources:\n\n"
            for content in high_confidence[:2]:
                synthesis += f"• {content['summary'][:200]}...\n\n"
        
        if med_confidence:
            synthesis += "Additional information suggests:\n\n"
            for content in med_confidence[:2]:
                synthesis += f"• {content['summary'][:150]}...\n\n"
        
        return synthesis
    
    def _generate_conclusion(self, query: str, content_list: List[Dict[str, Any]]) -> str:
        """Generate a conclusion from all sources"""
        # Count consensus among sources
        total_sources = len(content_list)
        high_conf_sources = len([c for c in content_list if c['confidence'] > 0.7])
        
        if high_conf_sources == total_sources:
            return f"there is strong consensus across {total_sources} sources about this topic."
        elif high_conf_sources > total_sources / 2:
            return f"the majority of reliable sources agree on the key aspects of this topic."
        else:
            return f"various sources provide different perspectives on this topic, suggesting further research may be beneficial."
    
    def _extract_key_points(self, content_list: List[Dict[str, Any]]) -> List[str]:
        """Extract unique key points from all content"""
        all_points = []
        
        for content in content_list:
            all_points.extend(content['key_points'])
        
        # Remove duplicates and very similar points
        unique_points = []
        seen_texts = set()
        
        for point in all_points:
            # Simple deduplication
            normalized = point.lower().strip()
            if normalized not in seen_texts and len(point) > 20:
                seen_texts.add(normalized)
                unique_points.append(point)
        
        return unique_points[:10]  # Return top 10 unique points
    
    def _find_contradictions(self, content_list: List[Dict[str, Any]]) -> List[Dict[str, str]]:
        """Find contradictions between sources"""
        contradictions = []
        
        # Simple contradiction detection based on opposing keywords
        opposing_pairs = [
            ('increase', 'decrease'),
            ('positive', 'negative'),
            ('true', 'false'),
            ('yes', 'no'),
            ('always', 'never'),
            ('all', 'none')
        ]
        
        # Compare content between sources
        for i, content1 in enumerate(content_list):
            for j, content2 in enumerate(content_list[i+1:], i+1):
                text1 = content1['content'].lower()
                text2 = content2['content'].lower()
                
                for word1, word2 in opposing_pairs:
                    if word1 in text1 and word2 in text2:
                        # Find sentences containing these words
                        sent1 = self._find_sentence_with_word(text1, word1)
                        sent2 = self._find_sentence_with_word(text2, word2)
                        
                        if sent1 and sent2:
                            contradictions.append({
                                'statement': f"Conflicting information about {word1} vs {word2}",
                                'sourceA': content1['url'],
                                'sourceB': content2['url'],
                                'detailA': sent1[:100],
                                'detailB': sent2[:100]
                            })
        
        return contradictions[:3]  # Limit to 3 contradictions
    
    def _find_sentence_with_word(self, text: str, word: str) -> Optional[str]:
        """Find sentence containing specific word"""
        sentences = text.split('.')
        for sentence in sentences:
            if word in sentence:
                return sentence.strip()
        return None
    
    def _format_sources(self, content_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Format sources with confidence scores"""
        sources = []
        
        for content in content_list:
            sources.append({
                'title': content['title'],
                'url': content['url'],
                'confidence': round(content['confidence'], 2),
                'word_count': content.get('word_count', 0),
                'type': content.get('source_type', 'unknown')
            })
        
        # Sort by confidence
        sources.sort(key=lambda x: x['confidence'], reverse=True)
        
        return sources
    
    def _store_query(self, query: str, response: str, sources: List[Dict[str, Any]]):
        """Store query for self-learning"""
        query_data = {
            'id': hashlib.md5(f"{query}{datetime.now()}".encode()).hexdigest(),
            'query': query,
            'response': response,
            'sources': sources,
            'timestamp': datetime.now().isoformat()
        }
        
        self.query_history.append(query_data)
        
        # Keep only last 1000 queries
        if len(self.query_history) > 1000:
            self.query_history = self.query_history[-1000:]
    
    def add_feedback(self, query_id: str, feedback: str):
        """Add user feedback for self-learning"""
        self.feedback_data.append({
            'query_id': query_id,
            'feedback': feedback,
            'timestamp': datetime.now().isoformat()
        })
        
        # Trigger learning if enough feedback
        if len(self.feedback_data) % 10 == 0:
            self._update_learning()
    
    def _update_learning(self):
        """Update learning based on feedback (placeholder for more complex ML)"""
        logger.info("Updating learning model based on feedback...")
        # This would implement actual learning algorithms
        pass
    
    def _is_logic_query(self, query: str) -> bool:
        """Check if query is a logical reasoning query"""
        query_lower = query.lower()
        
        # Logic keywords and patterns
        logic_indicators = [
            # Explicit logic markers
            'logic:', 'evaluate:', 'reason:', 'analyze:',
            # Syllogisms
            'all men are', 'all humans are', 'no one is', 'some are',
            'socrates', 'mortal',
            # Conditional logic
            'if .* then', 'implies', 'only if', 'iff',
            'if a implies b', 'if p then q',
            # Validity checks
            'is this valid', 'is this argument', 'follows from',
            'therefore', 'thus', 'hence',
            # Fallacy detection
            'fallacy', 'invalid reasoning', 'error in logic',
            'affirming the consequent', 'denying the antecedent',
            # Truth tables
            'truth table', 'truth value', 'tautology', 'contradiction',
            'satisfiable',
            # Formal logic
            '∧', '∨', '¬', '→', '↔', 'and', 'or', 'not',
            # Logic problems
            'what can we say about', 'is .* honest', 'is .* true'
        ]
        
        # Check for any logic indicator
        for indicator in logic_indicators:
            if re.search(indicator, query_lower):
                return True
                
        return False
    
    def _extract_logic_bullets(self, logic_response: str) -> List[str]:
        """Extract bullet points from logic engine response"""
        bullets = []
        
        # Extract key sections from markdown response
        lines = logic_response.split('\n')
        
        current_section = None
        for line in lines:
            line = line.strip()
            
            # Skip empty lines
            if not line:
                continue
                
            # Section headers
            if line.startswith('##'):
                current_section = line.replace('#', '').strip()
                continue
                
            # Bullet points
            if line.startswith('- ') or line.startswith('* '):
                bullet = line[2:].strip()
                if bullet and len(bullet) > 10:  # Skip very short bullets
                    bullets.append(bullet)
                    
            # Step indicators
            elif line.startswith('Step ') and ':' in line:
                bullets.append(line)
                
            # Key findings
            elif any(key in line for key in ['Valid', 'Invalid', 'Tautology', 'Contradiction', 'Fallacy']):
                if len(line) > 10:
                    bullets.append(line)
                    
        # Limit to most important bullets
        if len(bullets) > 10:
            bullets = bullets[:10]
            
        return bullets