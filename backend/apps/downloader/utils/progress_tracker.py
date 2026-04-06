"""
Thread-safe in-memory progress tracker for active downloads.
"""

import threading
import time


class ProgressTracker:
    """Singleton progress store backed by a plain dict with a lock."""

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._store = {}
                    cls._instance._store_lock = threading.Lock()
        return cls._instance

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def create(self, download_id: str) -> dict:
        """Register a new download."""
        entry = {
            'download_id': download_id,
            'status': 'pending',
            'total_bytes': 0,
            'downloaded_bytes': 0,
            'percentage': 0,
            'filename': '',
            'speed': '',
            'eta': '',
            'created_at': time.time(),
        }
        with self._store_lock:
            self._store[download_id] = entry
        return entry

    def update(self, download_id: str, **kwargs) -> None:
        """Update progress fields for a download."""
        with self._store_lock:
            if download_id in self._store:
                self._store[download_id].update(kwargs)

    def get(self, download_id: str) -> dict | None:
        """Return current progress snapshot (or None)."""
        with self._store_lock:
            entry = self._store.get(download_id)
            return dict(entry) if entry else None

    def delete(self, download_id: str) -> None:
        """Remove a finished download entry."""
        with self._store_lock:
            self._store.pop(download_id, None)

    def all_active(self) -> list[dict]:
        """Return list of all non-completed entries."""
        with self._store_lock:
            return [
                dict(v)
                for v in self._store.values()
                if v['status'] not in ('completed', 'failed')
            ]


# Module-level singleton for convenience
tracker = ProgressTracker()
