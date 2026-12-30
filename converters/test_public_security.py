import base64
import hashlib
import re

from django.conf import settings
from django.test import Client, SimpleTestCase, override_settings


@override_settings(DEBUG=False, SECURE_SSL_REDIRECT=True,
    ALLOWED_HOSTS=["convertor4u.com", "www.convertor4u.com", "convertor4u.onrender.com"])
class ProductionChecks(SimpleTestCase):
    def setUp(self):
        self.client = Client(enforce_csrf_checks=True, HTTP_HOST="convertor4u.com")

    def test_https_and_host(self):
        self.assertEqual(self.client.get("/guide/").url, "https://convertor4u.com/guide/")
        response = self.client.get("/connect/?source=test", secure=True, HTTP_HOST="www.convertor4u.com")
        self.assertEqual(response.url, "https://convertor4u.com/connect/?source=test")
        self.assertEqual(self.client.get("/", secure=True, HTTP_HOST="invalid.example").status_code, 400)

    def test_editor_policy(self):
        response = self.client.get("/connect/", secure=True)
        policy = response["Content-Security-Policy"]
        body = b"".join(response.streaming_content)
        scripts = re.findall(rb"<script>(.*?)</script>", body, re.DOTALL)
        self.assertEqual(len(scripts), 2)
        self.assertNotIn("script-src 'unsafe-inline'", policy)
        for script in scripts:
            digest = base64.b64encode(hashlib.sha256(script).digest()).decode()
            self.assertIn("'sha256-" + digest + "'", policy)
        self.assertIn("frame-ancestors 'none'", policy)
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")

    def test_contact_form(self):
        response = self.client.get("/contact/", secure=True)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("form-action 'self'", response["Content-Security-Policy"])
        self.assertEqual(self.client.post("/contact/", {}, secure=True).status_code, 403)

    def test_public_files(self):
        response = self.client.get(settings.INDEXNOW_PATH, secure=True)
        self.assertEqual(response.content.decode(), settings.INDEXNOW_PATH[1:-4])
        self.assertEqual(response["X-Robots-Tag"], "noindex, nofollow")
        self.assertContains(self.client.get("/", secure=True), 'href="/guide/"')
        self.assertNotContains(self.client.get("/sitemap.xml", secure=True), settings.INDEXNOW_PATH)
        self.assertEqual(self.client.get("/favicon.svg", secure=True).status_code, 200)

    def test_search_images(self):
        self.assertEqual(self.client.get("/images/connect-studio.jpg", secure=True).status_code, 410)
        for path, mime in [("/favicon.png", "image/png"), ("/images/convertor4u-logo.png", "image/png")]:
            response = self.client.get(path, secure=True)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response["Content-Type"], mime)
            self.assertGreater(len(b"".join(response.streaming_content)), 1000)
        for path in ["/", "/connect/", "/guide/", "/about/"]:
            response = self.client.get(path, secure=True)
            html = (b"".join(response.streaming_content) if response.streaming else response.content).decode()
            self.assertNotRegex(html.lower(), r"youtube short|video editor|webm|moonlit|voiceover")
            self.assertIn('property="og:image" content="https://convertor4u.com/images/convertor4u-logo.png"', html)
            self.assertIn('name="twitter:card" content="summary"', html)
        self.assertContains(self.client.get("/sitemap.xml", secure=True), "<image:loc>https://convertor4u.com/images/convertor4u-logo.png</image:loc>")
