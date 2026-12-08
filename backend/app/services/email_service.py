"""SMTP email delivery and templates for Velmiq invitations and password flows."""

from email.message import EmailMessage
import html
import json
import smtplib
import urllib.error
import urllib.request

from app.core.config import Settings
from app.models import UserRole


def _post_json_https(
    url: str, headers: dict[str, str], body: dict[str, object], provider: str
) -> None:
    """POST JSON payload to an HTTPS transactional email API (port 443)."""
    req = urllib.request.Request(
        url,
        data=json.dumps(body).encode("utf-8"),
        headers={
            **headers,
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status >= 400:
                raise RuntimeError(f"{provider} API returned HTTP {resp.status}")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", "ignore")
        raise RuntimeError(
            f"{provider} API error HTTP {exc.code}: {err_body[:200]}"
        ) from exc


def send_smtp_email(
    settings: Settings,
    *,
    to_email: str,
    subject: str,
    text_body: str,
    html_body: str,
) -> None:
    """Send email via HTTPS provider (Brevo/Resend) when configured, or SMTP fallback."""
    if not settings.SMTP_FROM_EMAIL:
        raise RuntimeError("SMTP_FROM_EMAIL must be configured.")

    if settings.BREVO_API_KEY and settings.BREVO_API_KEY.strip():
        _post_json_https(
            "https://api.brevo.com/v3/smtp/email",
            {"api-key": settings.BREVO_API_KEY.strip()},
            {
                "sender": {
                    "name": settings.APP_NAME or "Velmiq",
                    "email": settings.SMTP_FROM_EMAIL,
                },
                "to": [{"email": to_email}],
                "subject": subject,
                "htmlContent": html_body,
                "textContent": text_body,
            },
            "Brevo",
        )
        return

    if settings.RESEND_API_KEY and settings.RESEND_API_KEY.strip():
        _post_json_https(
            "https://api.resend.com/emails",
            {"Authorization": f"Bearer {settings.RESEND_API_KEY.strip()}"},
            {
                "from": settings.SMTP_FROM_EMAIL,
                "to": [to_email],
                "subject": subject,
                "html": html_body,
                "text": text_body,
            },
            "Resend",
        )
        return

    if not settings.SMTP_HOST:
        raise RuntimeError("SMTP_HOST and SMTP_FROM_EMAIL must be configured.")

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = settings.SMTP_FROM_EMAIL
    message["To"] = to_email
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
        if settings.SMTP_USE_TLS:
            server.starttls()
        if settings.SMTP_USERNAME and settings.SMTP_PASSWORD:
            server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        server.send_message(message)


def _render_email_html(
    *,
    title: str,
    recipient_name: str,
    organization_name: str,
    intro_paragraph: str,
    action_label: str | None = None,
    action_url: str | None = None,
    expiry_note: str | None = None,
    footer_note: str,
) -> str:
    safe_title = html.escape(title)
    safe_name = html.escape(recipient_name)
    safe_org = html.escape(organization_name)
    safe_intro = html.escape(intro_paragraph)
    safe_footer = html.escape(footer_note)

    action_block = ""
    if action_label and action_url:
        safe_label = html.escape(action_label)
        safe_url = html.escape(action_url, quote=True)
        action_block = f"""
        <p style="margin: 24px 0;">
          <a href="{safe_url}" style="display:inline-block;background-color:#2563EB;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:6px;">
            {safe_label}
          </a>
        </p>
        <p style="font-size:13px;color:#64748B;word-break:break-all;">
          If the button does not work, copy and paste this link into your browser:<br />
          <span>{safe_url}</span>
        </p>
        """

    expiry_block = (
        f'<p style="font-size:13px;color:#475569;margin-top:16px;">{html.escape(expiry_note)}</p>'
        if expiry_note
        else ""
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;background-color:#F8FAFC;font-family:Inter,Arial,sans-serif;color:#1E293B;">
  <div style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;padding:32px;">
    <div style="font-size:18px;font-weight:700;color:#2563EB;margin-bottom:20px;">Velmiq</div>
    <h1 style="font-size:20px;font-weight:600;margin:0 0 16px 0;color:#1E293B;">{safe_title}</h1>
    <p style="font-size:15px;line-height:1.6;margin:0 0 12px 0;">Hello {safe_name},</p>
    <p style="font-size:15px;line-height:1.6;margin:0 0 12px 0;">Organization: <strong>{safe_org}</strong></p>
    <p style="font-size:15px;line-height:1.6;margin:0;">{safe_intro}</p>
    {action_block}
    {expiry_block}
    <hr style="border:none;border-top:1px solid #E2E8F0;margin:24px 0;" />
    <p style="font-size:12px;color:#64748B;margin:0;">{safe_footer}</p>
  </div>
</body>
</html>"""


def _invitation_copy(role: str, is_reminder: bool) -> tuple[str, str, str]:
    role_labels = {
        UserRole.ORGANIZATION_ADMIN.value: "Organization Administrator",
        UserRole.SUB_ADMIN.value: "Sub Administrator",
        UserRole.EMPLOYEE.value: "Employee",
    }
    label = role_labels.get(role, "Team Member")
    if is_reminder:
        subject_prefix = "Reminder: Activate your Velmiq account"
        title = "Account Activation Reminder"
        intro = (
            f"This is a reminder to activate your {label} account on Velmiq "
            "and set your password to access your workspace."
        )
    else:
        if role == UserRole.ORGANIZATION_ADMIN.value:
            subject_prefix = "You are invited as Organization Administrator on Velmiq"
            title = "Organization Administrator Invitation"
        elif role == UserRole.SUB_ADMIN.value:
            subject_prefix = "You are invited as Sub Administrator on Velmiq"
            title = "Sub Administrator Invitation"
        else:
            subject_prefix = "Welcome to Velmiq — Activate your account"
            title = "Activate Your Velmiq Account"
        intro = (
            f"An account has been created for you as {label}. "
            "Use the secure link below to verify your account and choose your password."
        )
    return subject_prefix, title, intro


def send_invitation_email(
    settings: Settings,
    *,
    to_email: str,
    recipient_name: str,
    organization_name: str,
    role: str,
    raw_token: str,
    is_reminder: bool = False,
) -> None:
    """Send an Organization Admin, Sub Admin, Employee, or reminder invitation email."""
    frontend_base = settings.FRONTEND_URL.rstrip("/")
    activation_url = f"{frontend_base}/accept-invitation?token={raw_token}"
    expiry_hours = settings.INVITATION_EXPIRE_HOURS
    subject_prefix, title, intro = _invitation_copy(role, is_reminder)
    subject = f"{subject_prefix} ({organization_name})"
    expiry_note = f"This activation link expires in {expiry_hours} hours and can only be used once."

    text_body = (
        f"Hello {recipient_name},\n\n"
        f"Organization: {organization_name}\n\n"
        f"{intro}\n\n"
        f"Activate your account: {activation_url}\n\n"
        f"{expiry_note}\n"
        "If you did not expect this invitation, please ignore this email.\n"
    )
    html_body = _render_email_html(
        title=title,
        recipient_name=recipient_name,
        organization_name=organization_name,
        intro_paragraph=intro,
        action_label="Activate Account & Set Password",
        action_url=activation_url,
        expiry_note=expiry_note,
        footer_note="If you did not expect this invitation, you can safely ignore this message.",
    )
    send_smtp_email(
        settings,
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )


def send_password_reset_email(
    settings: Settings,
    *,
    to_email: str,
    recipient_name: str,
    organization_name: str,
    raw_token: str,
) -> None:
    """Send a time-limited password reset link."""
    frontend_base = settings.FRONTEND_URL.rstrip("/")
    reset_url = f"{frontend_base}/reset-password?token={raw_token}"
    expiry_minutes = settings.PASSWORD_RESET_EXPIRE_MINUTES
    subject = f"Reset your Velmiq password ({organization_name})"
    intro = (
        "We received a request to reset the password for your Velmiq account. "
        "Use the secure link below to set a new password."
    )
    expiry_note = f"This password reset link expires in {expiry_minutes} minutes and can only be used once."

    text_body = (
        f"Hello {recipient_name},\n\n"
        f"Organization: {organization_name}\n\n"
        f"{intro}\n\n"
        f"Reset password: {reset_url}\n\n"
        f"{expiry_note}\n"
        "If you did not request a password reset, no changes have been made to your account.\n"
    )
    html_body = _render_email_html(
        title="Password Reset Request",
        recipient_name=recipient_name,
        organization_name=organization_name,
        intro_paragraph=intro,
        action_label="Reset Password",
        action_url=reset_url,
        expiry_note=expiry_note,
        footer_note="If you did not request a password reset, you can safely ignore this email.",
    )
    send_smtp_email(
        settings,
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )


def send_password_changed_email(
    settings: Settings,
    *,
    to_email: str,
    recipient_name: str,
    organization_name: str,
) -> None:
    """Send a security confirmation email after a password change or reset."""
    subject = f"Your Velmiq password was changed ({organization_name})"
    intro = (
        "This is a confirmation that the password for your Velmiq account was recently changed. "
        "Existing sessions were invalidated for your security."
    )
    text_body = (
        f"Hello {recipient_name},\n\n"
        f"Organization: {organization_name}\n\n"
        f"{intro}\n\n"
        "If you did not make this change, contact your organization administrator immediately.\n"
    )
    html_body = _render_email_html(
        title="Password Changed Confirmation",
        recipient_name=recipient_name,
        organization_name=organization_name,
        intro_paragraph=intro,
        footer_note="If you did not authorize this change, please contact your administrator immediately.",
    )
    send_smtp_email(
        settings,
        to_email=to_email,
        subject=subject,
        text_body=text_body,
        html_body=html_body,
    )
