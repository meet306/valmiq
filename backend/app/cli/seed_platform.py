"""CLI seeder for Velmiq in-depth curriculum, assessments, and demo organization."""

import argparse
import sys

from app.core.config import get_settings
from app.core.database import get_session_factory
from app.services.seed_service import seed_all_active_organizations


def main() -> int:
    """Seed deep training modules, assessments, and the APEX demo organization."""
    parser = argparse.ArgumentParser(
        description="Seed Velmiq curriculum modules, assessments, and demo organization."
    )
    parser.add_argument(
        "--no-assign",
        action="store_true",
        help="Create modules and assessments without assigning them to employees.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Seed demo organization even if PLATFORM_DATA_RESET was previously run.",
    )
    args = parser.parse_args()

    settings = get_settings()
    session_factory = get_session_factory(settings.DATABASE_URL)
    db = session_factory()
    try:
        summary = seed_all_active_organizations(
            db, assign_to_employees=not args.no_assign, force=args.force
        )
        demo = summary["demo"]
        print(
            f"Velmiq seeder complete -> Org {demo['organization_code']} "
            f"(created={demo['created_org']}, modules_added={demo['modules_added']}, "
            f"assessments_added={demo['assessments_added']}, "
            f"assignments_created={demo['assignments_created']}, "
            f"other_orgs_synced={summary['other_orgs_synced']})"
        )
        return 0
    except Exception as exc:
        db.rollback()
        print(f"Seeder failed: {exc}", file=sys.stderr)
        return 1
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())
