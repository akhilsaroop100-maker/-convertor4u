"""Server-rendered public pages for Connect Studio."""
from django.conf import settings
from django.http import FileResponse, HttpResponse
from django.shortcuts import redirect, render
from django.views.decorators.http import require_safe, require_http_methods
from converters.forms import CorrectionReportForm
from converters.sitemaps import StudioSitemap
from converters.views import _rate_limited

ORIGIN = "https://convertor4u.com"
PAGES = {
    "home": ("Connect Studio", "Create captioned videos with Connect Studio by Convertor4U. Write a script, add your own voiceover and export a vertical video right in your browser."),
    "guide": ("How to Make a Captioned Short", "Turn a short script into a vertical WebM with narration and SRT subtitles. Follow the Connect Studio workflow from brief to export."),
    "about": ("About Connect Studio", "Learn how Connect Studio by Convertor4U helps creators plan projects, draft scripts, add subtitles and export videos with optional AI assistance."),
    "terms": ("Connect Studio Terms of Use", "Review your responsibilities when using Connect Studio, publishing video projects, sharing content and connecting third-party AI providers."),
    "privacy": ("Connect Studio Privacy", "See how Connect Studio stores local drafts, handles narration and video files, and shares approved prompts with optional AI providers."),
    "contact": ("Contact Connect Studio", "Get help with a project, report a playback or export issue, or send feedback to the Convertor4U team about Connect Studio."),
    "site_map": ("Connect Studio Site Map", "Find the project workspace, creator guides, support and privacy information for Connect Studio by Convertor4U."),
}


@require_safe
def indexnow(request):
    return HttpResponse(settings.INDEXNOW_PATH[1:-4], content_type="text/plain; charset=utf-8")


@require_safe
def brand_asset(request, filename):
    # Only the fixed paths in config.urls can select a file.
    path = settings.BASE_DIR / "public_media" / filename
    response = FileResponse(path.open("rb"), content_type="image/png" if filename.endswith(".png") else "image/jpeg")
    response["Cache-Control"] = "public, max-age=86400"
    response["Cross-Origin-Resource-Policy"] = "cross-origin"
    return response


@require_safe
def icon(request):
    response = HttpResponse('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">'
        '<rect width="48" height="48" rx="13" fill="#8057ed"/>'
        '<path d="M14 13v6q0 5 10 5t10-5v-6M24 24v12" stroke="white" stroke-width="3" fill="none"/>'
        '<g fill="white"><circle cx="14" cy="13" r="4"/><circle cx="34" cy="13" r="4"/>'
        '<circle cx="24" cy="36" r="4"/></g></svg>', content_type="image/svg+xml")
    response["Cache-Control"] = "public, max-age=86400"
    return response


@require_http_methods(["GET", "HEAD", "POST"])
def page(request):
    name = request.resolver_match.url_name
    if request.method == "POST" and name != "contact":
        return HttpResponse(status=405, headers={"Allow": "GET, HEAD"})
    title, description = PAGES[name]
    context = dict(section=name, title=title, description=description, canonical=ORIGIN + request.path)
    if name == "contact":
        form = CorrectionReportForm(request.POST if request.method == "POST" else None)
        if request.method == "POST" and form.is_valid():
            if _rate_limited(request, "correction", 5):
                form.add_error(None, "Please wait a minute before sending another message.")
            else:
                form.save()
                return redirect("/contact/?submitted=1")
        context.update(form=form, submitted=request.GET.get("submitted") == "1")
    return render(request, "studio.html", context)


@require_safe
def robots(request):
    return render(request, "robots.txt", {"site_url": ORIGIN}, content_type="text/plain")


@require_safe
def sitemap_xml(request):
    pages = StudioSitemap()
    entries = []
    for name in pages.items():
        url = ORIGIN + pages.location(name)
        image = ""
        if name in {"home", "ai_connect", "guide", "about"}:
            image = f"<image:image><image:loc>{ORIGIN}/images/connect-studio.jpg</image:loc></image:image>"
        entries.append(f"<url><loc>{url}</loc>{image}</url>")
    return HttpResponse('<?xml version="1.0" encoding="UTF-8"?>'
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
                        'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">'
                        + "".join(entries) + '</urlset>', content_type="application/xml")


def notice(request, status, title, description):
    response = render(request, "studio.html", dict(section="notice", title=title, description=description), status=status)
    response["X-Robots-Tag"] = "noindex"
    return response


def gone(request):
    return notice(request, 410, "This tool has retired", "The conversion tools are no longer available.")


def missing(request, exception):
    return notice(request, 404, "Page not found", "Check the address or open the studio.")


def error(request):
    return notice(request, 500, "Something went wrong", "Please try again in a moment.")


def maintenance(request):
    response = notice(request, 503, "Brief calibration in progress.", "Please check back shortly.")
    response["Retry-After"] = "900"
    return response
