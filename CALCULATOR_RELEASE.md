# Calculator release

## Verify a checkout

Use a local test database and the project requirements. Node 18 or newer is needed only for the JavaScript checks.

```sh
python manage.py migrate
python manage.py seed_units
python manage.py test
python manage.py check_browser_math
python manage.py runserver
```

On localhost or HTTPS, let the worker install, then reload the homepage offline.
Try 5 ft 11 in to cm, 32 F to C, and 100 C to F. Set decimal places to 2,
save a favourite, change category and reopen it. Check that 100 and 212.00
return. Compare results and reopen a shared URL online. Verify the amount and
format on the detail page. Check 360 px and desktop widths, both themes and keyboard focus.

## Hosting options

The Django deployment requires no database migration for this change. Existing
hosting can still show a cold start on the first visit. Returning visitors with
the worker installed have a cached homepage fallback. Currency rates, online
query fallback, editorial pages, and contact submissions still require Django.

To remove the cold start from the first homepage visit, serve an exported
bundle at the same public origin in front of Django. This is optional. Use the
intended public settings and current, reviewed database when building.

```sh
python manage.py export_calculator dist-calculator
```

* Serve / from index.html with the response header X-Converter-Shell set to 1.
* Serve /converter-worker.js as application/javascript with Cache-Control set to no-cache.
* Serve the three included /static/ files at their exact paths. Preserve query strings.
* Route every other path to Django, including all /api/, /admin/, category,
  detail and other static routes. Do not use an index.html catch-all.
* Preserve site security headers and HTTPS. Never cache admin, form or API responses.
* Rebuild after public settings, featured links or unit definitions change.
  Increment the worker cache name and asset query versions in the base template
  and worker together for future asset releases. Deploy the matching files together.
* Verify a private browser session with the origin asleep. The calculator should
  load directly, while currency may need to wait for Django.
* Roll back the static routes to the Django version first. To retire the worker,
  serve a replacement at the same URL that deletes only convertor4u-shell- caches
  and unregisters itself before removing that route.

No hosting, DNS, subscription or billing changes are made by these commands.
