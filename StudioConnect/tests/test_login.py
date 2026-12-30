import unittest
from unittest.mock import patch
from urllib.parse import urlsplit,parse_qs
import connect as c

class Login(unittest.TestCase):
    def setUp(self):
        ctx=patch.multiple(c,KEY="",login={},catalog_cache=(0,[]))
        ctx.start()
        self.addCleanup(ctx.stop)

    @patch.object(c,"request_json")
    def test_single_use(self, request):
        url, cookie=c.begin_login("127.0.0.1:49361")
        query=parse_qs(urlsplit(url).query)
        self.assertEqual(query["code_challenge_method"],["S256"])
        path=urlsplit(query["callback_url"][0]).path+"?code=fixture"
        with self.assertRaises(ValueError):
            c.finish_login(path,"wrong")
        request.assert_not_called()
        request.side_effect=[{"key":"fixture-key-only"},{"data":{"is_free_tier":True,"free_model_daily_requests":{"remaining":8,"limit":10,"used":2}}}]
        c.finish_login(path,cookie)
        self.assertEqual(c.KEY,"fixture-key-only")
        with self.assertRaises(ValueError):
            c.finish_login(path,cookie)
        _,cookie=c.begin_login("127.0.0.1:49361")
        c.login["expires"]=0
        with self.assertRaises(ValueError):
            c.finish_login("/return/"+c.login["nonce"]+"?code=x",cookie)
        self.assertEqual(request.call_count,2)

    @patch.object(c,"request_json")
    def test_catalog(self, request):
        request.return_value={"data":[dict(id=name,pricing={"prompt":"0","completion":cost}) for name,cost in
          [("org/basic:free","0"),("org/nope:free","1"),("org/paid","0"),("org/basic:free:online","0")]]}
        self.assertEqual(c.catalog(),["org/basic:free"])
        with patch.object(c,"quota",return_value={"remaining":1}):
            with self.assertRaises(ValueError):
                c.ask(dict(target="router",cloudModel="org/paid",approve=True,private=False,text="hello"))
            request.return_value={"choices":[{"message":{"content":"ok"}}]}
            c.ask(dict(target="router",cloudModel="org/basic:free",approve=True,private=False,text="hello"))
            self.assertEqual(request.call_args.args[1]["model"],"org/basic:free")

