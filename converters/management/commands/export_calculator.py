"""Create a public homepage bundle for same-origin static hosting."""
import shutil
from pathlib import Path

from django.conf import settings
from django.contrib.staticfiles import finders
from django.core.management.base import BaseCommand, CommandError
from django.test import RequestFactory, override_settings

from converters.views import converter_worker, home


class Command(BaseCommand):
    help = "Export a public calculator homepage into a new directory."

    def add_arguments(self, parser):
        parser.add_argument("destination")

    def handle(self, destination, **options):
        root = Path(destination)
        if root.exists():
            raise CommandError("Choose a new directory to avoid overwriting existing files.")
        if settings.STATIC_URL != "/static/":
            raise CommandError("This export requires same-origin /static/ assets.")
        request = RequestFactory().get("/", secure=True, HTTP_HOST="convertor4u.com")
        with override_settings(SITE_URL=settings.SITE_URL or "https://convertor4u.com"):
            page = home(request)
        if b'id="catalog"' not in page.content:
            raise CommandError("Seed the unit catalog before exporting.")
        worker = converter_worker(request)
        root.mkdir(parents=True)
        (root / "index.html").write_bytes(page.content)
        (root / "converter-worker.js").write_bytes(worker.content)
        for name in ("css/site.css", "js/unit-math.js", "js/converter.js"):
            target = root / "static" / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(finders.find(name), target)
        self.stdout.write(self.style.SUCCESS(f"Exported calculator to {root}"))
