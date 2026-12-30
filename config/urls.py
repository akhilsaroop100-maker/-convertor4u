"""Public routes. Legacy conversion data remains available only to administrators."""
from django.conf import settings
from django.contrib import admin
from django.urls import path, re_path
from converters.views import ads_txt, health
from . import studio
from .connect import workspace

urlpatterns = [
    path(settings.INDEXNOW_PATH[1:], studio.indexnow),
    path("favicon.png", studio.brand_asset, {"filename": "favicon.png"}),
    path("images/convertor4u-logo.png", studio.brand_asset, {"filename": "convertor4u-logo.png"}),
    path("images/connect-studio.jpg", studio.brand_asset, {"filename": "connect-studio.jpg"}),
    path("favicon.svg", studio.icon, name="icon"),
    path("", studio.page, name="home"),
    path("connect/", workspace, name="ai_connect"),
    path("guide/", studio.page, name="guide"),
    path("about/", studio.page, name="about"),
    path("contact/", studio.page, name="contact"),
    path("privacy/", studio.page, name="privacy"),
    path("terms/", studio.page, name="terms"),
    path("site-map/", studio.page, name="site_map"),
    path("sitemap.xml", studio.sitemap_xml, name="sitemap"),
    path("robots.txt", studio.robots, name="robots"),
    path("ads.txt", ads_txt, name="ads_txt"),
    path("admin/", admin.site.urls),
    path("healthz/", health, name="health"),
    path("maintenance/", studio.maintenance, name="maintenance"),
    re_path(r"^(?:length|mass|temperature|area|volume|time|speed|pressure|currency|energy|power|force|angle|fuel-economy|data-storage|cooking|frequency|unit-systems|accuracy|converters?|calculators?|api)(?:/.*)?$", studio.gone),
    path("static/js/converter.js", studio.gone),
]

handler404 = "config.studio.missing"
handler500 = "config.studio.error"
