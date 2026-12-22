"""Local Android test via USB or a local Python 3 server. No third-party modules.
Run python3 tests/telefon-vlna3.py from the candidate. ADB, if needed, on the host:
adb reverse tcp:8763 tcp:8763
adb reverse tcp:8764 tcp:8764
Use http://127.0.0.1:8763/ (new player) and http://127.0.0.1:8764/ (full city).
For an instrumented visit only, use http://127.0.0.1:8764/?meranie
"""
import http.server
import json
from pathlib import Path
import runpy
import threading
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
SHOP = runpy.run_path(str(ROOT / 'tests/vlna2-v07.py'))
PROFILE = SHOP['common']['make_save']('full71', [], False)
PROFILE['priebeh'].update(garazUpravyL1=dict(stupen=0), garazUpravyAuta=dict(roadster=dict(stupen=0)))
ROOTS = {'hra', 'preteky', 'futbal', 'mapa', 'assets', 'assets2k', 'ostrov.js', 'katalog.js'}

# Use the same map paint counter as V07. Never instrument a child's visit.
METER = """
<script>
addEventListener('DOMContentLoaded',()=>{
  const dialog=document.getElementById('mesto-dialog');
  let timer,active=false;
  function changed(){
    clearTimeout(timer);
    if(dialog.open){
      timer=setTimeout(()=>{
        if(!dialog.open || !dialog.querySelector('[data-shop-category]') || !window.aktivnyOstrov)return;
        (""" + SHOP['START'] + """)(true);
        active=true;
      },350);
    }else if(active){
      active=false;
      const r=window.results();
      delete window.results;
      const msg=r.frames>1 && Number.isFinite(r.fps)
        ? [r.frames+' snímok',r.fps+' FPS','maxFrameGapMs = '+r.maxFrameGapMs,
           'Špička bitmáp '+r.peakMiB+' MiB'].join(' · ')
        : 'Málo snímok. Skús dlhší nákup s povoleným pohybom.';
      setTimeout(()=>alert(msg),0);
    }
  }
  new MutationObserver(changed).observe(dialog,{attributes:true,attributeFilter:['open']});
});
</script>"""


class Phone(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}

    def log_request(self, code='-', size='-'):
        if int(code) >= 400:
            print(code, urlsplit(self.path).path, flush=True)

    def html(self, text):
        data = text.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        if self.command == 'GET':
            self.wfile.write(data)

    def do_GET(self):
        port = self.server.server_port
        if self.headers.get('Host') != f'127.0.0.1:{port}':
            return self.send_error(403)
        target = urlsplit(self.path)
        measure = port == 8764 and target.query == 'meranie'
        if target.path == '/':
            seed = ''
            if port == 8764:
                seed = ("const k='mestecko-vedomosti-stav';"
                        "if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify("
                        + json.dumps(PROFILE) + "));")
            page = '/hra/index.html' + ('?meranie' if measure else '')
            return self.html('<!doctype html><meta charset="utf-8"><script>' + seed
                             + 'location.replace(' + json.dumps(page) + ')</script>')
        if measure and target.path == '/hra/index.html':
            original = (ROOT / 'hra/index.html').read_text(encoding='utf-8')
            return self.html(original.replace('</head>', METER + '</head>'))
        path = Path(self.translate_path(target.path)).resolve()
        if ROOT not in path.parents or path.relative_to(ROOT).parts[0] not in ROOTS or not path.is_file():
            return self.send_error(404)
        super().do_GET()

    do_HEAD = do_GET


def serve():
    def handler(*args):
        return Phone(*args, directory=str(ROOT))
    host = '127.0.0.1'
    http.server.ThreadingHTTPServer.request_queue_size = 100
    with http.server.ThreadingHTTPServer((host, 8763), handler) as child, \
         http.server.ThreadingHTTPServer((host, 8764), handler) as town:
        print("Nová hra http://127.0.0.1:8763/   Plné mesto http://127.0.0.1:8764/", flush=True)
        print("Meranie Obchodu http://127.0.0.1:8764/?meranie   Ukonči cez Ctrl+C.", flush=True)
        threading.Thread(target=child.serve_forever, daemon=True).start()
        try:
            town.serve_forever()
        finally:
            child.shutdown()


if __name__ == '__main__':
    try:
        serve()
    except KeyboardInterrupt:
        pass
