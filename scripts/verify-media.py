"""Public, same-origin static media metadata verification; no binary publication."""
import concurrent.futures, hashlib, json, urllib.request, urllib.error
from pathlib import Path
from urllib.parse import urlsplit
from discover import opener, allowed, MAX_BYTES
root=Path(".recovery")
edges=json.loads((root/"v2-assetEdges.json").read_text())
urls=sorted({e["url"] for e in edges if e.get("fetchCandidate") and allowed(e["url"])})
LIMIT=150
def get(url):
    row={"url":url}
    try:
        with opener.open(urllib.request.Request(url,headers={"User-Agent":"Dabbit-Recovery-Audit/2.0"}),timeout=12) as r:
            data=r.read(MAX_BYTES+1)
            row.update(status=r.status,content_type=r.headers.get("Content-Type"),final_url=r.geturl())
            if len(data)>MAX_BYTES: row["error"]="size limit"; return row
            row.update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
            row["accepted"]=r.status==200 and not (row["content_type"] or "").startswith("text/html")
    except urllib.error.HTTPError as e: row.update(status=e.code,error=str(e.reason))
    except Exception as e: row["error"]=type(e).__name__
    return row
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool: rows=list(pool.map(get,urls[:LIMIT]))
(root/"v2-media.json").write_text(json.dumps(rows,indent=2))
summary={"candidates":len(urls),"checked":len(rows),"accepted":sum(bool(x.get("accepted")) for x in rows),"deferred":max(0,len(urls)-LIMIT),"types":{}}
for x in rows:
    if x.get("accepted"):
        t=x.get("content_type","unknown").split(";")[0];summary["types"][t]=summary["types"].get(t,0)+1
(root/"v2-media-summary.json").write_text(json.dumps(summary,indent=2))
print("V2_MEDIA "+json.dumps(summary))
