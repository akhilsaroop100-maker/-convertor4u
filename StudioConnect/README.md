# Connect Studio

Open index.html in Chrome or Edge for Production. No server is needed. Extract the package first. Start.cmd opens the Windows companion for local Ollama models and cloud chat. OpenRouter.cmd opens the companion's sign-in screen.

## First production

Choose Prepare drafts on the example. With no models connected, the sample uses a built-in script and templates. Approve each step to advance. On Render, add an optional voice recording and keep the tab visible. Save the WebM before changing projects or closing the tab. The landscape animation uses the script with estimated caption timing. It does not interpret storyboard text or edited SRT files. Download edited subtitles from Captions. Save timed SRT on Render uses the current recording length. Video encoding runs in real time and frame rate depends on the device.

New project creates a timeline from your brief. Pick a workflow or allow keyword detection. The four routing modes choose suggestions based on available tools. Maximum quality is a preference for manual specialist review, not a model evaluation. For browser-only production, Connect AI verifies a free-tier OpenRouter API key, kept in tab memory. Reload to clear it. Browser/network restrictions may prevent verification. Use the Windows companion if necessary. No key is needed for manual work. Private mode prevents model requests to cloud providers. Automatic individual retries use local alternatives first and request review before any cloud retry. Batch generation groups tasks on a single route and requires review before sending. Missing or unstructured results require manual review.

Claude and ChatGPT links are manual. Copy the prompt, use your own account, then paste the answer back. Connect cannot see your subscription balance. No automatic paid requests, publishing, source verification or software execution are included.

Production saves separately from chat folders in this browser. Project exports contain plain text, including drafts and notes. Export the editable JSON and downloaded video separately. Use Projects to switch or delete a production. Opening the HTML at a different path or using a different port may create a different browser storage area.

## Windows companion

1. Extract the entire folder. On Windows open OpenRouter.cmd in StudioConnect to go straight to sign-in. Start.cmd opens the regular workspace. Both look for Python 3.11+ including the local Codex runtime.
2. Choose Add AI → OpenRouter → Continue with OpenRouter. Complete sign-in in the same browser. A five-minute sign-in attempt can be used once. Allow the provider tab to open. Alternatively expand Use an existing API key and verify a free-tier key.
3. Return to the app and select Models. Search for an available free model or choose Auto. The app filters the provider catalog for zero-price text entries ending in the free suffix. Availability can change. OpenRouter routes share a single allowance. Each cloud prompt requires review, and Council may use several requests.
4. To disconnect, open Add AI → OpenRouter → Disconnect from app. This clears the companion key from memory. Manage or revoke keys on OpenRouter separately. If an environment key is set it will reload at startup.

For offline inference use Add AI → Ollama. Website shortcuts are separate sessions and do not grant the app access to those accounts. The standalone preview and public site do not process sign-in credentials.
# Convertor4U Connect

## Start here

Open index.html in the extracted folder. Start.cmd is the recommended entry point for local models. The companion checks port 49361 on 127.0.0.1, then tries 49362 or a temporary port if necessary. Chats are saved separately for each browser profile and port. Use the URL printed by the launcher. Close any existing companion before starting a new instance. The standalone file, companion, and Django site each have separate storage. Use Settings → Export workspace and Import to move between them. Import replaces the current workspace and enables Device only.

## New in Connect Live

Start.cmd opens the local app directly. Select Add AI or press Ctrl+K and choose Connect a provider. With Ollama running you can confirm the optional Qwen 2.5 0.5B starter download, about 398 MB. You can also select an existing model. Browser AI depends on the browser and hardware. Neither the standalone HTML nor the public Django page can use private companion APIs directly.

Drop up to four UTF-8 files totalling at most 22,500 characters onto the input. Text, Markdown, CSV, JSON and source files are supported. Search files finds keyword excerpts with line numbers offline. Summary extracts sentences. When sending to a model all attached text is included, with a 24,000 character overall cap. Attachments clear after a request. Reattach to send them again. Saved answers may contain text from files. Use trusted files and inspect the cloud preview before approving.

Auto uses prompt terms, file extensions and model names to choose likely local coding and maths specialists. Other local tasks prefer running models. There is no quality guarantee. OpenRouter Free chooses its own upstream model. Disabling Local first prioritises approved free cloud access. Responses stream through the local companion. Stop interrupts the browser stream. A provider may still count a request that has started.

## Chats, projects and privacy

Use the left sidebar to start chats, search titles and messages, or group chats in a project. Open the three-dot menu on an existing chat to rename, pin, archive, export, delete or move it. The repeat icon copies a previous prompt back into the editor. Temporary chats stay in memory. Saved chats and preferences are plain text in browser local storage. Clearing site data removes them. Avoid shared devices and back up important work. Use a single tab for edits.

By default each request includes only the current input and your personal AI preferences. Turn on Include previous messages to include up to four prior turns and 10,000 characters. Cloud requests show the full text for approval. Selecting a model resets the context switch. An AI Council branch includes the chosen answer as context. AI Council runs two or three selected engines in parallel and uses one request per selected service. Select Settings → Try demo for fictional models and activity. The demo does not send prompts.

## Models

Auto prioritises models on this device unless you change Routing. The model picker prioritises running Ollama models and available browser AI. Installed Ollama models can load on first use. With no eligible model, Quick summary extracts up to three sentences offline. Click Try example and press Enter. Shift+Enter inserts a new line. Use Models → Refresh to check again.

Limits shows verified OpenRouter balances and optional manual Groq or Gemini snapshots. Settings → Try demo uses sample models and allowances. Reloading clears the session. Activity exports omit prompts.

## Local AI on Windows

Extract the entire folder. Install Python 3.11+ with its Windows launcher. Start.cmd launches a private local server and opens your browser. Choose Add AI to set up a provider. Close the terminal to shut it down. On other systems use python3 connect.py serve.

For local inference, install Ollama separately and run a compatible downloaded model on the same PC. Use a trusted local server at 127.0.0.1 port 11434. Set OLLAMA_NO_CLOUD=1 in the Ollama server environment and restart Ollama before working with sensitive text. Refresh Connect, choose Models and pick an installed model. Local inference consumes your hardware and electricity. The app skips cloud model names and checks model metadata again before sending. It cannot control other software on the computer.

For optional cloud inference, use Add AI to verify your own OpenRouter free-tier API key or set OPENROUTER_API_KEY in the companion process. The companion keeps the key in memory. The key field is cleared on submission. Keys are excluded from history and workspace exports. The companion contacts the key endpoint for status when a key is configured, even in private mode. Only explicitly approved prompts can go to openrouter/free or verified free models. Unknown quota, paid tier, missing approval or a failed request stops cloud inference. Other services can apply their own limits and privacy terms. Plus, Claude and Grok accounts are never used. Hermes support is through locally installed compatible Ollama models.

## Developer checks

Run from this directory. Runtime needs only Python's standard library. For optional frontend development install lucide 1.8.0 and Playwright with npm, and use Chrome.

    python connect.py status
    python connect.py summary < notes.txt
    python connect.py ask "Write a greeting"
    python connect.py mcp
    python -m unittest discover -s tests -v
    node build.cjs
    node tests/browser.cjs

Settings → Advanced tools → CLI & MCP includes a stdio MCP configuration for connect_status and summarize. Provider unit tests use fixtures. The browser test starts the local server with the OpenRouter key disabled. Test real providers on your own device before public release.

## Deployment

The /connect/ route serves index.html directly. After editing web sources run node build.cjs with lucide installed. Commit the regenerated index.html. The Windows companion stays on the user’s computer. Run the production tests from this directory with node tests/production.cjs and Playwright plus Chrome installed.
