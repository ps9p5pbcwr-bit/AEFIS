from http.server import SimpleHTTPRequestHandler, HTTPServer
from pathlib import Path
import sqlite3, json, os
ROOT=Path(__file__).resolve().parent
DB=ROOT/'data'/'aefis.sqlite3'
DB.parent.mkdir(exist_ok=True)
with sqlite3.connect(DB) as c:
    c.execute('CREATE TABLE IF NOT EXISTS app_storage (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
ALLOWED={'householdHubRecords','hubNextNumber','hubAdminAccounts','hubAudit','hubBin','hubRetiredIds','hubFamilyLinks','hubFamilyRejected'}
def allowed(k): return isinstance(k,str) and (k in ALLOWED or k.startswith('hubNotificationRead:')) and len(k)<256
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw): super().__init__(*a,directory=str(ROOT),**kw)
    def valid(self): return self.headers.get('Host') in ('localhost:8000','127.0.0.1:8000')
    def reply(self,obj,status=200):
        b=json.dumps(obj).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        if not self.valid(): return self.reply({},403)
        if self.path=='/api/storage':
            with sqlite3.connect(DB) as c: return self.reply(dict(c.execute('SELECT key,value FROM app_storage')))
        if self.path.split('?')[0] not in ('/','/index.html','/styles.css','/script.js','/address.js','/extras.js','/validation.js','/webcam.js','/floating-actions.js','/database.js','/barangay-hall.jpg'): return self.reply({},404)
        super().do_GET()
    def do_POST(self):
        if not self.valid() or self.headers.get('Origin') not in ('http://localhost:8000','http://127.0.0.1:8000') or self.path!='/api/storage': return self.reply({},403)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=50_000_000: return self.reply({},413)
            d=json.loads(self.rfile.read(n)); k=d['key']; v=d['value']
            if not allowed(k) or not isinstance(v,str): return self.reply({},400)
            json.loads(v)
            with sqlite3.connect(DB) as c: c.execute('INSERT INTO app_storage VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',(k,v))
            return self.reply({'saved':True})
        except (ValueError,KeyError,TypeError): return self.reply({},400)
    def do_HEAD(self): self.reply({},405)
if __name__=='__main__':
    print('AEFIS: http://localhost:8000 (local demo only)')
    HTTPServer(('127.0.0.1',8000),Handler).serve_forever()
