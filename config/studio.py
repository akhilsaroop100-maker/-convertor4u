"""Server-rendered public pages for Connect Studio."""
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.utils.html import format_html_join
from django.views.decorators.http import require_safe
from converters.forms import CorrectionReportForm
from converters.sitemaps import StudioSitemap
from converters.views import _rate_limited

ORIGIN = "https://convertor4u.com"
PAGES = {
    "home": ("Connect Studio", "Plan a YouTube Short, draft a script, add narration and export captioned vertical video in your browser. Use AI only when you choose."),
    "about": ("About Connect Studio", "Explore project planning, creative tools and optional AI support from Convertor4U."),
    "terms": ("Terms of use", "Read the usage terms for Connect Studio and optional external AI providers."),
    "privacy": ("Privacy", "Learn where your drafts, recordings and optional AI requests go."),
    "contact": ("Contact", "Report an issue or send feedback about Connect Studio."),
    "site_map": ("Site map", "Find Connect Studio, help and site information."),
}


def page(request):
    name = request.resolver_match.url_name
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
    urls = format_html_join("", "<url><loc>{}</loc></url>",
                            ((ORIGIN + pages.location(item),) for item in pages.items()))
    return HttpResponse('<?xml version="1.0" encoding="UTF-8"?>'
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                        + str(urls) + '</urlset>', content_type="application/xml")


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
