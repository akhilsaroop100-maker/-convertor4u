import json
import subprocess
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from converters.engine import convert, format_decimal
from converters.models import Category
from converters.views import _unit_data


class Command(BaseCommand):
    help = "Compare browser math with the seeded Django engine using Node.js."

    def handle(self, **options):
        catalog, fixtures = {}, []
        for category in Category.objects.filter(is_active=True).prefetch_related("units"):
            units = [u for u in category.units.all() if u.is_active]
            catalog[category.slug] = _unit_data(units)
            if category.slug == "currency":
                continue
            for i, source in enumerate(units):
                for j, target in enumerate(units):
                    for amount in ("1", "13.5", "0.007", "10000"):
                        result = format_decimal(convert(amount, source, target))
                        fixtures.append((category.slug, i, j, amount, result))
        subprocess.run(
            ["node", str(Path(settings.BASE_DIR) / "tests" / "unit-math.cjs")],
            input=json.dumps({"catalog": catalog, "fixtures": fixtures}),
            text=True, check=True,
        )
