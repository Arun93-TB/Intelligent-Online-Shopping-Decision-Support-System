# SmartShop AI: An Intelligent Online Shopping Decision Support System

SmartShop AI helps shoppers choose the best product by scoring items on rating, price, discount and review sentiment, then explaining each recommendation.

**No database is used.** Product data lives in JSON files, read and written with Python's built-in `json` module. Wishlist and compare selections are stored in the browser's LocalStorage.

## Features
- **Home:** hero search, categories, trending products, featured deals, AI assistant intro
- **Search:** by name, brand, category or feature; filter by price and rating; sort by lowest price, highest price, rating or best value
- **Compare:** two or more products side by side, with best value, cheapest and top rated highlighted, plus common specs and key differences
- **Recommend:** enter a budget, categories and brands; get ranked picks with reasons
- **Price analysis:** price history chart, retailer comparison chart and discount chart
- **Wishlist:** add and remove products; kept after a browser refresh
- **AI assistant:** type a request such as `best phone under 40000` and get ranked picks with an explanation

## Tech stack
| Layer | Tools |
|---|---|
| Frontend | HTML5, CSS3, JavaScript, Bootstrap 5, Chart.js |
| Backend | Python, Flask, Flask-CORS |
| Storage | JSON files, browser LocalStorage |
| AI | Rule-based value scoring, lexicon sentiment analysis, scikit-learn TF-IDF similarity |

## Project structure
```
smartshop-ai/
├── app.py                 # Flask backend and API
├── seed_data.py           # Generates the JSON data files
├── requirements.txt
├── data/
│   ├── products.json
│   ├── categories.json
│   ├── reviews.json
│   └── price_history.json
├── templates/index.html   # Single-page UI
└── static/
    ├── css/style.css
    ├── js/app.js
    └── images/            # Put real product photos here
```

## Setup
Requires Python 3.9+.

```bash
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed_data.py               # creates the JSON files in data/
python app.py
```
Open http://127.0.0.1:5000 in your browser.

## How the AI works
**Value score (0 to 100)**
```
score = 100 × (0.40 × rating/5
             + 0.25 × price score within its category (cheaper is higher)
             + 0.20 × review sentiment
             + 0.15 × discount vs MRP, capped at 40%)
```
**Sentiment analysis:** each review is scored by counting positive and negative words; a product's sentiment is the average across its reviews.

**Assistant:** extracts the budget (supports `40000`, `40k`, `1 lakh`), category and brand from your message, then ranks matches by TF-IDF cosine similarity combined with the value score. If scikit-learn is missing, it ranks by value score alone.

## API endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/products` | Search, filter and sort. Params: `q, category, brand, min_price, max_price, min_rating, sort` |
| POST | `/api/products` | Add a product (written to `products.json`) |
| GET | `/api/categories` | List categories |
| GET | `/api/compare?ids=1,2,3` | Compare products |
| POST | `/api/recommend` | Body: `{budget, categories, brands}` |
| POST | `/api/assistant` | Body: `{message}` |
| GET | `/api/price/<id>` | Price history and retailer prices |
| GET | `/api/reviews/<id>` | Reviews with sentiment |

Example: add a product
```bash
curl -X POST http://127.0.0.1:5000/api/products -H "Content-Type: application/json" \
  -d '{"name":"Pixel 8","brand":"Google","category":"Smartphones","price":52999,"mrp":75999,"rating":4.4,"features":["128GB","5G"]}'
```

## Important: sample data
The prices, MRPs, reviews, price history and retailer prices in this project are **sample demo data, not real or verified figures**. `price_history.json` is marked `"verified": false`, and the Price Analysis page shows a warning for that.

To use real data:
1. Edit the JSON files in `data/` (do not re-run `seed_data.py`, as it overwrites them).
2. Set `"verified": true` in `price_history.json` entries only for data you have confirmed.

Product images are emoji placeholders. To use real photos, save them in `static/images/` using the filename in each product's `image` field and show them in the `card()` function in `static/js/app.js`.

## Troubleshooting
- **Charts or styles missing:** the page loads Bootstrap, Chart.js and fonts from CDNs, so an internet connection is needed.
- **Empty product list:** run `python seed_data.py` first.
- **Wishlist reset:** LocalStorage is per browser and is cleared if you clear site data.

## Ideas for future work
Admin page for adding products, real product images, live price data, user accounts, and a trained sentiment model.
