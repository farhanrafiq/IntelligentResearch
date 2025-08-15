"""
Job Scheduler - Local in-process scheduler for saved queries
"""

import asyncio
import json
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from pathlib import Path
import hashlib

logger = logging.getLogger(__name__)

class JobScheduler:
    """Local job scheduler for periodic query execution"""
    
    def __init__(self):
        self.jobs = {}
        self.running = False
        self.job_storage_path = Path("backend/jobs/saved_jobs.json")
        self.results_path = Path("backend/jobs/results")
        self.results_path.mkdir(exist_ok=True)
        self._load_jobs()
    
    def start(self):
        """Start the scheduler"""
        self.running = True
        asyncio.create_task(self._run_scheduler())
        logger.info("Job scheduler started")
    
    def stop(self):
        """Stop the scheduler"""
        self.running = False
        self._save_jobs()
        logger.info("Job scheduler stopped")
    
    def add_job(self, query: str, cron: str, roles: Optional[List[str]] = None) -> str:
        """
        Add a job to the scheduler
        
        Args:
            query: Query to execute
            cron: Cron expression (simplified)
            roles: Agent roles to use
            
        Returns:
            Job ID
        """
        # Generate job ID
        job_id = hashlib.md5(f"{query}{datetime.now().isoformat()}".encode()).hexdigest()[:8]
        
        self.jobs[job_id] = {
            "query": query,
            "cron": cron,
            "roles": roles or ["researcher"],
            "created_at": datetime.now().isoformat(),
            "last_run": None,
            "next_run": self._calculate_next_run(cron),
            "status": "scheduled"
        }
        
        self._save_jobs()
        logger.info(f"Added job {job_id}: {query[:50]}...")
        
        return job_id
    
    def remove_job(self, job_id: str) -> bool:
        """Remove a job"""
        if job_id in self.jobs:
            del self.jobs[job_id]
            self._save_jobs()
            logger.info(f"Removed job {job_id}")
            return True
        return False
    
    async def _run_scheduler(self):
        """Main scheduler loop"""
        while self.running:
            try:
                # Check for jobs to run
                now = datetime.now()
                
                for job_id, job in self.jobs.items():
                    if job["status"] != "scheduled":
                        continue
                    
                    next_run = datetime.fromisoformat(job["next_run"])
                    
                    if now >= next_run:
                        # Run the job
                        asyncio.create_task(self._execute_job(job_id, job))
                        
                        # Update next run time
                        job["last_run"] = now.isoformat()
                        job["next_run"] = self._calculate_next_run(job["cron"])
                        self._save_jobs()
                
                # Sleep for a minute
                await asyncio.sleep(60)
                
            except Exception as e:
                logger.error(f"Scheduler error: {str(e)}")
                await asyncio.sleep(60)
    
    async def _execute_job(self, job_id: str, job: Dict[str, Any]):
        """Execute a scheduled job"""
        logger.info(f"Executing job {job_id}")
        
        try:
            # Import runner (avoid circular import)
            from backend.qf_core.runner import NormalModeRunner
            
            # Create runner instance
            runner = NormalModeRunner()
            
            # Execute query
            result = await runner.process(
                query=job["query"],
                roles=job["roles"]
            )
            
            # Save result
            self._save_result(job_id, result)
            
            logger.info(f"Job {job_id} completed successfully")
            
        except Exception as e:
            logger.error(f"Job {job_id} failed: {str(e)}")
            self._save_result(job_id, {"error": str(e)})
    
    def _save_result(self, job_id: str, result: Dict[str, Any]):
        """Save job result to file"""
        timestamp = datetime.now().isoformat().replace(':', '-')
        result_file = self.results_path / f"{job_id}_{timestamp}.json"
        
        with open(result_file, 'w') as f:
            json.dump({
                "job_id": job_id,
                "timestamp": timestamp,
                "result": result
            }, f, indent=2)
        
        logger.info(f"Saved result to {result_file}")
    
    def _calculate_next_run(self, cron: str) -> str:
        """
        Calculate next run time from cron expression
        Simplified implementation - supports basic patterns
        """
        now = datetime.now()
        
        # Parse simple cron patterns
        if cron == "*/30 * * * *":  # Every 30 minutes
            minutes_to_add = 30
        elif cron == "0 * * * *":  # Every hour
            minutes_to_add = 60
        elif cron == "0 0 * * *":  # Daily
            minutes_to_add = 1440
        else:
            # Default to hourly
            minutes_to_add = 60
        
        next_run = now.replace(second=0, microsecond=0)
        
        # Add minutes
        import datetime as dt
        next_run += dt.timedelta(minutes=minutes_to_add)
        
        return next_run.isoformat()
    
    def _load_jobs(self):
        """Load jobs from storage"""
        if self.job_storage_path.exists():
            try:
                with open(self.job_storage_path, 'r') as f:
                    self.jobs = json.load(f)
                logger.info(f"Loaded {len(self.jobs)} jobs")
            except Exception as e:
                logger.error(f"Failed to load jobs: {str(e)}")
                self.jobs = {}
        else:
            self.jobs = {}
    
    def _save_jobs(self):
        """Save jobs to storage"""
        try:
            self.job_storage_path.parent.mkdir(exist_ok=True)
            with open(self.job_storage_path, 'w') as f:
                json.dump(self.jobs, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save jobs: {str(e)}")
    
    def get_jobs(self) -> Dict[str, Any]:
        """Get all jobs"""
        return self.jobs
    
    def get_job_results(self, job_id: str) -> List[Dict[str, Any]]:
        """Get results for a job"""
        results = []
        
        for result_file in self.results_path.glob(f"{job_id}_*.json"):
            try:
                with open(result_file, 'r') as f:
                    results.append(json.load(f))
            except:
                pass
        
        return sorted(results, key=lambda x: x.get("timestamp", ""), reverse=True)