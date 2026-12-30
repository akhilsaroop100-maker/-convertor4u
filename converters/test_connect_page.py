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
        self.assertContains(page, 'href="/#converter"')
        self.assertContains(page, 'href="/#categories"')
