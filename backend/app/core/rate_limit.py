"""Simple in-memory sliding-window rate limiter for authentication endpoints."""

from collections import defaultdict, deque
import threading
import time

from fastapi import HTTPException, Request, status


class SlidingWindowRateLimiter:
    """Thread-safe in-memory rate limiter keyed by scope and client identifier."""

    def __init__(self) -> None:
        self._events: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def check(self, key: str, max_requests: int, window_seconds: int) -> None:
        """Record a request or raise HTTP 429 if the rate limit is exceeded."""
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._events[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait and try again.",
                )

            bucket.append(now)

    def reset(self) -> None:
        """Clear all tracked rate-limit buckets (intended for testing)."""
        with self._lock:
            self._events.clear()


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip(request: Request) -> str:
    """Extract the best-effort client IP address from the incoming request."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def enforce_rate_limit(
    scope: str, max_requests: int = 10, window_seconds: int = 60
):
    """Return a FastAPI dependency that enforces a rate limit per client IP."""

    def _dependency(request: Request) -> None:
        client_ip = get_client_ip(request)
        rate_limiter.check(f"{scope}:{client_ip}", max_requests, window_seconds)

    return _dependency
