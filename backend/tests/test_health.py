"""
Health check test
"""

import pytest
import httpx
import asyncio

BASE_URL = "http://127.0.0.1:8000"

@pytest.mark.asyncio
async def test_health_endpoint():
    """Test that health endpoint returns OK"""
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{BASE_URL}/qf-core/health")
        
        assert response.status_code == 200
        
        data = response.json()
        assert data["status"] in ["ok", "degraded"]
        assert "retriever" in data
        assert "summarizer" in data
        assert "reasoner" in data
        assert "agents" in data
        assert isinstance(data["agents"], list)

if __name__ == "__main__":
    # Run test directly
    asyncio.run(test_health_endpoint())
    print("✓ Health check test passed")