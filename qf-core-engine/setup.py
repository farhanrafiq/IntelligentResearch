"""Setup script for QF Core Engine"""

from setuptools import setup, find_packages

setup(
    name="qf-core-engine",
    version="1.0.0",
    description="Independent AI Engine for QuantaFONS - 'Every Brain. One Interface.'",
    packages=find_packages(),
    python_requires=">=3.8",
    install_requires=[
        "fastapi>=0.109.0",
        "uvicorn>=0.27.0",
        "requests>=2.31.0",
        "beautifulsoup4>=4.12.3",
        "newspaper3k>=0.2.8",
        "html2text>=2020.1.16",
        "spacy>=3.7.2",
        "nltk>=3.8.1",
        "sentence-transformers>=2.2.2",
        "scikit-learn>=1.3.2",
        "transformers>=4.36.2",
        "torch>=2.1.2",
        "faiss-cpu>=1.7.4",
        "chromadb>=0.4.22",
        "aiofiles>=23.2.1",
        "python-multipart>=0.0.6",
        "httpx>=0.26.0",
        "lxml>=5.1.0"
    ],
    entry_points={
        "console_scripts": [
            "qf-core-engine=api_server:main",
        ],
    },
)