#!/usr/bin/env python3
"""search <query> | get <slug> [--res 1k]"""
import argparse, hashlib, json, os, re, sys, urllib.error, urllib.parse, urllib.request

API = os.environ.get("POLYHAVEN_API", "https://api.polyhaven.com")  # override for tests
UA = {"User-Agent": "threejs-models-skill/0.1"}

def fetch(url):
    print("Source: Poly Haven", file=sys.stderr) if url.startswith(API + "/search?") else None
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
            return r.read()
    except urllib.error.URLError as e:
        sys.exit(f"Request failed: {url}\n{e}")

def api(path):
    return json.loads(fetch(API + path))

def allowed(url):
    u, base = urllib.parse.urlparse(url), urllib.parse.urlparse(API)
    official = u.scheme == "https" and (u.hostname or "").endswith((".polyhaven.org", ".polyhaven.com"))
    return official or u.netloc == base.netloc

def save(info, dest):
    if not allowed(info["url"]):
        sys.exit("Refusing unexpected download host: " + info["url"])
    data = fetch(info["url"])
    if hashlib.md5(data).hexdigest() != info["md5"]:
        sys.exit("Checksum mismatch: " + info["url"])
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "wb") as f:
        f.write(data)

def search(query, limit):
    q = urllib.parse.urlencode({"q": query.strip().lower(), "t": "models", "limit": limit})
    hits = api("/search?" + q)["results"]
    if not hits:
        print("No matching model.")
    for h in hits:
        i = api("/info/" + urllib.parse.quote(h["slug"]))
        print(f'{h["slug"]}  |  {i.get("name")}  |  {i.get("category", "")}  |  '
              f'score {h.get("score", 0):.2f}  |  {", ".join(i.get("tags", [])[:6])}')

def get(slug, res):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", slug):
        sys.exit("Invalid slug")
    if not re.fullmatch(r"[0-9]+k", res):
        sys.exit("Invalid resolution")
    root = os.path.abspath(os.path.join("models", slug))
    cache = os.path.join(root, res + ".manifest.json")
    if os.path.isfile(cache) and os.path.isfile("models/credits.json"):
        with open(cache, encoding="utf8") as f:
            manifest = json.load(f)
        with open("models/credits.json", encoding="utf8") as f:
            active = json.load(f).get(slug, {})
        if active.get("file") == manifest["file"] and all(
            os.path.realpath(os.path.join(root, rel)).startswith(os.path.realpath(root) + os.sep)
            and os.path.isfile(os.path.join(root, rel))
            and digest(os.path.join(root, rel)) == md5
            for rel, md5 in manifest["files"].items()
        ):
            print("Cached", manifest["file"])
            return
    print("Source: Poly Haven")
    gltf = api("/files/" + slug).get("gltf", {})
    if res not in gltf:
        sys.exit(f"No glTF at {res}. Available: {', '.join(gltf) or 'none'}")
    main = gltf[res]["gltf"]
    for rel, info in main.get("include", {}).items():
        dest = os.path.abspath(os.path.join(root, rel))
        if not dest.startswith(root + os.sep):
            sys.exit("Refusing unsafe path: " + rel)
        save(info, dest)
    name = os.path.basename(urllib.parse.urlparse(main["url"]).path)
    save(main, os.path.join(root, name))
    meta = api("/info/" + slug)
    credits = json.load(open("models/credits.json")) if os.path.exists("models/credits.json") else {}
    credits[slug] = {"name": meta.get("name"), "authors": list(meta.get("authors", {})),
                     "source": "https://polyhaven.com/a/" + slug, "license": "CC0",
                     "file": f"models/{slug}/{name}"}
    with open("models/credits.json", "w") as f:
        json.dump(credits, f, indent=2)
    files = {rel: info["md5"] for rel, info in main.get("include", {}).items()}
    files[name] = main["md5"]
    with open(cache, "w", encoding="utf8") as f:
        json.dump({"file": credits[slug]["file"], "files": files}, f)
    print("Saved", credits[slug]["file"])

def digest(path):
    with open(path, "rb") as f:
        return hashlib.md5(f.read()).hexdigest()

p = argparse.ArgumentParser(description=__doc__)
sub = p.add_subparsers(dest="cmd", required=True)
s = sub.add_parser("search"); s.add_argument("query"); s.add_argument("--limit", type=int, default=8)
g = sub.add_parser("get"); g.add_argument("slug"); g.add_argument("--res", default="1k")
a = p.parse_args()
search(a.query, a.limit) if a.cmd == "search" else get(a.slug, a.res)
