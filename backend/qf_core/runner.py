"""Main pipeline orchestrator for Q-Eli S1 Normal Mode"""
import asyncio
from typing import Dict, Any
from .plan import detect_intent, get_output_template
from .search import search_web_async
from .fetch import fetch_multiple
from .extract import process_pages
from .rank import rank_chunks
from .summarize import summarize_chunks, create_fact_pack
from .reason import apply_reasoning
from .redact import redact_internal_thoughts, create_reasoning_summary
from .score import calculate_confidence
from .startup import load_config

async def handle(query: str) -> Dict[str, Any]:
    """
    Main pipeline handler for Normal Mode
    Always returns structured JSON with no exceptions
    """
    try:
        config = load_config()
        pipeline_config = config["pipeline"]
        
        # Step 1: Detect intent and plan output
        intent = detect_intent(query)
        template = get_output_template(intent)
        
        # Initialize response structure
        response = {
            "answer": "",
            "bullets": [],
            "sources": [],
            "reasoning_summary": "",
            "confidence": 0.0,
            "error": None
        }
        
        # Step 2: Handle based on intent
        if intent == 'conversational':
            # Simple conversational response
            response["answer"] = get_conversational_response(query)
            response["confidence"] = 0.95
            response["reasoning_summary"] = "Provided a direct conversational response."
            return response
        
        # Step 3: Apply reasoning if needed (math/logic)
        reasoning_result = None
        if intent in ['math', 'logic']:
            reasoning_result = apply_reasoning(query)
            if reasoning_result:
                if intent == 'math':
                    response["answer"] = format_math_answer(reasoning_result)
                    response["bullets"] = reasoning_result.get('steps', [])
                elif intent == 'logic':
                    response["answer"] = format_logic_answer(reasoning_result)
                    response["bullets"] = [
                        f"Premises: {', '.join(reasoning_result.get('premises', [])[:2])}",
                        f"Conclusion: {reasoning_result.get('conclusion', 'Not identified')}",
                        f"Validity: {reasoning_result.get('validity', 'Unknown')}"
                    ]
                
                response["reasoning_summary"] = create_reasoning_summary(intent, reasoning_result)
                response["confidence"] = 0.8 if reasoning_result.get('result') else 0.5
                
                # For pure math/logic, we might not need web search
                if response["answer"]:
                    return response
        
        # Step 4: Web search and retrieval
        search_task = asyncio.create_task(search_web_async(query))
        
        # Wait with timeout
        try:
            search_results = await asyncio.wait_for(search_task, timeout=pipeline_config["search_fetch_timeout"])
        except asyncio.TimeoutError:
            response["error"] = "Search timeout"
            response["answer"] = "I encountered a timeout while searching. Please try again."
            return response
        
        if not search_results:
            response["error"] = "No search results"
            response["answer"] = "I couldn't find relevant information for your query. Could you please rephrase or provide more context?"
            response["confidence"] = 0.2
            return response
        
        # Step 5: Fetch content from URLs
        urls = [r['url'] for r in search_results[:10]]  # Limit to top 10
        pages = await fetch_multiple(urls)
        
        if not pages:
            # Fallback to snippets only
            response["answer"] = create_answer_from_snippets(search_results, query)
            response["sources"] = format_sources(search_results[:3])
            response["confidence"] = 0.4
            response["reasoning_summary"] = "Synthesized information from search snippets."
            return response
        
        # Step 6: Extract and process text
        chunks = process_pages(pages)
        
        if not chunks:
            response["error"] = "Content extraction failed"
            response["answer"] = create_answer_from_snippets(search_results, query)
            response["sources"] = format_sources(search_results[:3])
            response["confidence"] = 0.3
            return response
        
        # Step 7: Rank chunks
        ranked_chunks = rank_chunks(query, chunks)
        
        # Step 8: Summarize top chunks
        summaries = summarize_chunks(ranked_chunks)
        fact_pack = create_fact_pack(summaries, ranked_chunks)
        
        # Step 9: Compose final answer
        if intent == 'research':
            response["answer"] = compose_research_answer(query, fact_pack, summaries)
            response["bullets"] = create_bullets(fact_pack)
        else:
            response["answer"] = compose_general_answer(query, fact_pack, summaries)
            response["bullets"] = fact_pack[:5]
        
        # Step 10: Add sources
        response["sources"] = format_sources_from_chunks(ranked_chunks)
        
        # Step 11: Calculate confidence
        response["confidence"] = calculate_confidence(response["sources"], ranked_chunks, reasoning_result)
        
        # Step 12: Create reasoning summary
        response["reasoning_summary"] = create_reasoning_summary(
            intent,
            {"source_count": len(response["sources"])}
        )
        
        # Step 13: Redact internal thoughts
        response["answer"] = redact_internal_thoughts(response["answer"])
        
        return response
        
    except Exception as e:
        # Never raise exceptions, always return valid JSON
        return {
            "answer": "I encountered an issue processing your request. Please try rephrasing your query.",
            "bullets": [],
            "sources": [],
            "reasoning_summary": "An error occurred during processing.",
            "confidence": 0.1,
            "error": str(e)[:100]  # Truncate error message
        }

def get_conversational_response(query: str) -> str:
    """Generate conversational responses"""
    query_lower = query.lower()
    
    if 'hello' in query_lower or 'hi' in query_lower:
        return "Hello! I'm Q-Eli S1, your research assistant. How can I help you today?"
    elif 'how are' in query_lower:
        return "I'm functioning well, thank you! Ready to help with your research queries."
    elif 'thank' in query_lower:
        return "You're welcome! Is there anything else you'd like to know?"
    elif 'bye' in query_lower or 'goodbye' in query_lower:
        return "Goodbye! Feel free to return if you have more questions."
    else:
        return "I understand. How can I assist you with your research today?"

def format_math_answer(result: Dict[str, Any]) -> str:
    """Format mathematical reasoning result"""
    steps = result.get('steps', [])
    final_result = result.get('result', 'No solution found')
    validation = result.get('validation', '')
    
    answer = "Mathematical Solution:\n\n"
    for step in steps:
        answer += f"• {step}\n"
    answer += f"\nFinal Answer: {final_result}"
    if validation:
        answer += f"\n\n{validation}"
    
    return answer

def format_logic_answer(result: Dict[str, Any]) -> str:
    """Format logical reasoning result"""
    premises = result.get('premises', [])
    conclusion = result.get('conclusion', '')
    validity = result.get('validity', 'unknown')
    fallacies = result.get('fallacies', [])
    
    answer = "Logical Analysis:\n\n"
    
    if premises:
        answer += "Premises:\n"
        for i, premise in enumerate(premises, 1):
            answer += f"{i}. {premise}\n"
    
    if conclusion:
        answer += f"\nConclusion: {conclusion}\n"
    
    answer += f"\nValidity Assessment: {validity}\n"
    
    if fallacies:
        answer += "\nPotential Issues:\n"
        for fallacy in fallacies:
            answer += f"• {fallacy}\n"
    
    return answer

def create_answer_from_snippets(search_results: list, query: str) -> str:
    """Create answer from search snippets when full content unavailable"""
    snippets = [r.get('snippet', '') for r in search_results[:5] if r.get('snippet')]
    
    if not snippets:
        return "I found some results but couldn't extract enough information to provide a comprehensive answer."
    
    answer = f"Based on available information about '{query}':\n\n"
    answer += " ".join(snippets[:3])
    
    return redact_internal_thoughts(answer)

def compose_research_answer(query: str, fact_pack: list, summaries: list) -> str:
    """Compose comprehensive research answer"""
    answer = f"Here's what I found about '{query}':\n\n"
    
    # Add main insights from summaries
    if summaries:
        main_points = " ".join(summaries[:2])
        answer += f"{main_points}\n\n"
    
    # Add supporting facts
    if len(fact_pack) > 2:
        answer += "Key findings include: "
        answer += " Additionally, ".join(fact_pack[2:5])
    
    return answer

def compose_general_answer(query: str, fact_pack: list, summaries: list) -> str:
    """Compose general answer"""
    if summaries:
        return " ".join(summaries[:3])
    elif fact_pack:
        return " ".join(fact_pack[:3])
    else:
        return f"Information about '{query}' is limited in the available sources."

def create_bullets(fact_pack: list) -> list:
    """Create bullet points from fact pack"""
    bullets = []
    for fact in fact_pack[:7]:  # Limit to 7 bullets
        # Clean and truncate each fact
        clean_fact = fact.replace('[', '').replace(']', '').strip()
        if len(clean_fact) > 150:
            clean_fact = clean_fact[:147] + "..."
        bullets.append(clean_fact)
    
    return bullets

def format_sources(search_results: list) -> list:
    """Format sources from search results"""
    sources = []
    seen_domains = set()
    
    for result in search_results[:6]:
        url = result.get('url', '')
        if '/' in url:
            domain = url.split('/')[2]
            if domain not in seen_domains:
                sources.append({
                    "title": result.get('title', '')[:100],
                    "url": url,
                    "snippet": result.get('snippet', '')[:200]
                })
                seen_domains.add(domain)
    
    return sources[:6]  # Max 6 sources

def format_sources_from_chunks(chunks: list) -> list:
    """Format sources from ranked chunks"""
    sources = []
    seen_urls = set()
    
    for chunk in chunks:
        url = chunk.get('url', '')
        if url and url not in seen_urls:
            sources.append({
                "title": chunk.get('source_title', 'Unknown Source'),
                "url": url,
                "snippet": chunk.get('text', '')[:200] + "..."
            })
            seen_urls.add(url)
    
    return sources[:6]  # Max 6 sources