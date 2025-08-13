"""Normal mode endpoint tests"""
import requests
import time

def test_simple_fact():
    """Test simple factual query"""
    r = requests.post(
        'http://127.0.0.1:8000/qf-core/ask',
        json={'query': 'Capital of France'}
    )
    assert r.status_code == 200
    
    data = r.json()
    assert 'Paris' in data.get('answer', '') or any('Paris' in b for b in data.get('bullets', []))
    assert data.get('confidence', 0) >= 0.5
    assert 'error' not in data or data['error'] is None
    
    print("✓ Simple fact test passed")

def test_math():
    """Test mathematical query"""
    r = requests.post(
        'http://127.0.0.1:8000/qf-core/ask',
        json={'query': 'Solve: (2x+6)=0; find x'}
    )
    assert r.status_code == 200
    
    data = r.json()
    assert 'x' in data.get('answer', '') or 'x =' in data.get('answer', '')
    assert data.get('confidence', 0) > 0
    
    print("✓ Math test passed")

def test_conversational():
    """Test conversational query"""
    r = requests.post(
        'http://127.0.0.1:8000/qf-core/ask',
        json={'query': 'Hello'}
    )
    assert r.status_code == 200
    
    data = r.json()
    assert len(data.get('answer', '')) > 0
    assert data.get('confidence', 0) > 0.8
    
    print("✓ Conversational test passed")

def test_research():
    """Test research query"""
    r = requests.post(
        'http://127.0.0.1:8000/qf-core/ask',
        json={'query': 'What is quantum computing and how does it work?'}
    )
    assert r.status_code == 200
    
    data = r.json()
    assert len(data.get('answer', '')) > 50
    assert len(data.get('bullets', [])) > 0
    assert len(data.get('sources', [])) > 0
    assert data.get('confidence', 0) > 0.3
    
    print("✓ Research test passed")

def test_error_handling():
    """Test error handling"""
    r = requests.post(
        'http://127.0.0.1:8000/qf-core/ask',
        json={'query': ''}
    )
    assert r.status_code == 200  # Should always return 200
    
    data = r.json()
    assert 'answer' in data
    assert 'bullets' in data
    assert 'sources' in data
    assert 'confidence' in data
    assert 'reasoning_summary' in data
    
    print("✓ Error handling test passed")

if __name__ == "__main__":
    print("Running Q-Eli S1 Normal Mode tests...")
    test_simple_fact()
    test_math()
    test_conversational()
    test_research()
    test_error_handling()
    print("\n✅ All tests passed!")