import unittest
from unittest.mock import patch
import connect as c

class Test(unittest.TestCase):
    def test_mcp(self):
        def call(method, **params):
            return c.rpc(dict(method=method, id=1, params=params))["result"]
        self.assertIn("tools", call("initialize")["capabilities"])
        self.assertEqual(len(call("tools/list")["tools"]),2)
        self.assertEqual(call("tools/call",name="summarize",arguments={"text":"OK."})["content"][0]["text"],"OK.")

    @patch.object(c,"request_json")
    def test_no_approval(self, request):
        for options in ({},{"private":False},{"private":True,"approve":True},{"approve":"true","private":False}):
            with self.assertRaises(ValueError):
                c.ask(dict(target="router",text="test",**options))
        request.assert_not_called()

    @patch.object(c,"KEY","fixture")
    @patch.object(c,"request_json")
    def test_cloud(self, request):
        payload = dict(target="router", approve=True, private=False, text="test", model="paid")
        for free,r in ((False,1),(True,0),(True,3),(True,-1),(True,1)):
            request.reset_mock()
            request.side_effect=[{"data":dict(is_free_tier=free,free_model_daily_requests=dict(limit=2,remaining=r,used=2-r))},{"choices":[{"message":{"content":"hello"}}]}]
            if free and r==1:
                self.assertEqual(c.ask(payload)["answer"],"hello")
                self.assertEqual(request.call_args.args[1]["model"],"openrouter/free")
            else:
                with self.assertRaises(ValueError):
                    c.ask(payload)
                self.assertEqual(request.call_count,1)

    @patch.object(c,"request_json")
    def test_local(self, request):
        tags={"models":[{"name":"test"},{"name":"a:cloud"}]}
        request.side_effect=[tags,{"details":{"family":"test"}},{"message":{"content":"ok"}}]
        body=dict(target="local",text="test",model="test")
        self.assertEqual(c.ask(body)["answer"],"ok")
        request.side_effect=[tags,{"remote_host":"elsewhere","details":{"family":"test"}}]
        with self.assertRaises(ValueError):
            c.ask(body)

