"""Input normalization and validation helpers."""

import re

_ORG_CODE_RE = re.compile(r"^[A-Z0-9][A-Z0-9_-]{1,31}$")


def normalize_email(email: str) -> str:
    """Normalize an email address to trimmed lowercase."""
    return email.strip().lower()


def normalize_organization_code(code: str) -> str:
    """Normalize and validate an organization code (2-32 chars, A-Z, 0-9, _, -)."""
    normalized = code.strip().upper()
    if not _ORG_CODE_RE.match(normalized):
        raise ValueError(
            "Organization code must be 2-32 characters of letters, numbers, hyphens, or underscores."
        )
    return normalized


def require_non_empty(value: str, field_label: str) -> str:
    """Trim a string and ensure it is not blank."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_label} cannot be empty.")
    return cleaned
