"""CLI command to bootstrap or rotate platform Superadmin credentials."""

import argparse
import sys

from app.core.config import get_settings
from app.core.database import get_session_factory
from app.services.superadmin_service import initialize_superadmin


def main() -> int:
    """Run Superadmin initialization or controlled rotation."""
    parser = argparse.ArgumentParser(
        description="Bootstrap or rotate the Velmiq platform Superadmin."
    )
    parser.add_argument(
        "--rotate",
        action="store_true",
        help="Rotate existing Superadmin username, email, and password from environment variables.",
    )
    args = parser.parse_args()

    settings = get_settings()
    session_factory = get_session_factory(settings.DATABASE_URL)

    db = session_factory()
    try:
        user, action = initialize_superadmin(
            db, settings, rotate_credentials=args.rotate
        )
        print(f"Superadmin {action}: {user.employee_id} ({user.email})")
        return 0
    except Exception as exc:
        db.rollback()
        print(f"Superadmin initialization failed: {exc}", file=sys.stderr)
        return 1
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())
