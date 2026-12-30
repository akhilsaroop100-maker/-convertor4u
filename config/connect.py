"""Serve the standalone app without exposing the local companion routes."""
from django.conf import settings
from django.http import FileResponse
from django.views.decorators.http import require_safe


@require_safe
def workspace(request):
    page = settings.BASE_DIR / "StudioConnect" / "index.html"
    response = FileResponse(page.open("rb"), content_type="text/html; charset=utf-8")
    response["Referrer-Policy"] = "no-referrer"
    response["Content-Security-Policy"] = (
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
        "base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src https://openrouter.ai; media-src blob:; img-src data: blob:"
    )
    return response
