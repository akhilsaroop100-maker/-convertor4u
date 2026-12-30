import unittest, threading
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
import connect as c

class Council(unittest.TestCase):
    def test_parallel_and_limit(self):
        start = threading.Barrier(3, timeout=5)
        release = threading.Event()
        def stream(url, body, emit, secret):
            self.assertEqual(secret, "test-session")
            start.wait()
            release.wait(5)
            return body["model"]
        def ask(name):
            return c.ask(dict(target="router", cloudModel=name, approve=True, private=False,text="test"),lambda _:None)
        names=["a/one:free","b/two:free"]
        with patch.multiple(c, KEY="test-session",quota=lambda:dict(remaining=2),catalog=lambda:names,stream_chat=stream), ThreadPoolExecutor(2) as pool:
            tasks=[pool.submit(ask,n) for n in names]
            try:
                start.wait()
                with self.assertRaises(ValueError):
                    ask(names[0])
            finally:
                release.set()
            self.assertEqual([t.result() for t in tasks],names)
            self.assertEqual(c.inflight,0)
