"""Feedback management system for QF Core Engine"""

import sqlite3
import json
from datetime import datetime
from typing import List, Dict, Optional
import logging
from pathlib import Path
from config import FEEDBACK_DB_PATH

logger = logging.getLogger(__name__)

class FeedbackManager:
    def __init__(self):
        self.db_path = Path(FEEDBACK_DB_PATH)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_database()

    def init_database(self):
        """Initialize the feedback database"""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Create tables
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    query TEXT NOT NULL,
                    response TEXT NOT NULL,
                    sources TEXT NOT NULL,
                    feedback_type TEXT NOT NULL,
                    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                    user_comment TEXT
                )
            ''')
            
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS query_patterns (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pattern TEXT NOT NULL,
                    frequency INTEGER DEFAULT 1,
                    avg_feedback_score REAL DEFAULT 0,
                    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS source_reliability (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    domain TEXT NOT NULL UNIQUE,
                    positive_count INTEGER DEFAULT 0,
                    negative_count INTEGER DEFAULT 0,
                    reliability_score REAL DEFAULT 0.5,
                    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            conn.commit()

    def add_feedback(self,
                    session_id: str,
                    query: str,
                    response: str,
                    sources: List[Dict],
                    feedback_type: str,
                    user_comment: Optional[str] = None):
        """Add feedback for a query-response pair"""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Insert feedback
            cursor.execute('''
                INSERT INTO feedback 
                (session_id, query, response, sources, feedback_type, user_comment)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (
                session_id,
                query,
                response,
                json.dumps(sources),
                feedback_type,
                user_comment
            ))
            
            # Update source reliability
            for source in sources:
                domain = self._extract_domain(source.get('url', ''))
                if domain:
                    if feedback_type == 'positive':
                        cursor.execute('''
                            INSERT INTO source_reliability (domain, positive_count, reliability_score)
                            VALUES (?, 1, 0.6)
                            ON CONFLICT(domain) DO UPDATE SET
                                positive_count = positive_count + 1,
                                reliability_score = CAST(positive_count + 1 AS REAL) / 
                                                  (positive_count + negative_count + 2),
                                last_updated = CURRENT_TIMESTAMP
                        ''', (domain,))
                    else:
                        cursor.execute('''
                            INSERT INTO source_reliability (domain, negative_count, reliability_score)
                            VALUES (?, 1, 0.4)
                            ON CONFLICT(domain) DO UPDATE SET
                                negative_count = negative_count + 1,
                                reliability_score = CAST(positive_count AS REAL) / 
                                                  (positive_count + negative_count + 1),
                                last_updated = CURRENT_TIMESTAMP
                        ''', (domain,))
            
            conn.commit()

    def get_source_reliability(self, url: str) -> float:
        """Get reliability score for a source domain"""
        domain = self._extract_domain(url)
        if not domain:
            return 0.5
        
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            cursor.execute(
                'SELECT reliability_score FROM source_reliability WHERE domain = ?',
                (domain,)
            )
            result = cursor.fetchone()
            
            return result[0] if result else 0.5

    def get_feedback_stats(self) -> Dict:
        """Get overall feedback statistics"""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Total feedback
            cursor.execute('SELECT COUNT(*) FROM feedback')
            total = cursor.fetchone()[0]
            
            # Positive vs negative
            cursor.execute('''
                SELECT feedback_type, COUNT(*) 
                FROM feedback 
                GROUP BY feedback_type
            ''')
            feedback_counts = dict(cursor.fetchall())
            
            # Most reliable sources
            cursor.execute('''
                SELECT domain, reliability_score, positive_count + negative_count as total
                FROM source_reliability
                WHERE total > 5
                ORDER BY reliability_score DESC
                LIMIT 10
            ''')
            top_sources = [
                {'domain': row[0], 'score': row[1], 'count': row[2]}
                for row in cursor.fetchall()
            ]
            
            return {
                'total_feedback': total,
                'positive_count': feedback_counts.get('positive', 0),
                'negative_count': feedback_counts.get('negative', 0),
                'top_reliable_sources': top_sources
            }

    def analyze_query_patterns(self) -> List[Dict]:
        """Analyze patterns in queries with feedback"""
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Get recent queries with feedback
            cursor.execute('''
                SELECT query, feedback_type
                FROM feedback
                WHERE timestamp > datetime('now', '-7 days')
            ''')
            
            queries = cursor.fetchall()
            
            # Simple pattern extraction (can be enhanced)
            patterns = {}
            for query, feedback in queries:
                # Extract key terms (simple approach)
                words = query.lower().split()
                for word in words:
                    if len(word) > 4:  # Skip short words
                        if word not in patterns:
                            patterns[word] = {'positive': 0, 'negative': 0}
                        
                        if feedback == 'positive':
                            patterns[word]['positive'] += 1
                        else:
                            patterns[word]['negative'] += 1
            
            # Calculate pattern scores
            pattern_scores = []
            for pattern, counts in patterns.items():
                total = counts['positive'] + counts['negative']
                if total >= 3:  # Minimum occurrences
                    score = counts['positive'] / total
                    pattern_scores.append({
                        'pattern': pattern,
                        'score': score,
                        'occurrences': total
                    })
            
            # Sort by score
            pattern_scores.sort(key=lambda x: x['score'], reverse=True)
            
            return pattern_scores[:20]

    def _extract_domain(self, url: str) -> Optional[str]:
        """Extract domain from URL"""
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            return parsed.netloc.lower()
        except:
            return None

    def get_learning_insights(self) -> Dict:
        """Get insights for continuous learning"""
        stats = self.get_feedback_stats()
        patterns = self.analyze_query_patterns()
        
        with sqlite3.connect(str(self.db_path)) as conn:
            cursor = conn.cursor()
            
            # Get feedback trend
            cursor.execute('''
                SELECT DATE(timestamp) as date, 
                       SUM(CASE WHEN feedback_type = 'positive' THEN 1 ELSE 0 END) as positive,
                       SUM(CASE WHEN feedback_type = 'negative' THEN 1 ELSE 0 END) as negative
                FROM feedback
                WHERE timestamp > datetime('now', '-30 days')
                GROUP BY date
                ORDER BY date
            ''')
            
            trends = [
                {
                    'date': row[0],
                    'positive': row[1],
                    'negative': row[2],
                    'ratio': row[1] / (row[1] + row[2]) if (row[1] + row[2]) > 0 else 0
                }
                for row in cursor.fetchall()
            ]
        
        return {
            'overall_stats': stats,
            'query_patterns': patterns,
            'feedback_trends': trends,
            'learning_recommendations': self._generate_recommendations(stats, patterns)
        }

    def _generate_recommendations(self, stats: Dict, patterns: List[Dict]) -> List[str]:
        """Generate learning recommendations based on feedback"""
        recommendations = []
        
        # Check overall performance
        if stats['total_feedback'] > 0:
            positive_rate = stats['positive_count'] / stats['total_feedback']
            if positive_rate < 0.6:
                recommendations.append(
                    "Consider improving response quality - positive feedback rate is below 60%"
                )
        
        # Check for problematic patterns
        low_score_patterns = [p for p in patterns if p['score'] < 0.4 and p['occurrences'] > 5]
        if low_score_patterns:
            patterns_str = ", ".join([p['pattern'] for p in low_score_patterns[:3]])
            recommendations.append(
                f"Queries containing these terms often receive negative feedback: {patterns_str}"
            )
        
        # Check source reliability
        if stats['top_reliable_sources']:
            top_domain = stats['top_reliable_sources'][0]['domain']
            recommendations.append(
                f"Prioritize content from {top_domain} - highest reliability score"
            )
        
        return recommendations