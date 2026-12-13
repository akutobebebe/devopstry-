import unittest
from unittest.mock import patch

from app import Handler


class AppTest(unittest.TestCase):
    def request(self, path):
        handler = Handler.__new__(Handler)
        handler.path = path
        with patch.object(handler, "respond") as respond:
            handler.do_GET()
            return respond.call_args.args

    def test_health(self):
        self.assertEqual(self.request("/health"), (200, {"status": "ok"}))

    def test_home_serves_react_entry_point(self):
        handler = Handler.__new__(Handler)
        handler.path = "/?lesson=1"
        with patch.object(handler, "send_body") as send:
            handler.do_GET()
            status, content_type, body = send.call_args.args
            self.assertEqual(status, 200)
            self.assertIn("text/html", content_type)
            self.assertIn(b'tempo.js', body)

    def test_rejects_paths_outside_build(self):
        for path in ["/app.py", "/../credits.txt", "/src/App.jsx"]:
            self.assertEqual(self.request(path), (404, {"error": "not found"}))

    def test_info_uses_environment(self):
        with patch.dict("os.environ", {"APP_ENV": "staging"}):
            self.assertEqual(self.request("/info"), (200, {"environment": "staging"}))


if __name__ == "__main__":
    unittest.main()
