"""Convertor4U Connect. Run from an extracted copy of the package."""
import base64, hashlib, time
from urllib.parse import urlencode, urlsplit, parse_qs
from http.cookies import SimpleCookie
import collections, getpass, json, os, re, secrets, sys, threading, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, ProxyHandler, HTTPRedirectHandler, build_opener

LOCAL = "http://127.0.0.1:11434/api/"
REMOTE = "https://openrouter.ai/api/v1/"
KEY = os.getenv("OPENROUTER_API_KEY", "")
TOKEN = secrets.token_urlsafe(32)
gate = threading.RLock()
login = {}
inflight = 0
catalog_cache = (0, [])


def catalog():
    global catalog_cache
    if time.monotonic() < catalog_cache[0]:
        return catalog_cache[1]
    try:
        data = request_json(REMOTE+"models",secret="",timeout=6)["data"]
        ids = set()
        for m in data:
            name = m.get("id","")
            price = m.get("pricing") or {}
            arch = m.get("architecture") or {}
            if not re.fullmatch(r"[A-Za-z0-9._-]+/[A-Za-z0-9._-]+:free",name):
                continue
            if "text" not in arch.get("output_modalities",["text"]):
                continue
            if all(str(price.get(k)) in ("0","0.0","0.00") for k in ("prompt","completion")) and str(price.get("request","0")) in ("0","0.0","0.00"):
                ids.add(name)
        catalog_cache = (time.monotonic()+300, sorted(ids))
        return catalog_cache[1]
    except Exception:
        return []


def begin_login(host):
    with gate:
        verifier = secrets.token_urlsafe(48)
        nonce = secrets.token_urlsafe(24)
        cookie = secrets.token_urlsafe(24)
        login.clear()
        login.update(nonce=nonce, cookie=cookie, verifier=verifier, expires=time.monotonic()+300)
        challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
        return "https://openrouter.ai/auth?"+urlencode(dict(
            callback_url="http://"+host+"/return/"+nonce,
            code_challenge=challenge,code_challenge_method="S256",key_label="Convertor4U Connect")), cookie


def finish_login(path,cookie):
    url = urlsplit(path)
    with gate:
        if (not login or not secrets.compare_digest(login["cookie"],cookie)
                or url.path != "/return/"+login["nonce"] or time.monotonic()>login["expires"]):
            raise ValueError()
        verifier = login["verifier"]
        login.clear()
        code = parse_qs(url.query)["code"][0]
        if not 1 <= len(code) <= 2048:
            raise ValueError()
        data = request_json(REMOTE+"auth/keys",dict(code=code,code_verifier=verifier,
                            code_challenge_method="S256"),timeout=15,secret="")
        configure({"key":data["key"]})



class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def open_response(url, payload=None, timeout=5, secret=None):
    headers = {"Content-Type": "application/json"}
    if url.startswith(REMOTE) and secret != "":
        headers["Authorization"] = "Bearer " + (KEY if secret is None else secret)
    data = json.dumps(payload).encode() if payload is not None else None
    return build_opener(ProxyHandler({}), NoRedirect()).open(
            Request(url, data, headers), timeout=timeout)


def request_json(url, payload=None, timeout=5, secret=None):
    with open_response(url, payload, timeout, secret) as r:
        return json.loads(r.read(8_000_000))


def models():
    names = []
    for row in request_json(LOCAL+"tags", timeout=1)["models"]:
        name = row["name"]
        if "cloud" in name.lower() or row.get("remote_host") or row.get("remote_model"):
            continue
        if re.fullmatch(r"[A-Za-z0-9._:/-]{1,200}", name):
            names.append(name)
    return names


def quota(secret=None):
    if not (KEY if secret is None else secret):
        return None
    data = request_json(REMOTE+"key", secret=secret)["data"]
    if data.get("is_free_tier") is not True:
        return None
    q = data["free_model_daily_requests"]
    n, r, used = (q[k] for k in ("limit", "remaining", "used"))
    if all(type(v) is int and v >= 0 for v in (n, r, used)) and n and r+used == n:
        return {"limit": n, "remaining": r}


def status():
    try:
        names, online = models(), True
    except Exception:
        names, online = [], False
    try:
        free = quota()
    except Exception:
        free = None
    try:
        active = [m["name"] for m in request_json(LOCAL+"ps", timeout=1)["models"] if m["name"] in names] if names else []
    except Exception:
        active = []
    return dict(models=names, running=active, free=free, cloudModels=catalog() if free else [], ollama=online, hasKey=bool(KEY),
                localNote="Installed models detected." if names else "Start Ollama with a local model and refresh.",
                routerNote="Free account checked." if free else "No verified free allowance. Cloud routing is off.")


def ask(body, emit=None):
    text = body.get("text")
    if not isinstance(text, str) or not 0 < len(text.strip()) <= 24000:
        raise ValueError()
    messages = [{"role": "user", "content": text}]
    if body.get("target") == "local":
        name = body.get("model")
        if name not in models():
            raise ValueError()
        info = request_json(LOCAL+"show", {"model": name})
        if not info.get("details") or info.get("remote_host") or info.get("remote_model"):
            raise ValueError()
        if emit:
            return stream_chat(LOCAL+"chat", dict(model=name, stream=True, messages=messages,
                               options={"num_predict": 1200}), emit)
        result = request_json(LOCAL+"chat", dict(model=name, stream=False,
                              messages=messages, options={"num_predict": 1200}), 180)
        answer = result["message"]["content"]
    elif body.get("target") == "router" and body.get("approve") is True and body.get("private") is False:
        global inflight
        with gate:
            if (quota() or {}).get("remaining",0) <= inflight:
                raise ValueError()
            chosen = body.get("cloudModel") or "openrouter/free"
            if chosen != "openrouter/free" and chosen not in catalog():
                raise ValueError()
            secret = KEY
            inflight += 1
        try:
            if emit:
                return stream_chat(REMOTE+"chat/completions", dict(model=chosen,
                                   stream=True, messages=messages, max_tokens=1200), emit, secret=secret)
            result = request_json(REMOTE+"chat/completions",
                                  dict(model=chosen, messages=messages, max_tokens=1200), 90, secret=secret)
            name = result.get("model", "openrouter/free")
            answer = result["choices"][0]["message"]["content"]
        finally:
            with gate:
                inflight -= 1
    else:
        raise ValueError()
    if not isinstance(answer, str) or not answer.strip():
        raise ValueError()
    return dict(model=name, answer=answer)



def stream_chat(url, body, emit, secret=None):
    remote = url.startswith(REMOTE)
    name = body["model"]
    length = 0
    with open_response(url, body, 180, secret=secret) as response:
        for raw in response:
            if len(raw) > 1000000:
                raise ValueError()
            line = raw.strip()
            if not line or (remote and not line.startswith(b"data:")):
                continue
            if remote:
                line = line[5:].strip()
                if line == b"[DONE]":
                    break
            chunk = json.loads(line)
            if chunk.get("error"):
                raise ValueError()
            if remote:
                name = chunk.get("model") or name
                choices = chunk.get("choices") or [{}]
                delta = choices[0].get("delta", {}).get("content")
            else:
                delta = chunk.get("message", {}).get("content")
            if delta:
                length += len(delta)
                if length > 150000:
                    raise ValueError()
                emit({"text":delta})
            if not remote and chunk.get("done"):
                break
        else:
            raise ValueError()
    if not length:
        raise ValueError()
    return {"model":name,"done":True}


def configure(body):
    global KEY
    with gate:
        if body.get("disconnect") is True:
            login.clear()
            KEY = ""
            return {"ok":True}
        key = body.get("key")
        if not isinstance(key,str) or not re.fullmatch(r"[!-~]{12,500}",key):
            raise ValueError()
        balance = quota(key)
        if not balance:
            raise ValueError()
        login.clear()
        KEY = key
        return {"ok":True,"free":balance}


def pull(body, emit):
    if body.get("confirm") is not True or body.get("model") != "qwen2.5:0.5b":
        raise ValueError()
    with open_response(LOCAL+"pull",dict(model="qwen2.5:0.5b",stream=True),300) as response:
        for raw in response:
            part=json.loads(raw)
            if part.get("error"):
                raise ValueError()
            if part.get("status")=="success":
                return {"done":True}
            percent=int(part.get("completed",0)*100/(part.get("total") or 1))
            emit({"progress":max(0,min(100,percent))})
    raise ValueError()


class Handler(BaseHTTPRequestHandler):
    def streaming(self,body,action):
        self.send_response(200)
        self.send_header("Content-Type","application/x-ndjson")
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Connection","close")
        self.end_headers()
        def emit(item):
            self.wfile.write(json.dumps(item).encode()+b"\n")
            self.wfile.flush()
        try:
            try:
                emit(action(body,emit))
            except (BrokenPipeError,ConnectionResetError):
                return
            except Exception:
                emit({"error":"Connection failed or request blocked."})
        except OSError:
            pass

    def log_message(self, *args):
        pass

    def valid(self):
        return self.headers.get("Host") == self.server.host

    def reply(self, data, code=200, cookie=None):
        html = isinstance(data, bytes)
        buf = data if html else json.dumps(data).encode()
        self.send_response(code)
        if cookie:
            self.send_header("Set-Cookie","connect_oauth="+cookie+"; HttpOnly; SameSite=Lax; Path=/return/; Max-Age=300")
        self.send_header("Referrer-Policy","no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("Content-Type", ("text/html" if html else "application/json")+"; charset=utf-8")
        self.send_header("Content-Length", str(len(buf)))
        self.end_headers()
        self.wfile.write(buf)

    def do_GET(self):
        if self.valid() and self.path.startswith("/return/"):
            try:
                cookies=SimpleCookie(self.headers.get("Cookie",""))
                finish_login(self.path,cookies["connect_oauth"].value)
                result="Connected. Return to your workspace to pick a free model."
                state="ok"
            except Exception:
                result="Connection incomplete. Return to Connect and check your free account or retry sign-in."
                state="failed"
            html = ("<!doctype html><meta charset=utf-8><title>Connect</title>"
                    "<body style='background:#101016;color:#eee;font:18px system-ui;padding:10%'>"
                    "<h1>Connect</h1><p>"+result+"</p><a style='color:#b49aff' href='/'>Open workspace</a>"
                    "<script>history.replaceState(null,'','/');new BroadcastChannel('connect-login').postMessage('"+state+"')</script>")
            return self.reply(html.encode())
        if not self.valid() or self.path != "/":
            return self.reply({}, 404)
        page = Path(__file__).with_name("index.html").read_bytes()
        self.reply(page.replace(b"<script>", b"<script>window.C4U_TOKEN="+json.dumps(TOKEN).encode()+b";", 1))

    def do_POST(self):
        if (not self.valid() or self.headers.get("X-Connect") != TOKEN
                or self.headers.get("Origin") != "http://"+self.server.host
                or self.headers.get_content_type() != "application/json"):
            return self.reply({}, 403)
        try:
            size = int(self.headers["Content-Length"])
            if not 0 < size <= 150000:
                raise ValueError()
            body = json.loads(self.rfile.read(size))
            if self.path in ("/api/stream","/api/pull"):
                return self.streaming(body, pull if self.path=="/api/pull" else ask)
            if self.path == "/api/login":
                url, cookie=begin_login(self.server.host)
                return self.reply({"url":url},cookie=cookie)
            if self.path == "/api/configure":
                return self.reply(configure(body))
            if self.path not in ("/api/ask", "/api/status"):
                return self.reply({}, 404)
            value = status() if self.path == "/api/status" else ask(body)
        except Exception:
            return self.reply({"error": "Request stopped. Check model, permission and available quota. No fallback attempted."}, 400)
        self.reply(value)


def summary(text):
    if not isinstance(text, str) or len(text) > 24000:
        raise ValueError()
    lines = [s.strip() for s in re.findall(r"[^.!?\n]+[.!?]*", text) if s.strip()]
    terms = [set(re.findall(r"\w{4,}", s.lower())) for s in lines]
    freq = collections.Counter(w for row in terms for w in row)
    scores = [sum(freq[w] for w in row)/max(1, len(row))**0.5 for row in terms]
    top = sorted(range(len(lines)), key=scores.__getitem__, reverse=True)[:3]
    return " ".join(lines[i] for i in sorted(top))


def rpc(msg):
    method, p = msg.get("method"), msg.get("params", {})
    base = {"jsonrpc": "2.0", "id": msg.get("id")}
    if "id" not in msg:
        return
    if method == "initialize":
        version = p.get("protocolVersion")
        result = dict(protocolVersion=version if version in ("2024-11-05", "2025-03-26","2025-11-25") else "2025-06-18",
                      capabilities={"tools": {}}, serverInfo={"name": "convertor4u", "version": "1.0.0"})
    elif method == "ping":
        result = {}
    elif method == "tools/list":
        result = {"tools": [dict(name="connect_status", description="List models and free quota",
                                inputSchema=dict(type="object", properties={})),
                            dict(name="summarize", description="Extract key sentences locally",
                                inputSchema=dict(type="object", properties={"text": {"type":"string","maxLength":24000}}, required=["text"]))]}
    elif method == "tools/call" and p.get("name") in ("connect_status","summarize"):
        text = json.dumps(status()) if p["name"] == "connect_status" else summary(p["arguments"]["text"])
        result = {"content": [{"type": "text", "text": text}]}
    else:
        return dict(base, error={"code": -32601, "message": "Unknown method or tool"})
    return dict(base, result=result)


def main(args):
    global KEY
    cmd = args[0] if args else "serve"
    if cmd == "serve":
        if "--prompt" in args and not KEY:
            KEY = getpass.getpass("Optional OpenRouter free key (press Enter to skip): ").strip()
        for port in (49361, 49362, 0, 0):
            try:
                server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
            except OSError:
                continue
            with server:
                server.host = "127.0.0.1:"+str(server.server_port)
                url = "http://"+server.host+"/"
                worker = threading.Thread(target=server.serve_forever, daemon=True)
                worker.start()
                try:
                    with open_response(url,timeout=3) as check:
                        if TOKEN.encode() not in check.read(300000):
                            raise OSError('Unexpected response')
                except OSError:
                    server.shutdown()
                    continue
                if port != 49361:
                    print("Alternate port in use. Saved chats are separate for each port.",file=sys.stderr)
                print(url, flush=True)
                if "--no-browser" not in args:
                    webbrowser.open(url+"#openrouter" if "--openrouter" in args else url)
                try:
                    while worker.is_alive():
                        worker.join(1)
                finally:
                    server.shutdown()
                return
        sys.exit("Could not reach the local server. Close other Connect windows and retry.")
    elif cmd == "status":
        print(json.dumps(status(), indent=2))
    elif cmd == "ask":
        print(ask(dict(target="local", model=models()[0], text=" ".join(args[1:])))["answer"])
    elif cmd == "summary":
        print(summary(sys.stdin.read(24001)))
    elif cmd == "mcp":
        sys.stdin.reconfigure(encoding="utf-8")
        for line in sys.stdin:
            try:
                out = rpc(json.loads(line))
            except Exception:
                out = dict(jsonrpc="2.0", id=None, error=dict(code=-32600, message="Invalid request"))
            if out is not None:
                print(json.dumps(out), flush=True)
    else:
        sys.exit("Choose serve, status, ask, summary or mcp.")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except KeyboardInterrupt:
        pass
    except Exception:
        sys.exit("Connect could not complete the task. Check Python, local models and input.")

