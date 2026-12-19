"""Creates the JSON data files. NOTE: prices, reviews and price history are SAMPLE/DEMO data.
Replace them with verified data before real use (price_history.json has "verified": false)."""
import json, os
D = os.path.join(os.path.dirname(__file__), "data"); os.makedirs(D, exist_ok=True)
# name, brand, category, price, mrp, rating, features
P = [
("iPhone 15","Apple","Smartphones",64900,79900,4.6,["128GB","5G","OLED Display","48MP Camera"]),
("Galaxy S24","Samsung","Smartphones",62999,79999,4.5,["256GB","5G","AMOLED 120Hz","50MP Camera"]),
("OnePlus 12R","OnePlus","Smartphones",39999,42999,4.4,["256GB","5G","AMOLED 120Hz","5500mAh Battery"]),
("Redmi Note 13 Pro","Xiaomi","Smartphones",23999,28999,4.2,["128GB","5G","AMOLED 120Hz","200MP Camera"]),
("MacBook Air M2","Apple","Laptops",94900,114900,4.7,["8GB RAM","256GB SSD","13.6in Display","18h Battery"]),
("Dell XPS 13","Dell","Laptops",98000,119000,4.3,["16GB RAM","512GB SSD","13.4in Display","12h Battery"]),
("HP Pavilion 15","HP","Laptops",56990,68990,4.1,["16GB RAM","512GB SSD","15.6in Display","8h Battery"]),
("Sony WH-1000XM5","Sony","Headphones",29990,34990,4.7,["Noise Cancelling","30h Battery","Bluetooth 5.2"]),
("Bose QC 45","Bose","Headphones",26900,32900,4.5,["Noise Cancelling","24h Battery","Bluetooth 5.1"]),
("boAt Rockerz 450","boAt","Headphones",1499,3990,4.0,["15h Battery","Bluetooth 5.0","40mm Drivers"]),
("Apple Watch SE","Apple","Smartwatches",29900,32900,4.5,["GPS","Retina Display","Heart Rate","18h Battery"]),
("Galaxy Watch 6","Samsung","Smartwatches",24999,32999,4.3,["GPS","AMOLED Display","Heart Rate","40h Battery"]),
]
IMG = {"Smartphones":"phone","Laptops":"laptop","Headphones":"headphones","Smartwatches":"watch"}
products = [dict(id=i+1,name=n,brand=b,category=c,price=p,mrp=m,rating=r,image=n.lower().replace(" ","")+".jpg",features=f) for i,(n,b,c,p,m,r,f) in enumerate(P)]
categories = [dict(id=i+1,name=c,icon=IMG[c],count=sum(x["category"]==c for x in products)) for i,c in enumerate(IMG)]
POS = ["Excellent performance and great value for money.","Build quality is superb, very happy with it.","Battery life is amazing and the display is beautiful."]
NEG = ["A bit expensive and the charger is not included.","Good overall but heating issue during heavy use."]
reviews = []
for p in products:
    for k in range(3):
        reviews.append(dict(product_id=p["id"],user=f"Customer {k+1}",text=POS[(p["id"]+k)%3] if p["rating"]>=4.3 or k<2 else NEG[k%2]))
    if p["rating"]<4.3: reviews.append(dict(product_id=p["id"],user="Customer 4",text=NEG[p["id"]%2]))
mult = [1.12,1.10,1.07,1.04,1.02,1.0]; months = ["Jul","Aug","Sep","Oct","Nov","Dec"]
history = {str(p["id"]):dict(verified=False,note="Sample demo data",
  history=[dict(month=m,price=round(p["price"]*x)) for m,x in zip(months,mult)],
  retailers={"Amazon":p["price"],"Flipkart":round(p["price"]*1.02),"Croma":round(p["price"]*1.04)}) for p in products}
for n,d in [("products",products),("categories",categories),("reviews",reviews),("price_history",history)]:
    with open(os.path.join(D,n+".json"),"w",encoding="utf-8") as f: json.dump(d,f,indent=2,ensure_ascii=False)
print("JSON files created in", D)
