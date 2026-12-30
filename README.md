# Connect Studio · Convertor4U

[Launch Connect Studio](https://convertor4u.com/connect/) · [Product overview](https://convertor4u.com/) · [Windows companion](StudioConnect/README.md)

Connect Studio turns a brief into a sequence of editable drafts. Plan a Short, approve the narration, add a recording, and render a captioned vertical video in the browser. Writing, research and software projects have their own timelines.

## Try the sample

1. Open **Production** and select **Prepare drafts** on the sample project.
2. Review the hook, script and storyboard. Edit the captions and save them as an SRT file.
3. Select **Render** and optionally attach narration. Keep the tab visible until recording finishes.
4. Download the 1080 × 1920 WebM. Export the editable project as JSON to move it between browsers.

The renderer pairs animated landscapes with captions timed from the script. Custom SRT edits are exported separately. The sample works without an AI account.

## How it works

| Component | Responsibility |
| --- | --- |
| [StudioConnect/web](StudioConnect/web) | Project timelines, draft review, model selection and browser rendering |
| [StudioConnect/connect.py](StudioConnect/connect.py) | Optional local companion for Ollama and OpenRouter |
| [config](config) | Django routes, site settings and public pages |
| [templates/studio.html](templates/studio.html) | Accessible landing page and support pages |
| [Public site tests](converters/test_connect_page.py) | Sitemap coverage, search metadata and retired routes |

Projects are saved in browser storage. The optional cloud workflow previews prompts for approval. ChatGPT and Claude handoffs use manual copy and paste. Keep API keys out of source files and exported project notes.

## Run locally

Open [StudioConnect/index.html](StudioConnect/index.html) in a desktop browser for the standalone editor. To run the full website with Python 3.11 or later, create and activate a virtual environment, then run these commands from the repository root.

~~~sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
~~~

Visit [localhost](http://127.0.0.1:8000/). The public site serves the editor at `/connect/`. The Windows companion runs separately on your computer.

## Checks and deployment

~~~sh
python manage.py check
python manage.py test converters
cd StudioConnect
python -m unittest discover -s tests
~~~

For browser tests, install Chrome, Node.js, Playwright and Lucide as described in the [development guide](StudioConnect/README.md). Run `node tests/browser.cjs` and `node tests/production.cjs`. After editing the web sources, run `node build.cjs` and commit the regenerated HTML.

Render deploys the main branch. Configure the production secret, database, allowed hosts and trusted origins in the hosting environment. Set `DEBUG=False` and check `/healthz/` after deployment.

Legacy conversion code is retained for data compatibility and regression tests. Public requests to retired tools return HTTP 410. Only current pages appear in the [sitemap](https://convertor4u.com/sitemap.xml).

