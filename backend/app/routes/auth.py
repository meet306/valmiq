"""Authentication routes for organization users and platform Superadmin."""

from fastapi import APIRouter, Depends, Query, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.dependencies import get_current_session, get_current_user
from app.core.rate_limit import enforce_rate_limit, get_client_ip
from app.core.security import constant_time_equals, generate_secure_token, hash_token
from app.models import Organization, User, UserSession
from app.schemas.auth import (
    AcceptInvitationRequest,
    AuthenticatedUserResponse,
    AuthOrganizationSummary,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    InvitationVerifyResponse,
    MessageResponse,
    OrganizationLoginOption,
    OrganizationLoginRequest,
    ResetPasswordRequest,
    ResetPasswordVerifyResponse,
    SuperadminLoginRequest,
)
from app.services.auth_service import (
    CSRF_COOKIE_NAME,
    SESSION_COOKIE_NAME,
    authenticate_organization_user,
    authenticate_superadmin,
    change_user_password,
    clear_auth_cookies,
    complete_password_reset,
    get_user_permission_names,
    list_active_organizations_for_login,
    logout_session,
    request_password_reset,
    set_auth_cookies,
    verify_password_reset_token,
)
from app.services.invitation_service import accept_invitation, verify_invitation_token

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _build_auth_response(
    db: Session,
    user: User,
    org: Organization | None,
    csrf_token: str,
) -> AuthenticatedUserResponse:
    org_summary = (
        AuthOrganizationSummary(
            id=org.id,
            name=org.name,
            organization_code=org.organization_code,
            status=org.status,
        )
        if org is not None
        else None
    )
    return AuthenticatedUserResponse(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        employee_id=user.employee_id,
        role=user.role,
        status=user.status,
        organization_id=user.organization_id,
        organization=org_summary,
        permissions=get_user_permission_names(db, user),
        csrf_token=csrf_token,
    )


@router.get("/organizations", response_model=list[OrganizationLoginOption])
def get_login_organizations(
    db: Session = Depends(get_db),
) -> list[OrganizationLoginOption]:
    """Return active organizations for the public login selector."""
    orgs = list_active_organizations_for_login(db)
    return [
        OrganizationLoginOption(
            id=org.id, name=org.name, organization_code=org.organization_code
        )
        for org in orgs
    ]


@router.post(
    "/login",
    response_model=AuthenticatedUserResponse,
    dependencies=[Depends(enforce_rate_limit("org_login", max_requests=10, window_seconds=60))],
)
def login_organization_user(
    payload: OrganizationLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUserResponse:
    """Authenticate any account (Superadmin, Admin, Sub Admin, Employee) and issue cookies."""
    user, org, raw_session_token, raw_csrf_token = authenticate_organization_user(
        db,
        settings,
        organization_id=payload.organization_id,
        organization_code=payload.organization_code,
        identifier=payload.identifier,
        password=payload.password,
        remember_me=payload.remember_me,
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
        previous_raw_session_token=request.cookies.get(SESSION_COOKIE_NAME),
    )
    set_auth_cookies(
        response, settings, raw_session_token, raw_csrf_token, payload.remember_me
    )
    return _build_auth_response(db, user, org, raw_csrf_token)


@router.post(
    "/superadmin/login",
    response_model=AuthenticatedUserResponse,
    dependencies=[
        Depends(enforce_rate_limit("superadmin_login", max_requests=8, window_seconds=60))
    ],
)
def login_superadmin(
    payload: SuperadminLoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUserResponse:
    """Authenticate the platform Superadmin through the dedicated route."""
    user, raw_session_token, raw_csrf_token = authenticate_superadmin(
        db,
        settings,
        identifier=payload.identifier,
        password=payload.password,
        remember_me=payload.remember_me,
        ip_address=get_client_ip(request),
        user_agent=request.headers.get("User-Agent"),
        previous_raw_session_token=request.cookies.get(SESSION_COOKIE_NAME),
    )
    set_auth_cookies(
        response, settings, raw_session_token, raw_csrf_token, payload.remember_me
    )
    return _build_auth_response(db, user, None, raw_csrf_token)


@router.post("/logout", response_model=MessageResponse)
def logout(
    response: Response,
    session: UserSession = Depends(get_current_session),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Revoke the active server-side session and clear auth cookies."""
    logout_session(db, session, current_user)
    clear_auth_cookies(response, settings)
    return MessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=AuthenticatedUserResponse)
def get_current_auth_profile(
    request: Request,
    response: Response,
    session: UserSession = Depends(get_current_session),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUserResponse:
    """Return the authenticated user's profile, organization, and CSRF token."""
    org: Organization | None = None
    if current_user.organization_id is not None:
        org = db.scalar(
            select(Organization).where(Organization.id == current_user.organization_id)
        )

    csrf_token = request.cookies.get(CSRF_COOKIE_NAME)
    if not csrf_token or not constant_time_equals(
        hash_token(csrf_token, settings.APP_SECRET_KEY),
        session.csrf_token_hash,
    ):
        csrf_token = generate_secure_token(32)
        session.csrf_token_hash = hash_token(csrf_token, settings.APP_SECRET_KEY)
        db.commit()
        response.set_cookie(
            key=CSRF_COOKIE_NAME,
            value=csrf_token,
            httponly=False,
            secure=settings.is_production,
            samesite="lax",
            path="/",
        )

    return _build_auth_response(db, current_user, org, csrf_token)


@router.get("/invitation/verify", response_model=InvitationVerifyResponse)
def verify_invitation(
    token: str = Query(..., min_length=10, max_length=512),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> InvitationVerifyResponse:
    """Validate an invitation token before rendering the password setup form."""
    _inv, user, org = verify_invitation_token(db, settings, token)
    return InvitationVerifyResponse(
        valid=True,
        full_name=user.full_name,
        email=user.email,
        organization_name=org.name,
        role=user.role,
    )


@router.post(
    "/accept-invitation",
    response_model=MessageResponse,
    dependencies=[
        Depends(enforce_rate_limit("accept_invitation", max_requests=10, window_seconds=60))
    ],
)
def post_accept_invitation(
    payload: AcceptInvitationRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Set initial Argon2 password and activate an invited user account."""
    accept_invitation(db, settings, payload.token, payload.new_password)
    return MessageResponse(
        message="Account activated successfully. You may now sign in."
    )


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    dependencies=[
        Depends(enforce_rate_limit("forgot_password", max_requests=5, window_seconds=60))
    ],
)
def post_forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Initiate a password reset without revealing whether an email exists."""
    request_password_reset(
        db,
        settings,
        email=payload.email,
        organization_id=payload.organization_id,
        organization_code=payload.organization_code,
    )
    return MessageResponse(
        message="If a matching active account exists, a password reset link has been sent."
    )


@router.get("/reset-password/verify", response_model=ResetPasswordVerifyResponse)
def verify_reset_token(
    token: str = Query(..., min_length=10, max_length=512),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ResetPasswordVerifyResponse:
    """Validate a password reset token before rendering the reset form."""
    _reset, user, org = verify_password_reset_token(db, settings, token)
    return ResetPasswordVerifyResponse(
        valid=True,
        email=user.email,
        organization_name=org.name,
    )


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    dependencies=[
        Depends(enforce_rate_limit("reset_password", max_requests=10, window_seconds=60))
    ],
)
def post_reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Reset user password with a valid token and invalidate existing sessions."""
    complete_password_reset(
        db,
        settings,
        raw_token=payload.token,
        new_password=payload.new_password,
    )
    return MessageResponse(
        message="Password reset successfully. You may now sign in with your new password."
    )


@router.post("/change-password", response_model=MessageResponse)
def post_change_password(
    payload: ChangePasswordRequest,
    session: UserSession = Depends(get_current_session),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> MessageResponse:
    """Change password for the currently authenticated user."""
    change_user_password(
        db,
        settings,
        current_user=current_user,
        current_session=session,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return MessageResponse(message="Password changed successfully.")
