"""Regression tests for FixPack V2 - Ensuring no self-introduction and answer-first responses"""
import pytest
import httpx
import asyncio
import re

API_URL = "http://localhost:8000/qf-core/ask"

def test_definition_chatgpt():
    """Test that 'what is chatgpt?' returns a direct definition without self-introduction"""
    response = httpx.post(API_URL, json={"query": "what is chatgpt?"}, timeout=30)
    
    assert response.status_code == 200
    data = response.json()
    
    # Check response structure
    assert 'answer' in data
    assert 'sources' in data
    assert 'bullets' in data
    assert 'reasoning_summary' in data
    assert 'confidence' in data
    
    # Check answer starts with direct definition
    answer = data['answer']
    assert answer, "Answer should not be empty"
    
    # Should start with "ChatGPT is" or similar
    assert re.search(r'^ChatGPT is', answer, re.IGNORECASE), \
        f"Answer should start with direct definition. Got: {answer[:100]}"
    
    # Should NOT contain self-introduction
    self_intro_patterns = [
        r"I am", r"I'm", r"We are", r"Our platform", r"As an AI",
        r"QuantaFONS", r"Q-Eli"
    ]
    for pattern in self_intro_patterns:
        assert not re.search(pattern, answer, re.IGNORECASE), \
            f"Answer contains self-introduction pattern '{pattern}': {answer[:200]}"
    
    # Should have sources
    assert len(data['sources']) >= 3, \
        f"Should have at least 3 sources. Got: {len(data['sources'])}"
    
    # Should have good confidence
    assert data['confidence'] >= 0.6, \
        f"Confidence should be >= 0.6. Got: {data['confidence']}"

def test_definition_javascript():
    """Test that 'what is javascript?' returns a direct definition"""
    response = httpx.post(API_URL, json={"query": "what is javascript?"}, timeout=30)
    
    assert response.status_code == 200
    data = response.json()
    
    answer = data['answer']
    assert answer, "Answer should not be empty"
    
    # Should start with "JavaScript is" or similar
    assert re.search(r'^JavaScript is', answer, re.IGNORECASE), \
        f"Answer should start with direct definition. Got: {answer[:100]}"
    
    # No self-introduction
    assert not re.search(r"(I am|I'm|We are|Our platform)", answer, re.IGNORECASE), \
        f"Answer contains self-introduction: {answer[:200]}"
    
    # Should have bullets
    assert len(data['bullets']) >= 3, \
        f"Should have at least 3 bullets. Got: {len(data['bullets'])}"
    
    # Should have sources
    assert len(data['sources']) >= 3, \
        f"Should have at least 3 sources. Got: {len(data['sources'])}"

def test_no_self_intro_on_random():
    """Test that random queries don't trigger self-introduction"""
    response = httpx.post(API_URL, json={"query": "explain SWOT analysis briefly"}, timeout=30)
    
    assert response.status_code == 200
    data = response.json()
    
    answer = data['answer']
    assert answer, "Answer should not be empty"
    
    # Should NOT contain self-introduction
    self_intro_patterns = [
        r"^(I am|I'm|We are|Our platform|As an AI)",
        r"QuantaFONS", r"Q-Eli", r"Let me introduce"
    ]
    for pattern in self_intro_patterns:
        assert not re.search(pattern, answer, re.IGNORECASE | re.MULTILINE), \
            f"Answer contains self-introduction pattern '{pattern}': {answer[:200]}"
    
    # Should have bullets and citations
    assert len(data['bullets']) > 0, "Should have bullets"
    assert len(data['sources']) >= 3, "Should have at least 3 sources"

def test_definition_triggers():
    """Test various definition trigger patterns"""
    queries = [
        "what is python?",
        "who is elon musk?",
        "define machine learning",
        "explain quantum computing briefly"
    ]
    
    for query in queries:
        response = httpx.post(API_URL, json={"query": query}, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        answer = data['answer']
        
        # Extract subject from query
        subject = re.sub(r'^(what is|who is|define|explain)\s+', '', query.lower())
        subject = subject.replace('?', '').replace(' briefly', '').strip()
        
        # Check answer addresses the subject directly
        assert subject.split()[0] in answer.lower()[:200], \
            f"Answer should address '{subject}' directly. Got: {answer[:100]}"
        
        # No self-introduction
        assert not re.search(r"^(I am|I'm|We are)", answer, re.IGNORECASE), \
            f"Query '{query}' triggered self-introduction: {answer[:100]}"

def test_factual_queries():
    """Test factual queries get direct answers"""
    queries = [
        "how many planets are in the solar system?",
        "when was the internet invented?",
        "where is the great wall of china?"
    ]
    
    for query in queries:
        response = httpx.post(API_URL, json={"query": query}, timeout=30)
        assert response.status_code == 200
        
        data = response.json()
        answer = data['answer']
        
        # Should provide direct answer
        assert answer and len(answer) > 10, \
            f"Should provide substantive answer for '{query}'"
        
        # No self-introduction
        assert not re.search(r"(I am|I'm|QuantaFONS|Q-Eli)", answer, re.IGNORECASE), \
            f"Factual query '{query}' triggered self-introduction"

def test_temperature_control():
    """Test that definitions use low temperature (more consistent)"""
    # Make multiple requests for the same definition
    responses = []
    for _ in range(3):
        response = httpx.post(API_URL, json={"query": "what is REST API?"}, timeout=30)
        assert response.status_code == 200
        responses.append(response.json()['answer'][:50])
    
    # Check responses are similar (low temperature should give consistent results)
    # At least 2 out of 3 should start similarly
    similar_count = 0
    for i in range(len(responses)):
        for j in range(i+1, len(responses)):
            if responses[i][:20].lower() == responses[j][:20].lower():
                similar_count += 1
    
    assert similar_count >= 1, \
        f"Low temperature should give consistent starts. Got: {responses}"

if __name__ == "__main__":
    # Run tests
    print("Running FixPack V2 regression tests...")
    
    try:
        test_definition_chatgpt()
        print("✓ test_definition_chatgpt passed")
    except AssertionError as e:
        print(f"✗ test_definition_chatgpt failed: {e}")
    
    try:
        test_definition_javascript()
        print("✓ test_definition_javascript passed")
    except AssertionError as e:
        print(f"✗ test_definition_javascript failed: {e}")
    
    try:
        test_no_self_intro_on_random()
        print("✓ test_no_self_intro_on_random passed")
    except AssertionError as e:
        print(f"✗ test_no_self_intro_on_random failed: {e}")
    
    try:
        test_definition_triggers()
        print("✓ test_definition_triggers passed")
    except AssertionError as e:
        print(f"✗ test_definition_triggers failed: {e}")
    
    try:
        test_factual_queries()
        print("✓ test_factual_queries passed")
    except AssertionError as e:
        print(f"✗ test_factual_queries failed: {e}")
    
    try:
        test_temperature_control()
        print("✓ test_temperature_control passed")
    except AssertionError as e:
        print(f"✗ test_temperature_control failed: {e}")
    
    print("\nAll tests completed!")