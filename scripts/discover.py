"""Read-only public production discovery. No credentials, no external-host crawling."""
import argparse, base64, hashlib, json, re, urllib.request, urllib.error
from collections import deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, urldefrag, unquote_to_bytes

ORIGIN = "https://dabbit.app"
MAX_BYTES = 12 * 1024 * 1024
MAX_URLS = 220
class SameOriginRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise urllib.error.HTTPError(req.full_url, code, "cross-origin redirect skipped", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)
def allowed(url):
    p = urlsplit(url)
    return p.scheme == "https" and p.netloc == "dabbit.app"
opener = urllib.request.build_opener(SameOriginRedirect())
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.links.append((a["src"],"asset"))
        if tag == "link" and a.get("href") and any(x in a.get("rel","") for x in ("stylesheet","modulepreload","preload","manifest")):
            self.links.append((a["href"],"asset"))
        if tag == "a" and a.get("href"):
            self.links.append((a["href"],"route"))
def map_metadata(data):
    try:
        m=json.loads(data)
        valid=isinstance(m,dict) and m.get("version")==3 and ((isinstance(m.get("sources"),list) and isinstance(m.get("mappings"),str)) or isinstance(m.get("sections"),list))
        result={"valid_map":valid}
        if valid:
            result["source_count"]=len(m.get("sources",[]))
            result["embedded_source_count"]=sum(isinstance(v,str) for v in (m.get("sourcesContent") or []))
        return result
    except (ValueError,TypeError): return {"valid_map":False}
def discover(save_raw=False):
    raw_dir=Path(".recovery/raw")
    if save_raw: raw_dir.mkdir(parents=True,exist_ok=True)
    seeds = [("/", "route"),("/docs","route"),("/changelog","route"),("/privacy","route"),("/terms","route"),("/refunds","route"),("/support","route"),("/renew","route"),("/robots.txt","probe"),("/sitemap.xml","probe"),("/.vite/manifest.json","manifest"),("/manifest.json","manifest"),("/asset-manifest.json","manifest"),("/index.html","probe")]
    q = deque(); seen = set(); rows = []; edges = []
    def add(base, ref, kind):
        url = urldefrag(urljoin(base,ref))[0]
        if not allowed(url) or urlsplit(url).query: return
        if kind == "route" and not (urlsplit(url).path in ("","/","/docs","/changelog","/privacy","/terms","/refunds","/support","/renew") or re.fullmatch(r"/docs/[a-z0-9-]+/?",urlsplit(url).path)): return
        edges.append({"from":base,"to":url,"kind":kind})
        if url not in seen:
            seen.add(url); q.append((url,kind))
    for path,kind in seeds: add(ORIGIN,path,kind)
    while q and len(rows)<MAX_URLS:
        url,kind=q.popleft(); row={"url":url,"kind":kind}; rows.append(row)
        try:
            with opener.open(urllib.request.Request(url,headers={"User-Agent":"Dabbit-Recovery-Audit/1.0"}),timeout=12) as r:
                data=r.read(MAX_BYTES+1); final=r.geturl(); ct=r.headers.get("Content-Type",""); row.update(status=r.status,final_url=final,content_type=ct)
                if len(data)>MAX_BYTES: row["error"]="size limit"; continue
                row.update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
                if save_raw:
                    name=row["sha256"]+".bin"
                    (raw_dir/name).write_bytes(data); row["local_raw_file"]=name
                s=data.decode("utf-8",errors="replace"); path=urlsplit(final).path
                if kind=="map" or path.endswith(".map"):
                    row.update(map_metadata(data))
                    continue
                if "text/html" in ct:
                    p=Links();p.feed(s)
                    for ref,k in p.links: add(final,ref,k)
                    row["script_count"]=len(re.findall(r"<script\b",s,re.I))
                    row["framework_markers"]={k:bool(re.search(v,s)) for k,v in {"next":"__NEXT_DATA__|/_next/|self\\.__next_f","vite":"@vite/client|vite/modulepreload|__vite","astro":"astro-island|/_astro/","react":"data-reactroot|react-dom"}.items()}
                if path.endswith((".js",".mjs",".css")) and "text/html" not in ct:
                    for key in ("SourceMap","X-SourceMap"):
                        if r.headers.get(key): add(final,r.headers[key],"map")
                    for ref in re.findall(r"sourceMappingURL\s*=\s*([^\s*]+)",s):
                        if ref.startswith("data:"):
                            row["inline_map_candidate"]=True
                            try:
                                meta,payload=ref.split(",",1)
                                decoded=base64.b64decode(payload,validate=True) if ";base64" in meta else unquote_to_bytes(payload)
                                row["inline_map"]=map_metadata(decoded)
                            except (ValueError,TypeError): row["inline_map"]={"valid_map":False}
                        else: add(final,ref,"map")
                    add(final,path+".map","map")
                    if path.endswith((".js",".mjs")):
                        row["module_candidate_counts"]={"dynamic_import":len(re.findall(r"\bimport\s*\(",s)), "vite_marker":len(re.findall(r"__vite",s))}
                        for ref in re.findall(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)["']((?:\./|\.\./|/)[^"'\s]+\.m?js(?:\?[^"']*)?)["']""",s): add(final,ref,"asset")
                if kind=="manifest" and "text/html" not in ct:
                    try:
                        manifest=json.loads(s)
                        if isinstance(manifest,dict):
                            for v in manifest.values():
                                if isinstance(v,dict):
                                    for ref in [v.get("file"),*(v.get("css") or [])]:
                                        if isinstance(ref,str): add(ORIGIN+"/",ref,"asset")
                    except (ValueError,TypeError): pass
        except urllib.error.HTTPError as e: row.update(status=e.code,error=str(e.reason))
        except Exception as e: row["error"]=type(e).__name__+": "+str(e)
    report={"origin":ORIGIN,"resources":rows,"edges":edges,"remaining_queue":len(q),"valid_map_count":sum(r.get("valid_map",False) for r in rows),"limitations":["static HTML and import heuristic only","no runtime capture","raw upstream bytes not published"]}
    target=Path(".recovery");target.mkdir(exist_ok=True)
    (target/"report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps({"resources":len(rows),"http_200":sum(r.get("status")==200 for r in rows),"valid_maps":report["valid_map_count"],"remaining":len(q)}))
    for r in rows: print(r.get("status","ERROR"),r["kind"],r["url"],r.get("bytes",""),"valid_map="+str(r.get("valid_map","n/a")))
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--save-raw",action="store_true",help="Keep public response bytes locally under ignored .recovery/raw")
    discover(parser.parse_args().save_raw)
