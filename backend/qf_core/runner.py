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
from .redact import redact_internal_thoughts, create_reasoning_summary, strip_self_intro, enforce_answer_first
from .score import calculate_confidence
from .startup import load_config

# SYSTEM PROMPT for Normal Mode
SYSTEM_PROMPT = """You are an impartial domain explainer. Your job is to answer the user's question directly, with clear structure and brief citations.
Rules:
1) Answer the question first. Do not introduce yourself or the platform unless the user explicitly asks about you.
2) Prefer facts over opinions. If the query is definitional or factual, keep tone neutral and concise.
3) Include 3–6 short citations from distinct domains when using web context. Format: [Source: example.com].
4) Never include internal deliberations or step-by-step chain-of-thought. Provide a one- or two-sentence 'reasoning_summary' only.
5) If the query is ambiguous, briefly disambiguate, then answer the most likely intent.
6) No filler. No motivational text. No apologies unless a constraint prevents answering."""

async def handle(query: str) -> Dict[str, Any]:
    """
    Main pipeline handler for Normal Mode
    Always returns structured JSON with no exceptions
    """
    try:
        config = load_config()
        pipeline_config = config["pipeline"]
        
        # Step 1: Detect intent and get policy flags
        intent, policy = detect_intent(query)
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
        if intent == 'conversational' and not policy.get('retrieval_required', False):
            # Simple conversational response
            response["answer"] = get_conversational_response(query)
            response["confidence"] = 0.95
            response["reasoning_summary"] = "Provided a direct conversational response."
            
            # Apply self-reference block if needed
            if not policy.get('allow_self_reference', True):
                response["answer"] = strip_self_intro(response["answer"])
            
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
        
        # Step 4: Web search and retrieval (enforce for definitions)
        if policy.get('retrieval_required', True) or intent in ['definition', 'factual']:
            # For definitions, we need more search results
            search_count = 15 if intent == 'definition' else 10
            search_task = asyncio.create_task(search_web_async(query, num_results=search_count))
        else:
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
        
        # Step 9: Compose final answer based on intent
        if intent == 'definition':
            response["answer"] = compose_definition_answer(query, fact_pack, summaries, ranked_chunks)
            response["bullets"] = create_definition_bullets(fact_pack, query)
        elif intent == 'factual':
            response["answer"] = compose_factual_answer(query, fact_pack, summaries)
            response["bullets"] = fact_pack[:5]
        elif intent == 'research':
            response["answer"] = compose_research_answer(query, fact_pack, summaries)
            response["bullets"] = create_bullets(fact_pack)
        elif intent == 'analysis':
            response["answer"] = compose_analysis_answer(query, fact_pack, summaries)
            response["bullets"] = create_analysis_bullets(fact_pack)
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
        
        # Step 13: Redact internal thoughts and apply guards
        response["answer"] = redact_internal_thoughts(response["answer"])
        
        # Apply self-reference block if needed
        if not policy.get('allow_self_reference', True):
            response["answer"] = strip_self_intro(response["answer"])
        
        # Enforce answer-first for definitions
        if intent in ['definition', 'factual']:
            response["answer"] = enforce_answer_first(response["answer"], query, intent)
        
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

def compose_definition_answer(query: str, fact_pack: list, summaries: list, chunks: list) -> str:
    """
    Compose definition answer following strict structure:
    - Paragraph 1: Direct definition (≤80 words)
    - Paragraph 2: Key capabilities/purpose (≤90 words)
    - Optional Paragraph 3: Current status/variants (≤90 words)
    """
    # Extract subject from query
    subject = extract_subject_from_query(query)
    
    # Combine facts and summaries
    combined_text = " ".join(summaries[:3]) if summaries else ""
    if fact_pack:
        combined_text += " " + " ".join(fact_pack[:3])
    
    # Create structured definition answer
    answer = f"{subject} is {combined_text[:250]}"  # Direct definition
    
    # Add key capabilities paragraph if we have enough info
    if len(summaries) > 1:
        answer += f"\n\n{summaries[1][:200]}"
    
    # Add sources inline
    if chunks and len(chunks) > 0:
        sources = extract_unique_domains(chunks[:6])
        if sources:
            answer += f" [Sources: {', '.join(sources[:3])}]"
    
    return answer

def compose_factual_answer(query: str, fact_pack: list, summaries: list) -> str:
    """Compose factual answer with direct facts"""
    # Start with the most relevant fact
    if fact_pack:
        answer = fact_pack[0]
    elif summaries:
        answer = summaries[0]
    else:
        answer = f"Based on available information: {query}"
    
    # Add supporting facts
    if len(fact_pack) > 1:
        answer += "\n\nAdditional details: " + ". ".join(fact_pack[1:3])
    
    return answer

def compose_analysis_answer(query: str, fact_pack: list, summaries: list) -> str:
    """Compose analytical answer with multiple perspectives"""
    answer = f"Analysis of {extract_subject_from_query(query)}:\n\n"
    
    # Add different perspectives
    if summaries:
        for i, summary in enumerate(summaries[:3], 1):
            answer += f"Perspective {i}: {summary}\n\n"
    
    # Add synthesis
    if fact_pack:
        answer += "Key findings: " + ". ".join(fact_pack[:3])
    
    return answer

def compose_research_answer(query: str, fact_pack: list, summaries: list) -> str:
    """Compose comprehensive research answer"""
    # Remove self-referential opening
    # Don't start with "Here's what I found"
    answer = ""
    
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

def extract_subject_from_query(query: str) -> str:
    """Extract the main subject from a query"""
    import re
    query_lower = query.lower()
    
    # Try to extract subject from common patterns
    patterns = [
        r'what is\s+(.+?)(\?|$)',
        r'who is\s+(.+?)(\?|$)',
        r'define\s+(.+?)(\?|$)',
        r'explain\s+(.+?)(\?|$)',
        r'describe\s+(.+?)(\?|$)'
    ]
    
    for pattern in patterns:
        match = re.search(pattern, query_lower, re.IGNORECASE)
        if match:
            subject = match.group(1).strip()
            # Capitalize properly
            return ' '.join(word.capitalize() for word in subject.split())
    
    # Fallback: use the query itself
    return query.strip('?').strip()

def extract_unique_domains(chunks: list) -> list:
    """Extract unique domains from chunks"""
    from urllib.parse import urlparse
    domains = set()
    
    for chunk in chunks:
        if isinstance(chunk, dict) and 'url' in chunk:
            parsed = urlparse(chunk['url'])
            domain = parsed.netloc.replace('www.', '')
            if domain:
                domains.add(domain)
    
    return list(domains)

def create_definition_bullets(fact_pack: list, query: str) -> list:
    """Create 3-6 bullet points for definition (each ≤14 words)"""
    bullets = []
    
    # Add key facts from fact pack
    for fact in fact_pack[:6]:
        if len(fact.split()) <= 14:
            bullets.append(fact)
        else:
            # Truncate to 14 words
            words = fact.split()[:14]
            bullets.append(' '.join(words))
    
    # Ensure we have 3-6 bullets
    if len(bullets) < 3:
        subject = extract_subject_from_query(query)
        bullets.append(f"Definition of {subject}")
        bullets.append(f"Key characteristics and features")
        bullets.append(f"Common applications and uses")
    
    return bullets[:6]

def create_analysis_bullets(fact_pack: list) -> list:
    """Create analysis bullet points"""
    bullets = []
    
    for fact in fact_pack[:6]:
        if len(fact.split()) <= 20:
            bullets.append(fact)
    
    if len(bullets) < 3:
        bullets.extend([
            "Multiple perspectives analyzed",
            "Key patterns identified",
            "Comprehensive assessment provided"
        ])
    
    return bullets[:6]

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