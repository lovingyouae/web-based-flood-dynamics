"""Celery application for background processing jobs (satellite analysis, DEM
processing). No tasks are registered yet in the MVP — the worker container
runs this so the queue infrastructure is in place for Phase 5/6.
"""
from celery import Celery

from app.core.config import settings

celery_app = Celery("flood_monitoring", broker=settings.redis_url, backend=settings.redis_url)
celery_app.conf.task_default_queue = "flood_monitoring"
