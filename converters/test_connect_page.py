from django.test import TestCase
from django.urls import reverse


class WorkspaceTests(TestCase):
    def test_workspace(self):
        self.assertEqual(reverse("ai_connect"), "/connect/")
        response = self.client.get("/connect/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("connect-src https://openrouter.ai", response["Content-Security-Policy"])
        page = b"".join(response.streaming_content)
        self.assertIn(b"Prepare production drafts", page)
        self.assertIn("media-src blob:", response["Content-Security-Policy"])
        self.assertNotIn(b"window.C4U_TOKEN=", page)
        self.assertEqual(self.client.post("/connect/").status_code, 405)

    def test_navigation(self):
        page = self.client.get("/")
        self.assertContains(page, 'href="/connect/"')
        self.assertContains(page, "Launch Connect Studio")
        self.assertNotContains(page, "command-form")
        self.assertNotContains(page, "converter.js")

    def test_retired_tools(self):
        for path in ["/length/", "/currency/", "/temperature/celsius-to-fahrenheit/",
                     "/api/convert/", "/api/query/", "/api/currency/history/",
                     "/unit-systems/", "/calculator/", "/static/js/converter.js"]:
            response = self.client.get(path)
            self.assertEqual(response.status_code, 410, path)
            self.assertEqual(response["X-Robots-Tag"], "noindex")
        self.assertEqual(self.client.post("/api/convert/").status_code, 410)

    def test_public_pages(self):
        import json
        import re
        from xml.etree.ElementTree import fromstring
        xml = fromstring(self.client.get("/sitemap.xml").content)
        urls = [item[0].text for item in xml]
        root = "https://convertor4u.com"
        self.assertEqual(set(urls), {root + path for path in
            ("/", "/guide/", "/connect/", "/about/", "/terms/", "/privacy/", "/contact/", "/site-map/")})
        for url in urls:
            response = self.client.get(url[len(root):])
            self.assertEqual(response.status_code, 200)
            html = (b"".join(response.streaming_content) if response.streaming else response.content).decode()
            self.assertIn(f'<link rel="canonical" href="{url}">', html)
            self.assertIn('name="description"', html)
            if url in (root + "/", root + "/connect/"):
                schema = re.search(r'<script type="application/ld\+json">(.*?)</script>', html)
                self.assertIn("Connect Studio", json.dumps(json.loads(schema.group(1))))
        self.assertContains(self.client.get("/robots.txt"), root + "/sitemap.xml")
        self.assertEqual(self.client.get("/healthz/").status_code, 200)
