"""Aperçu local du site, avec les mêmes adresses que sur Cloudflare.

    python3 scripts/serve.py        → http://localhost:8000

Comme Cloudflare (html_handling « auto-trailing-slash », not_found « 404-page ») :
/pays/mexique sert pays/mexique.html, et une adresse inconnue sert le 404.html
le plus proche avec le code 404.
"""
import functools
import http.server
import pathlib
import sys

SITE = pathlib.Path(__file__).resolve().parent.parent / "site"


class Handler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path = self.path.split("?", 1)[0].split("#", 1)[0]
        local = SITE / path.lstrip("/")
        if not path.endswith("/") and not local.exists() and local.with_name(local.name + ".html").is_file():
            self.path = path + ".html" + self.path[len(path):]
            return super().send_head()
        if local.exists():
            return super().send_head()
        # Page 404 la plus proche, en remontant les dossiers.
        folder = local.parent
        while True:
            page = folder / "404.html"
            if page.is_file() or folder == SITE or SITE not in folder.parents:
                break
            folder = folder.parent
        page = page if page.is_file() else SITE / "404.html"
        body = page.read_bytes()
        self.send_response(404)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return __import__("io").BytesIO(body)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    print(f"http://localhost:{port}")
    http.server.ThreadingHTTPServer(("", port), functools.partial(Handler, directory=str(SITE))).serve_forever()
