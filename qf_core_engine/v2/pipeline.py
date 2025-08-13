"""QF Core Pipeline - Main orchestration"""

from typing import Dict, List, Optional, Tuple, Any
import json
import time
import re

try:
    # Direct imports for when running as main module
    from intent_classifier import IntentClassifier
    from disambiguator import Disambiguator
    from retriever import WebRetriever
    from reranker import Reranker
    from cleaner import TextCleaner
    from chunk_summariser import ChunkSummariser
    from logic_engine import MathInterpreter, LogicalReasoner
    from planner import ResponsePlanner
    from writer import ResponseWriter
except ImportError:
    # Relative imports for when running as module
    from .intent_classifier import IntentClassifier
    from .disambiguator import Disambiguator
    from .retriever import WebRetriever
    from .reranker import Reranker
    from .cleaner import TextCleaner
    from .chunk_summariser import ChunkSummariser
    from .logic_engine import MathInterpreter, LogicalReasoner
    from .planner import ResponsePlanner
    from .writer import ResponseWriter

class QFCorePipeline:
    """Main QF Core Engine v2 Pipeline"""
    
    def __init__(self):
        self.intent_classifier = IntentClassifier()
        self.disambiguator = Disambiguator()
        self.retriever = WebRetriever()
        self.reranker = Reranker()
        self.cleaner = TextCleaner()
        self.summariser = ChunkSummariser()
        self.math_interpreter = MathInterpreter()
        self.logical_reasoner = LogicalReasoner()
        self.planner = ResponsePlanner()
        self.writer = ResponseWriter()
        
    async def process(self, query: str, mode: str = "normal") -> Dict[str, Any]:
        """Process query through full pipeline"""
        
        start_time = time.time()
        reasoning_trace = []
        
        # Step 1: Intent Classification
        intent, confidence, secondary_intents = self.intent_classifier.classify(query)
        entities = self.intent_classifier.extract_entities(query)
        
        reasoning_trace.append(f"Intent detected: {intent} (confidence: {confidence:.2f})")
        
        # Step 2: Handle math/logic directly
        if intent == "math":
            math_result = self.math_interpreter.interpret(query)
            return self._format_math_response(math_result, query, reasoning_trace)
            
        elif intent == "logic":
            logic_result = self.logical_reasoner.reason(query)
            return self._format_logic_response(logic_result, query, reasoning_trace)
            
        # Step 3: Disambiguation
        disambiguation = self.disambiguator.disambiguate(query)
        queries = disambiguation["disambiguated_queries"]
        
        if disambiguation["is_ambiguous"]:
            reasoning_trace.append(f"Disambiguated: {disambiguation['ambiguous_terms']}")
            
        # Step 4: Web retrieval
        all_results = []
        for q in queries[:2]:  # Limit to 2 disambiguated queries
            results = self.retriever.search(q, max_results=20)
            all_results.extend(results)
            
        reasoning_trace.append(f"Retrieved {len(all_results)} search results")
        
        # Step 5: Reranking
        reranked = self.reranker.rerank(query, all_results, top_k=5)
        reasoning_trace.append(f"Reranked to top {len(reranked)} results")
        
        # Step 6: Content extraction and cleaning
        sources = []
        contents = []
        
        for result in reranked:
            # Fetch page content
            html = self.retriever.fetch_page_content(result["url"])
            if html:
                # Clean text
                clean_text = self.cleaner.clean(html, result["url"])
                if clean_text:
                    # Summarize
                    summary = self.summariser.summarise(clean_text, max_sentences=3)
                    
                    contents.append({
                        "url": result["url"],
                        "title": result["title"],
                        "text": clean_text[:1000],  # First 1000 chars
                        "summary": summary["summary"]
                    })
                    
                    sources.append({
                        "title": result["title"],
                        "url": result["url"],
                        "description": summary["summary"],
                        "domain": result["domain"],
                        "relevance_score": result.get("relevance_score", 0.5)
                    })
                    
        reasoning_trace.append(f"Extracted content from {len(contents)} sources")
        
        # Step 7: Response planning
        context = {
            "intent": intent,
            "entities": entities,
            "sources": sources,
            "mode": mode
        }
        
        plan = self.planner.plan_response(intent, query, context)
        
        # Step 8: Content generation
        response_content = self._generate_content(query, contents, plan, context)
        
        # Step 9: Writing final response
        writer_mode = self._get_writer_mode(mode)
        final_response = self.writer.write(response_content, plan, writer_mode)
        
        # Compile results
        processing_time = time.time() - start_time
        
        return {
            "answer": final_response,
            "bullets": self._extract_bullets(final_response),
            "sources": sources,
            "reasoning": reasoning_trace,
            "contradictions": self._find_contradictions(contents),
            "metadata": {
                "intent": intent,
                "confidence": confidence,
                "processing_time": processing_time,
                "mode": mode
            }
        }
        
    def _format_math_response(self, math_result: Dict, query: str, trace: List[str]) -> Dict:
        """Format mathematical response"""
        
        if "error" in math_result:
            answer = f"I couldn't solve this mathematical problem: {math_result['error']}"
            bullets = []
        else:
            answer = self._build_math_answer(math_result)
            bullets = math_result.get("steps", [])
            
        trace.append(f"Math calculation: {math_result.get('type', 'unknown')}")
        
        return {
            "answer": answer,
            "bullets": bullets,
            "sources": [],
            "reasoning": trace,
            "contradictions": [],
            "metadata": {"intent": "math", "type": math_result.get("type")}
        }
        
    def _format_logic_response(self, logic_result: Dict, query: str, trace: List[str]) -> Dict:
        """Format logical reasoning response"""
        
        answer_parts = []
        
        # Add structure analysis
        if logic_result.get("structure"):
            answer_parts.append("**Argument Structure:**")
            answer_parts.append(f"Premises: {len(logic_result['structure']['premises'])}")
            if logic_result["structure"]["conclusion"]:
                answer_parts.append(f"Conclusion: {logic_result['structure']['conclusion']}")
                
        # Add reasoning steps
        if logic_result.get("reasoning_steps"):
            answer_parts.append("\n**Reasoning:**")
            answer_parts.extend(logic_result["reasoning_steps"])
            
        # Add validity
        if logic_result.get("validity"):
            validity = logic_result["validity"]
            answer_parts.append(f"\n**Validity:** {validity.get('valid', 'Unknown')}")
            if validity.get("reason"):
                answer_parts.append(f"Reason: {validity['reason']}")
                
        # Add fallacies
        if logic_result.get("fallacies"):
            answer_parts.append("\n**Logical Fallacies Detected:**")
            for fallacy in logic_result["fallacies"]:
                answer_parts.append(f"- {fallacy['fallacy']}: {fallacy['description']}")
                
        trace.append(f"Logic analysis: {len(logic_result.get('fallacies', []))} fallacies found")
        
        return {
            "answer": "\n".join(answer_parts),
            "bullets": logic_result.get("reasoning_steps", []),
            "sources": [],
            "reasoning": trace,
            "contradictions": [],
            "metadata": {"intent": "logic", "valid": logic_result.get("validity", {}).get("valid")}
        }
        
    def _build_math_answer(self, math_result: Dict) -> str:
        """Build mathematical answer"""
        
        parts = []
        
        if math_result["type"] == "arithmetic":
            parts.append(f"**Calculation:** {math_result['expression']}")
            parts.append(f"**Result:** {math_result['result']}")
            
        elif math_result["type"] == "percentage":
            parts.append(f"**Problem:** {math_result['calculation']}")
            parts.append(f"**Result:** {math_result['result']}")
            
        elif math_result["type"] == "conversion":
            parts.append(f"**Converting:** {math_result['from']} to {math_result['to']}")
            if "formula" in math_result:
                parts.append(f"**Formula:** {math_result['formula']}")
                
        elif math_result["type"] == "comparison":
            parts.append(f"**Numbers:** {', '.join(str(n) for n in math_result['numbers'])}")
            parts.append(f"**Maximum:** {math_result['maximum']}")
            parts.append(f"**Minimum:** {math_result['minimum']}")
            parts.append(f"**Difference:** {math_result['difference']}")
            
        return "\n".join(parts)
        
    def _generate_content(self, query: str, contents: List[Dict], plan: Dict, context: Dict) -> Dict[str, str]:
        """Generate content for each section"""
        
        response_content = {}
        
        for section in plan["sections"]:
            section_name = section["name"]
            
            if section_name == "definition":
                response_content[section_name] = self._generate_definition(query, contents)
                
            elif section_name == "examples":
                response_content[section_name] = self._generate_examples(query, contents)
                
            elif section_name == "direct_answer":
                response_content[section_name] = self._generate_direct_answer(query, contents)
                
            elif section_name == "overview":
                response_content[section_name] = self._generate_overview(query, contents)
                
            elif section_name == "key_points":
                response_content[section_name] = self._generate_key_points(contents)
                
            else:
                # Generic content generation
                response_content[section_name] = self._generate_generic_section(section_name, contents)
                
        return response_content
        
    def _generate_definition(self, query: str, contents: List[Dict]) -> str:
        """Generate definition from sources"""
        
        definitions = []
        
        for content in contents:
            text = content["text"].lower()
            # Look for definition patterns
            if "is defined as" in text or "refers to" in text or "means" in text:
                # Extract sentence with definition
                sentences = text.split(".")
                for sent in sentences:
                    if any(phrase in sent for phrase in ["is defined", "refers to", "means"]):
                        definitions.append(sent.strip())
                        break
                        
        if definitions:
            return definitions[0]
        elif contents:
            return contents[0]["summary"]
        else:
            return "No clear definition found in sources."
            
    def _generate_examples(self, query: str, contents: List[Dict]) -> str:
        """Extract examples from sources"""
        
        examples = []
        
        for content in contents:
            text = content["text"]
            # Look for example indicators
            example_patterns = ["for example", "e.g.", "such as", "including", "like"]
            
            sentences = text.split(".")
            for sent in sentences:
                if any(pattern in sent.lower() for pattern in example_patterns):
                    examples.append(sent.strip())
                    
        return "\n".join(examples[:3]) if examples else "No specific examples found."
        
    def _generate_direct_answer(self, query: str, contents: List[Dict]) -> str:
        """Generate direct answer"""
        
        if contents:
            # Use first summary as direct answer
            return contents[0]["summary"]
        else:
            return "Unable to find a direct answer."
            
    def _generate_overview(self, query: str, contents: List[Dict]) -> str:
        """Generate overview"""
        
        if len(contents) >= 2:
            # Combine first two summaries
            return f"{contents[0]['summary']} {contents[1]['summary']}"
        elif contents:
            return contents[0]["summary"]
        else:
            return "No overview available."
            
    def _generate_key_points(self, contents: List[Dict]) -> str:
        """Extract key points"""
        
        points = []
        
        for content in contents[:3]:
            if content["summary"]:
                points.append(content["summary"])
                
        return "\n".join(f"• {point}" for point in points)
        
    def _generate_generic_section(self, section_name: str, contents: List[Dict]) -> str:
        """Generate generic section content"""
        
        if contents:
            return contents[0]["summary"]
        else:
            return f"No {section_name} information available."
            
    def _extract_bullets(self, response: str) -> List[str]:
        """Extract bullet points from response"""
        
        bullets = []
        lines = response.split("\n")
        
        for line in lines:
            line = line.strip()
            if line.startswith("•") or line.startswith("-") or re.match(r'^\d+\.', line):
                bullets.append(line.lstrip("•-0123456789. "))
                
        return bullets[:5]  # Limit to 5 bullets
        
    def _find_contradictions(self, contents: List[Dict]) -> List[Dict]:
        """Find contradictions between sources"""
        
        contradictions = []
        
        # Simple contradiction detection - look for opposite statements
        for i in range(len(contents)):
            for j in range(i + 1, len(contents)):
                text1 = contents[i]["text"].lower()
                text2 = contents[j]["text"].lower()
                
                # Look for negation patterns
                if ("not" in text1 and "not" not in text2) or ("not" in text2 and "not" not in text1):
                    # Check if talking about same subject
                    words1 = set(text1.split())
                    words2 = set(text2.split())
                    
                    common_words = words1.intersection(words2)
                    if len(common_words) > 5:  # Arbitrary threshold
                        contradictions.append({
                            "source1": contents[i]["url"],
                            "source2": contents[j]["url"],
                            "type": "potential_negation"
                        })
                        
        return contradictions[:3]  # Limit to 3 contradictions
        
    def _get_writer_mode(self, mode: str) -> str:
        """Map request mode to writer mode"""
        
        mode_map = {
            "research": "academic",
            "summary": "concise",
            "eli5": "explanatory",
            "normal": "conversational"
        }
        
        return mode_map.get(mode, "conversational")