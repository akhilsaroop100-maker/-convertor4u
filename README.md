# Convertor4U · Connect Studio

[Open workspace](https://convertor4u.com/connect/) · [Project guide](https://convertor4u.com/guide/) · [Local companion](StudioConnect/README.md)

Connect Studio helps you work across AI assistants without rewriting the same brief. Start a writing, research or software project, choose a tool for each task and carry approved answers into the next prompt.

## Example workflow

Suppose you’re comparing two database options for a web application.

1. Choose **Research** and enter the requirements, constraints and sources you want to check.
2. Review the questions in the first step. Write your own response or use an available model.
3. Approve the result. Open **View prompt** on the next step to see how the approved material fits into the new task.
4. Export the project as JSON to continue in another browser.

## Model selection and privacy

**Economy** prioritises available local and free models. **Strictly free** also removes manual assistant suggestions. You can edit every step yourself.

- The optional Windows companion supports local inference through Ollama.
- OpenRouter checks account eligibility and remaining free requests. Review the prompt before sending it.
- ChatGPT and Claude work through manual copy and paste. Connect Studio cannot access subscriptions or read conversations on those sites.

Drafts and approvals stay in browser storage. Export a backup before clearing site data. Keep credentials out of project notes and source files.

## Architecture

| Component | Responsibility |
| --- | --- |
| [JavaScript workspace](StudioConnect/web) | Task planning, routing, draft review and project backups |
| [Python companion](StudioConnect/connect.py) | Local model access and optional cloud connections |
| [Django configuration](config) | Routing, security policies and deployment settings |
| [Public pages](templates/studio.html) | Product information, support and search metadata |
| [Regression tests](converters/test_connect_page.py) | Navigation, sitemap coverage and retired routes |

## Run locally

Open [StudioConnect/index.html](StudioConnect/index.html) in a desktop browser for the standalone workspace. To run the full website with Python 3.11 or later, create and activate a virtual environment, then run these commands from the repository root.

~~~sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
~~~

Visit [localhost](http://127.0.0.1:8000/). The public site serves the workspace at `/connect/`. The Windows companion runs separately on your computer.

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

