from django.test import SimpleTestCase
from django.urls import resolve, reverse


class StudioTest(SimpleTestCase):
    def test_studio_precedes_category_route(self):
        self.assertEqual(reverse("studio"), "/studio/")
        self.assertEqual(resolve("/length/").url_name, "category")
        page = self.client.get("/studio/")
        self.assertContains(page, 'id="screen"')
        self.assertContains(page, '/static/js/studio.js')
        self.assertContains(page, '/static/css/studio.css')
        self.assertNotContains(page, "data:video/")

    def test_studio_gallery(self):
        response = self.client.get('/studio/')
        for control in ('library', 'filter', 'groups', 'cards', 'editor', 'blenderHelp'):
            self.assertContains(response, f'id="{control}"', count=1)
