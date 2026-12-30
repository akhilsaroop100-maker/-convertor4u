"""Exercise both provider protocols on loopback, without API credentials."""
import json, threading, unittest
from unittest.mock import patch
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import urlopen, Request
import connect as c


class Fake(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        if self.path.endswith("key"):
            self.wfile.write(b'{"data":{"is_free_tier":true,"free_model_daily_requests":{"remaining":1,"limit":2,"used":1}}}')
        else:
            self.wfile.write(b'{"models":[{"name":"local-test"}]}')

    def do_POST(self):
        req=json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.send_response(200)
        self.end_headers()
        if self.path.endswith("show"):
            self.wfile.write(b'{"details":{"family":"fixture"}}')
        elif self.path.endswith("pull"):
            self.wfile.write(b'{"completed":5,"total":10}\n{"status":"success"}\n')
        elif self.path.endswith("completions") and req["model"]=="openrouter/free":
            self.wfile.write(b': keepalive\n\ndata: {"choices":[{"delta":{"content":"Cloud"}}]}\n\ndata: [DONE]\n\n')
        else:
            self.wfile.write(b'{"message":{"content":"First"}}\n')
            self.wfile.flush()
            self.wfile.write(b'{"message":{"content":" second"},"done":true}\n')


class Stream(unittest.TestCase):
    def setUp(self):
        def serve(cls):
            s=ThreadingHTTPServer(("127.0.0.1",0),cls)
            s.host="127.0.0.1:"+str(s.server_port)
            threading.Thread(target=s.serve_forever,daemon=True).start()
            self.addCleanup(s.server_close)
            self.addCleanup(s.shutdown)
            return "http://"+s.host
        fake=serve(Fake)
        self.base=serve(c.Handler)
        source=patch.multiple(c,LOCAL=fake+"/local/",REMOTE=fake+"/remote/",KEY="")
        source.start()
        self.addCleanup(source.stop)

    def call(self,endpoint,**data):
        req=Request(self.base+"/api/"+endpoint,json.dumps(data).encode(),headers={
            "Origin":self.base,"X-Connect":c.TOKEN,"Content-Type":"application/json"})
        with urlopen(req,timeout=8) as response:
            return [json.loads(r) for r in response]

    def test_stream(self):
        result=self.call("stream",target="local",model="local-test",text="test",private=True)
        self.assertTrue(result[-1]["done"])
        self.assertEqual([r["text"] for r in result[:-1]],["First"," second"])
        self.assertEqual(self.call("pull",model="qwen2.5:0.5b",confirm=True),[{"progress":50},{"done":True}])
        self.assertIn("error",self.call("pull",model="other",confirm=True)[0])
        self.assertIn("error",self.call("stream",target="router",text="test",approve=True,private=False)[0])
        self.assertEqual(self.call("configure",key="local-test-only")[0]["free"]["remaining"],1)
        self.assertIn("error",self.call("stream",target="router",text="test",approve=True,private=True)[0])
        self.assertEqual(self.call("stream",target="router",text="test",approve=True,private=False)[0],{"text":"Cloud"})
        self.call("configure",disconnect=True)
        self.assertFalse(c.KEY)

