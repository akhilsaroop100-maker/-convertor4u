"""Browser policy and production redirects for the public site."""
from django.conf import settings
from django.http import HttpResponsePermanentRedirect


class PublicPolicy:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        host = request.get_host().lower().split(":")[0]
        if (not settings.DEBUG and host in ("www.convertor4u.com", "convertor4u.onrender.com")
                and request.method in ("GET", "HEAD")
                and request.path != "/healthz/" and not request.path.startswith("/admin/")
                and request.path != settings.INDEXNOW_PATH):
            return HttpResponsePermanentRedirect("https://convertor4u.com" + request.get_full_path())
        response = self.get_response(request)
        response["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
        response.setdefault("Cross-Origin-Resource-Policy", "same-origin")
        if request.path.startswith("/admin/") or request.path in ("/healthz/", settings.INDEXNOW_PATH):
            response["X-Robots-Tag"] = "noindex, nofollow"
        if response.get("Content-Type", "").startswith("text/html") and not request.path.startswith("/admin/"):
            response.setdefault("Content-Security-Policy",
                "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; "
                "img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; "
                "form-action 'self'; object-src 'none'")
        if request.path == "/contact/" or request.path.startswith("/admin/"):
            response["Cache-Control"] = "private, no-store"
        return response
