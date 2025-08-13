"""Health endpoint test"""
import requests

def test_health():
    """Test health endpoint"""
    r = requests.get('http://127.0.0.1:8000/qf-core/health')
    assert r.status_code == 200
    
    data = r.json()
    assert data.get('status') == 'ok'
    assert 'retriever' in data
    assert 'summarizer' in data
    assert 'reasoner' in data
    
    print("✓ Health check passed")

if __name__ == "__main__":
    test_health()