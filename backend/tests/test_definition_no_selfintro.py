"""
Test definition queries with no self-introduction
"""

import pytest
import httpx
import asyncio

BASE_URL = "http://127.0.0.1:8000"

@pytest.mark.asyncio
async def test_definition_no_selfintro():
    """Test that definition queries start with answer and have no self-intro"""
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            f"{BASE_URL}/qf-core/ask",
            json={"query": "what is chatgpt?"}
        )
        
        assert response.status_code == 200
        
        data = response.json()
        
        # Check answer starts with definition
        answer = data.get("answer", "")
        assert answer.startswith("ChatGPT is") or answer.startswith("Chatgpt is"), \
            f"Answer should start with definition, got: {answer[:50]}"
        
        # Check no self-introduction
        self_intro_patterns = [
            "I am", "We are", "Our platform", "QuantaFONS",
            "Q-Eli", "As an AI"
        ]
        
        for pattern in self_intro_patterns:
            assert pattern not in answer, \
                f"Answer contains self-introduction: {pattern}"
        
        # Check sources
        sources = data.get("sources", [])
        assert len(sources) >= 3, f"Expected at least 3 sources, got {len(sources)}"
        
        # Check unique domains
        domains = set(s.get("domain", "") for s in sources)
        assert len(domains) >= 3, f"Expected at least 3 unique domains, got {len(domains)}"
        
        # Check confidence
        confidence = data.get("confidence", 0)
        assert confidence >= 0.6, f"Expected confidence >= 0.6, got {confidence}"

if __name__ == "__main__":
    # Run test directly
    asyncio.run(test_definition_no_selfintro())
    print("✓ Definition no self-intro test passed")