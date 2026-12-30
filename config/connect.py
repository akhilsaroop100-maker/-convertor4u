"""Serve the self-contained workspace with only its bundled scripts enabled."""
import base64
import hashlib
import re
from functools import lru_cache
from io import BytesIO

from django.conf import settings
from django.http import FileResponse
from django.views.decorators.http import require_safe


@lru_cache(maxsize=1)
def bundle(path, modified):
    data = path.read_bytes().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
    scripts = re.findall(rb"<script>(.*?)</script>", data, re.DOTALL)
    hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(script).digest()).decode("ascii")
                      + "'" for script in scripts)
    return data, hashes


@require_safe
def workspace(request):
    page = settings.BASE_DIR / "StudioConnect" / "index.html"
    data, hashes = bundle(page, page.stat().st_mtime_ns)
    response = FileResponse(BytesIO(data), content_type="text/html; charset=utf-8")
    response["Cache-Control"] = "no-cache"
    response["Referrer-Policy"] = "no-referrer"
    response["Content-Security-Policy"] = (
        f"default-src 'none'; script-src {hashes}; style-src 'unsafe-inline'; "
        "base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'; "
        "connect-src https://openrouter.ai; media-src 'none'; img-src 'self' data: blob:"
    )
    return response
