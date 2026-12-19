"""SmartShop AI - Flask backend. No database: JSON files + Python logic."""
import json, os, re
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
except ImportError:
    TfidfVectorizer = None

app = Flask(__name__); CORS(app)
DATA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")

def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f: return json.load(f)
def save(name, data):
    with open(os.path.join(DATA, name), "w", encoding="utf-8") as f: json.dump(data, f, indent=2, ensure_ascii=False)

# ---------- Sentiment analysis (lexicon based) ----------
POS = set("excellent great amazing superb beautiful happy good love fast best value perfect smooth".split())
NEG = set("expensive bad poor slow issue heating problem worst broken disappointing noisy".split())
def sentiment(text):
    w = re.findall(r"[a-z]+", text.lower()); p = sum(x in POS for x in w); n = sum(x in NEG for x in w)
    return 0.5 if p + n == 0 else p / (p + n)
def product_sentiment(pid, reviews):
    s = [sentiment(r["text"]) for r in reviews if r["product_id"] == pid]
    return sum(s) / len(s) if s else 0.5

# ---------- Value score ----------
def enrich(products):
    reviews = load("reviews.json"); out = []
    for p in products:
        same = [x["price"] for x in load("products.json") if x["category"] == p["category"]]
        lo, hi = min(same), max(same)
        price_n = 1 - (p["price"] - lo) / (hi - lo + 1)
        disc = max(0, (p["mrp"] - p["price"]) / p["mrp"])
        sent = product_sentiment(p["id"], reviews)
        score = 100 * (0.40 * p["rating"] / 5 + 0.25 * price_n + 0.20 * sent + 0.15 * min(disc / 0.4, 1))
        out.append({**p, "discount": round(disc * 100), "sentiment": round(sent * 100), "value_score": round(score, 1)})
    return out

def parse_money(s):
    m = re.search(r"(\d[\d,]*\.?\d*)\s*(k|thousand|lakh|lakhs)?", s.lower())
    if not m: return None
    v = float(m.group(1).replace(",", ""))
    return v * {"k": 1e3, "thousand": 1e3, "lakh": 1e5, "lakhs": 1e5}.get(m.group(2), 1)

# ---------- API ----------
@app.route("/")
def index(): return render_template("index.html")

@app.route("/api/categories")
def categories(): return jsonify(load("categories.json"))

@app.route("/api/products")
def products():
    a = request.args; items = enrich(load("products.json"))
    q = a.get("q", "").lower().strip()
    if q: items = [p for p in items if q in " ".join([p["name"], p["brand"], p["category"], *p["features"]]).lower()]
    if a.get("category"): items = [p for p in items if p["category"] == a["category"]]
    if a.get("brand"): items = [p for p in items if p["brand"] == a["brand"]]
    if a.get("min_price"): items = [p for p in items if p["price"] >= float(a["min_price"])]
    if a.get("max_price"): items = [p for p in items if p["price"] <= float(a["max_price"])]
    if a.get("min_rating"): items = [p for p in items if p["rating"] >= float(a["min_rating"])]
    sort = a.get("sort")
    if sort == "price_asc": items.sort(key=lambda p: p["price"])
    elif sort == "price_desc": items.sort(key=lambda p: -p["price"])
    elif sort == "rating": items.sort(key=lambda p: -p["rating"])
    elif sort == "value": items.sort(key=lambda p: -p["value_score"])
    return jsonify(items)

@app.route("/api/products", methods=["POST"])
def add_product():
    data = load("products.json"); p = request.get_json(force=True)
    p["id"] = max([x["id"] for x in data], default=0) + 1
    p.setdefault("mrp", p.get("price", 0)); p.setdefault("features", []); p.setdefault("image", "")
    data.append(p); save("products.json", data)
    return jsonify(p), 201

@app.route("/api/compare")
def compare():
    ids = [int(i) for i in request.args.get("ids", "").split(",") if i.isdigit()]
    items = [p for p in enrich(load("products.json")) if p["id"] in ids]
    if len(items) < 2: return jsonify(error="Select at least two products"), 400
    best = max(items, key=lambda p: p["value_score"])
    sets = [set(p["features"]) for p in items]; common = set.intersection(*sets)
    return jsonify(products=items, best_id=best["id"], common=sorted(common),
                   unique={p["id"]: sorted(set(p["features"]) - common) for p in items},
                   cheapest=min(items, key=lambda p: p["price"])["id"],
                   top_rated=max(items, key=lambda p: p["rating"])["id"])

def explain(p, avg_price):
    r = [f"Rated {p['rating']}/5 by customers"]
    if p["discount"] >= 10: r.append(f"{p['discount']}% below its listed MRP")
    if p["price"] < avg_price: r.append("priced below the average for its category")
    if p["sentiment"] >= 70: r.append(f"{p['sentiment']}% positive review sentiment")
    return r

@app.route("/api/recommend", methods=["POST"])
def recommend():
    b = request.get_json(force=True); budget = float(b.get("budget") or 1e9)
    cats, brands = b.get("categories", []), b.get("brands", [])
    allp = enrich(load("products.json"))
    items = [p for p in allp if p["price"] <= budget and (not cats or p["category"] in cats) and (not brands or p["brand"] in brands)]
    items.sort(key=lambda p: -p["value_score"])
    avg = sum(p["price"] for p in items) / len(items) if items else 0
    for p in items: p["reasons"] = explain(p, avg)
    return jsonify(items[:6])

@app.route("/api/assistant", methods=["POST"])
def assistant():
    msg = request.get_json(force=True).get("message", ""); low = msg.lower()
    allp = enrich(load("products.json")); budget = None
    m = re.search(r"(?:under|below|within|budget|upto|up to|less than|₹|rs\.?)\s*(?:of\s*)?(₹|rs\.?)?\s*[\d,]+\.?\d*\s*(?:k|lakh|lakhs|thousand)?", low)
    if m: budget = parse_money(re.sub(r"^[^\d]*", "", m.group(0)))
    kw = {"Smartphones": ["phone", "mobile", "smartphone"], "Laptops": ["laptop", "notebook", "macbook"],
          "Headphones": ["headphone", "earphone", "headset", "music"], "Smartwatches": ["watch", "fitness band"]}
    cats = [c for c, ws in kw.items() if any(w in low for w in ws)]
    brands = [p["brand"] for p in allp if p["brand"].lower() in low]
    pool = [p for p in allp if (not budget or p["price"] <= budget) and (not cats or p["category"] in cats) and (not brands or p["brand"] in set(brands))]
    if pool and TfidfVectorizer:  # ML relevance: TF-IDF cosine similarity over product text
        docs = [" ".join([p["name"], p["brand"], p["category"], *p["features"]]) for p in pool]
        v = TfidfVectorizer().fit(docs + [msg]); sim = cosine_similarity(v.transform([msg]), v.transform(docs))[0]
        for p, s in zip(pool, sim): p["match"] = round(float(s), 2)
        pool.sort(key=lambda p: -(p["value_score"] / 100 + p["match"]))
    else: pool.sort(key=lambda p: -p["value_score"])
    top = pool[:3]
    if not top:
        return jsonify(reply="I couldn't find a match. Try a higher budget or a different category, e.g. 'best phone under 40000'.", products=[])
    parts = [f"Budget: ₹{int(budget):,}" if budget else "No budget given", f"Category: {', '.join(cats)}" if cats else "All categories"]
    best = top[0]
    reply = (f"I understood: {' | '.join(parts)}. My top pick is the {best['name']} at ₹{best['price']:,} "
             f"(value score {best['value_score']}/100). Why: " + "; ".join(explain(best, sum(p['price'] for p in pool)/len(pool))) + ".")
    return jsonify(reply=reply, products=top)

@app.route("/api/price/<int:pid>")
def price(pid):
    h = load("price_history.json").get(str(pid))
    p = next((x for x in load("products.json") if x["id"] == pid), None)
    if not p: return jsonify(error="Not found"), 404
    return jsonify(product=p, **(h or {"verified": False, "history": [], "retailers": {}}))

@app.route("/api/reviews/<int:pid>")
def reviews(pid):
    rs = [{**r, "sentiment": round(sentiment(r["text"]) * 100)} for r in load("reviews.json") if r["product_id"] == pid]
    return jsonify(rs)

if __name__ == "__main__":
    if not os.path.exists(os.path.join(DATA, "products.json")):
        import seed_data
    app.run(debug=True, port=5000)
