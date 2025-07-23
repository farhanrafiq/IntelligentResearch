"""
Memory Manager - Long-term storage for query-answer-source-feedback data
"""

import sqlite3
import json
import jsonlines
from datetime import datetime
from typing import Dict, List, Optional, Tuple
import os
from pathlib import Path

class MemoryManager:
    def __init__(self, db_path: str = "qf_core_engine/architecture_engine/memory.db",
                 log_path: str = "qf_core_engine/architecture_engine/logs/"):
        self.db_path = db_path
        self.log_path = Path(log_path)
        self.log_path.mkdir(parents=True, exist_ok=True)
        self._initialize_db()
    
    def _initialize_db(self):
        """Initialize SQLite database with required tables"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Main memory table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS query_memory (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                query TEXT NOT NULL,
                mode TEXT,
                output TEXT,
                reasoning_trace TEXT,
                sources TEXT,
                feedback TEXT,
                success_score REAL DEFAULT 0.5,
                contradiction_detected BOOLEAN DEFAULT 0,
                confidence_level REAL,
                metadata TEXT
            )
        ''')
        
        # Pattern tracking table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS reasoning_patterns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pattern_type TEXT,
                pattern_content TEXT,
                success_rate REAL,
                usage_count INTEGER DEFAULT 0,
                last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Source reliability table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS source_reliability (
                source_domain TEXT PRIMARY KEY,
                reliability_score REAL DEFAULT 0.5,
                contradiction_count INTEGER DEFAULT 0,
                success_count INTEGER DEFAULT 0,
                total_uses INTEGER DEFAULT 0
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def store_interaction(self, query: str, output: str, mode: str = "research",
                         reasoning_trace: List[str] = None, sources: List[Dict] = None,
                         feedback: Optional[str] = None, metadata: Dict = None) -> int:
        """Store a complete interaction in memory"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Calculate initial success score based on output characteristics
        success_score = self._calculate_success_score(output, sources)
        
        cursor.execute('''
            INSERT INTO query_memory 
            (query, mode, output, reasoning_trace, sources, feedback, success_score, metadata)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            query,
            mode,
            output,
            json.dumps(reasoning_trace or []),
            json.dumps(sources or []),
            feedback,
            success_score,
            json.dumps(metadata or {})
        ))
        
        interaction_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        # Also log to JSONL for easier analysis
        self._log_to_jsonl(interaction_id, query, output, mode, reasoning_trace, sources, feedback)
        
        return interaction_id
    
    def update_feedback(self, interaction_id: int, feedback: str, success_score: float = None):
        """Update feedback for a previous interaction"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        if success_score is not None:
            cursor.execute('''
                UPDATE query_memory 
                SET feedback = ?, success_score = ?
                WHERE id = ?
            ''', (feedback, success_score, interaction_id))
        else:
            cursor.execute('''
                UPDATE query_memory 
                SET feedback = ?
                WHERE id = ?
            ''', (feedback, interaction_id))
        
        conn.commit()
        conn.close()
    
    def get_similar_queries(self, query: str, limit: int = 10) -> List[Dict]:
        """Retrieve similar past queries (simple keyword matching for now)"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Simple keyword-based similarity (will be enhanced with embeddings)
        keywords = query.lower().split()
        keyword_conditions = ' OR '.join([f"LOWER(query) LIKE '%{kw}%'" for kw in keywords])
        
        cursor.execute(f'''
            SELECT id, query, output, mode, success_score, timestamp
            FROM query_memory
            WHERE {keyword_conditions}
            ORDER BY success_score DESC
            LIMIT ?
        ''', (limit,))
        
        results = []
        for row in cursor.fetchall():
            results.append({
                'id': row[0],
                'query': row[1],
                'output': row[2],
                'mode': row[3],
                'success_score': row[4],
                'timestamp': row[5]
            })
        
        conn.close()
        return results
    
    def get_reasoning_patterns(self, min_success_rate: float = 0.6) -> List[Dict]:
        """Get successful reasoning patterns"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT pattern_type, pattern_content, success_rate, usage_count
            FROM reasoning_patterns
            WHERE success_rate >= ?
            ORDER BY success_rate DESC, usage_count DESC
        ''', (min_success_rate,))
        
        patterns = []
        for row in cursor.fetchall():
            patterns.append({
                'type': row[0],
                'content': json.loads(row[1]),
                'success_rate': row[2],
                'usage_count': row[3]
            })
        
        conn.close()
        return patterns
    
    def update_source_reliability(self, source_domain: str, was_successful: bool,
                                 had_contradiction: bool = False):
        """Update reliability score for a source"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Insert or update source reliability
        cursor.execute('''
            INSERT INTO source_reliability (source_domain, total_uses)
            VALUES (?, 1)
            ON CONFLICT(source_domain) DO UPDATE SET
                total_uses = total_uses + 1,
                success_count = success_count + ?,
                contradiction_count = contradiction_count + ?,
                reliability_score = CAST(success_count + ? AS REAL) / total_uses
        ''', (source_domain, int(was_successful), int(had_contradiction), int(was_successful)))
        
        conn.commit()
        conn.close()
    
    def get_training_data(self, min_interactions: int = 100) -> Tuple[List[Dict], Dict]:
        """Get data for training cycles"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Get recent successful interactions
        cursor.execute('''
            SELECT * FROM query_memory
            WHERE success_score > 0.5
            ORDER BY timestamp DESC
            LIMIT ?
        ''', (min_interactions * 2,))
        
        interactions = []
        for row in cursor.fetchall():
            interactions.append({
                'id': row[0],
                'timestamp': row[1],
                'query': row[2],
                'mode': row[3],
                'output': row[4],
                'reasoning_trace': json.loads(row[5] or '[]'),
                'sources': json.loads(row[6] or '[]'),
                'feedback': row[7],
                'success_score': row[8],
                'contradiction_detected': row[9],
                'confidence_level': row[10],
                'metadata': json.loads(row[11] or '{}')
            })
        
        # Get source reliability data
        cursor.execute('SELECT * FROM source_reliability')
        source_stats = {}
        for row in cursor.fetchall():
            source_stats[row[0]] = {
                'reliability_score': row[1],
                'contradiction_count': row[2],
                'success_count': row[3],
                'total_uses': row[4]
            }
        
        conn.close()
        return interactions, source_stats
    
    def _calculate_success_score(self, output: str, sources: List[Dict]) -> float:
        """Calculate initial success score based on output quality indicators"""
        score = 0.5  # Base score
        
        # Check for completeness indicators
        if len(output) > 200:
            score += 0.1
        if sources and len(sources) > 3:
            score += 0.1
        if "confidence:" in output.lower():
            score += 0.05
        if any(indicator in output.lower() for indicator in ["however", "although", "alternatively"]):
            score += 0.1  # Shows balanced reasoning
        if "error" in output.lower() or "failed" in output.lower():
            score -= 0.2
        
        return max(0.0, min(1.0, score))
    
    def _log_to_jsonl(self, interaction_id: int, query: str, output: str, 
                     mode: str, reasoning_trace: List[str], sources: List[Dict],
                     feedback: Optional[str]):
        """Log interaction to JSONL file for easier analysis"""
        log_file = self.log_path / f"interactions_{datetime.now().strftime('%Y%m')}.jsonl"
        
        with jsonlines.open(log_file, mode='a') as writer:
            writer.write({
                'id': interaction_id,
                'timestamp': datetime.now().isoformat(),
                'query': query,
                'mode': mode,
                'output': output,
                'reasoning_trace': reasoning_trace,
                'sources': sources,
                'feedback': feedback
            })
    
    def store_reasoning_pattern(self, pattern_type: str, pattern_content: Dict,
                              initial_success_rate: float = 0.5):
        """Store a new reasoning pattern"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT OR REPLACE INTO reasoning_patterns 
            (pattern_type, pattern_content, success_rate, usage_count)
            VALUES (?, ?, ?, COALESCE((SELECT usage_count FROM reasoning_patterns 
                                      WHERE pattern_type = ? AND pattern_content = ?), 0) + 1)
        ''', (pattern_type, json.dumps(pattern_content), initial_success_rate,
              pattern_type, json.dumps(pattern_content)))
        
        conn.commit()
        conn.close()