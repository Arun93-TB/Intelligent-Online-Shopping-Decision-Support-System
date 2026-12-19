const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const ICON={Smartphones:['📱','bi-phone'],Laptops:['💻','bi-laptop'],Headphones:['🎧','bi-headphones'],Smartwatches:['⌚','bi-smartwatch']};
const money=n=>'₹'+Number(n).toLocaleString('en-IN');
const api=async(u,o)=>{const r=await fetch('/api'+u,o);return r.json()};
const post=(u,b)=>api(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
const load=k=>{try{return JSON.parse(localStorage.getItem(k))||[]}catch{return[]}};
let wish=load('wishlist'), cmp=load('compare'), charts={}, ALL=[], CATS=[];
const spin='<div class="loader"></div>';
const toast=m=>{$('#toastMsg').textContent=m;bootstrap.Toast.getOrCreateInstance($('#toast'),{delay:1800}).show()};
const stars=r=>'<span class="stars">'+'★'.repeat(Math.round(r))+'☆'.repeat(5-Math.round(r))+'</span> '+r;
const empty=(t,h)=>`<div class="empty glass"><h5>${t}</h5><p>${h}</p></div>`;

function card(p){const on=wish.includes(p.id),c=cmp.includes(p.id);return `<div class="col-sm-6 col-lg-4 col-xl-3"><div class="glass pcard">
<div class="pimg">${ICON[p.category][0]}${p.discount>0?`<span class="off">${p.discount}% off</span>`:''}</div>
<h6 class="mt-3 mb-0">${p.name}</h6><small class="text-white-50">${p.brand} · ${p.category}</small>
<div class="my-1">${stars(p.rating)}</div><div>${p.features.slice(0,3).map(f=>`<span class="tag">${f}</span>`).join('')}</div>
<div class="d-flex align-items-baseline gap-2 mt-2"><span class="price">${money(p.price)}</span><span class="mrp">${money(p.mrp)}</span></div>
<div class="small mb-2">Value score <span class="score">${p.value_score}</span>/100</div>
<div class="d-flex gap-2"><button class="icon-btn ${on?'on':''}" title="Wishlist" onclick="toggleWish(${p.id})"><i class="bi bi-heart${on?'-fill':''}"></i></button>
<button class="icon-btn ${c?'on':''}" style="${c?'color:#38bdf8':''}" title="Compare" onclick="toggleCmp(${p.id})"><i class="bi bi-bar-chart-steps"></i></button>
<button class="btn btn-sm btn-accent ms-auto" onclick="detail(${p.id})">Details</button></div></div></div>`}

function toggleWish(id){wish=wish.includes(id)?wish.filter(x=>x!==id):[...wish,id];localStorage.setItem('wishlist',JSON.stringify(wish));toast(wish.includes(id)?'Added to wishlist':'Removed from wishlist');refresh()}
function toggleCmp(id){cmp=cmp.includes(id)?cmp.filter(x=>x!==id):[...cmp,id];localStorage.setItem('compare',JSON.stringify(cmp));toast(cmp.includes(id)?'Added to comparison':'Removed from comparison');refresh()}
function refresh(){$('#wishBadge').textContent=wish.length;const b=$('#cmpBadge');b.textContent=cmp.length;b.classList.toggle('d-none',!cmp.length);route()}

async function detail(id){const p=ALL.find(x=>x.id===id),rv=await api('/reviews/'+id);
$('#detailBody').innerHTML=`<div class="modal-header border-0"><h5>${p.name}</h5><button class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
<div class="modal-body"><div class="row"><div class="col-md-4"><div class="pimg" style="height:160px">${ICON[p.category][0]}</div></div><div class="col-md-8">
<p>${p.brand} · ${p.category} · ${stars(p.rating)}</p><div>${p.features.map(f=>`<span class="tag">${f}</span>`).join('')}</div>
<p class="mt-2 mb-1"><span class="price">${money(p.price)}</span> <span class="mrp">${money(p.mrp)}</span></p>
<p>Value score <b class="score">${p.value_score}</b>/100 · Review sentiment <b>${p.sentiment}%</b> positive</p></div></div>
<h6 class="mt-3">Customer reviews</h6>${rv.map(r=>`<div class="small border-top border-secondary py-2">${r.text} <span class="tag">${r.sentiment>=60?'Positive':r.sentiment<=40?'Negative':'Neutral'}</span></div>`).join('')}</div>`;
bootstrap.Modal.getOrCreateInstance($('#detail')).show()}

function fill(el,list,msg){el.innerHTML=list.length?list.map(card).join(''):`<div class="col-12">${msg||empty('No products found','Try different filters or a broader search.')}</div>`}
async function init(){ALL=await api('/products');CATS=await api('/categories');
$('#homeCats').innerHTML=CATS.map(c=>`<div class="col-6 col-md-3"><div class="glass cat" onclick="goCat('${c.name}')"><i class="bi ${ICON[c.name][1]}"></i><h6 class="mt-2 mb-0">${c.name}</h6><small>${c.count} products</small></div></div>`).join('');
const brands=[...new Set(ALL.map(p=>p.brand))].sort();
$('#fCat').innerHTML+=CATS.map(c=>`<option>${c.name}</option>`).join('');$('#fBrand').innerHTML+=brands.map(b=>`<option>${b}</option>`).join('');
$('#rCats').innerHTML=CATS.map(c=>`<span class="chip" data-v="${c.name}">${c.name}</span>`).join('');
$('#rBrands').innerHTML=brands.map(b=>`<span class="chip" data-v="${b}">${b}</span>`).join('');
$$('.chip').forEach(c=>c.onclick=()=>c.classList.toggle('on'));
$('#pSel').innerHTML=ALL.map(p=>`<option value="${p.id}">${p.name} (${p.brand})</option>`).join('');
refresh()}
function goCat(c){$('#fCat').value=c;location.hash='search'}

async function search(){const q=new URLSearchParams({q:$('#fQ').value,category:$('#fCat').value,brand:$('#fBrand').value,min_price:$('#fMin').value,max_price:$('#fMax').value,min_rating:$('#fRate').value,sort:$('#fSort').value});
[...q.keys()].forEach(k=>!q.get(k)&&q.delete(k));$('#results').innerHTML=spin;fill($('#results'),await api('/products?'+q))}
['fQ','fCat','fBrand','fMin','fMax','fRate','fSort'].forEach(id=>document.getElementById(id).addEventListener('input',search));
$('#heroForm').onsubmit=e=>{e.preventDefault();$('#fQ').value=$('#heroQ').value;location.hash='search'};

function renderCmpChips(){$('#cmpChips').innerHTML=ALL.map(p=>`<span class="chip ${cmp.includes(p.id)?'on':''}" onclick="toggleCmp(${p.id})">${p.name}</span>`).join('')}
$('#cmpGo').onclick=async()=>{if(cmp.length<2)return toast('Select at least two products');$('#cmpOut').innerHTML=spin;
const d=await api('/compare?ids='+cmp.join(','));const P=d.products,mx=k=>Math.max(...P.map(p=>p[k])),mn=k=>Math.min(...P.map(p=>p[k]));
const row=(l,f,best)=>`<tr><th>${l}</th>${P.map(p=>`<td class="${best&&best(p)?'best':''}">${f(p)}</td>`).join('')}</tr>`;
$('#cmpOut').innerHTML=`<div class="glass p-3 mb-3"><i class="bi bi-trophy-fill text-warning"></i> Best value: <b>${P.find(p=>p.id===d.best_id).name}</b> · Cheapest: <b>${P.find(p=>p.id===d.cheapest).name}</b> · Top rated: <b>${P.find(p=>p.id===d.top_rated).name}</b></div>
<div class="table-responsive glass p-2"><table class="table align-middle"><thead><tr><th></th>${P.map(p=>`<th class="${p.id===d.best_id?'best-th':''}">${p.name}${p.id===d.best_id?' 🏆':''}</th>`).join('')}</tr></thead><tbody>
${row('Brand',p=>p.brand)}${row('Category',p=>p.category)}${row('Price',p=>money(p.price),p=>p.price===mn('price'))}${row('MRP',p=>money(p.mrp))}${row('Discount',p=>p.discount+'%',p=>p.discount===mx('discount'))}
${row('Rating',p=>stars(p.rating),p=>p.rating===mx('rating'))}${row('Sentiment',p=>p.sentiment+'% positive',p=>p.sentiment===mx('sentiment'))}${row('Value score',p=>p.value_score,p=>p.value_score===mx('value_score'))}
${row('Common specs',p=>d.common.map(f=>`<span class="tag">${f}</span>`).join('')||'—')}${row('Key differences',p=>d.unique[p.id].map(f=>`<span class="tag">${f}</span>`).join('')||'—')}</tbody></table></div>`};

$('#rGo').onclick=async()=>{const sel=id=>$$(id+' .chip.on').map(c=>c.dataset.v);$('#rOut').innerHTML=spin;
const r=await post('/recommend',{budget:$('#rBudget').value,categories:sel('#rCats'),brands:sel('#rBrands')});
$('#rOut').innerHTML=r.length?r.map((p,i)=>card(p).replace('<h6 class="mt-3 mb-0">',`<span class="tag">#${i+1} pick</span><h6 class="mt-1 mb-0">`).replace('<div class="d-flex gap-2">',`<ul class="small ps-3 mb-2">${p.reasons.map(x=>`<li>${x}</li>`).join('')}</ul><div class="d-flex gap-2">`)).join(''):`<div class="col-12">${empty('No matches','Raise your budget or remove a brand filter.')}</div>`};

const mk=(id,cfg)=>{charts[id]?.destroy();const g=Chart.defaults;g.color='#dfe3ff';g.borderColor='rgba(255,255,255,.12)';charts[id]=new Chart($('#'+id),cfg)};
async function priceView(){const id=$('#pSel').value,d=await api('/price/'+id);
$('#pNote').innerHTML=d.verified?'':'<div class="alert alert-warning py-2">Price history and retailer prices shown here are sample demo data, not verified. Replace data/price_history.json with verified data.</div>';
mk('chHist',{type:'line',data:{labels:d.history.map(h=>h.month),datasets:[{label:d.product.name,data:d.history.map(h=>h.price),borderColor:'#a78bfa',backgroundColor:'rgba(167,139,250,.25)',fill:true,tension:.35}]}});
const rt=Object.entries(d.retailers);mk('chRet',{type:'bar',data:{labels:rt.map(r=>r[0]),datasets:[{label:'Price (₹)',data:rt.map(r=>r[1]),backgroundColor:['#7c3aed','#38bdf8','#f472b6']}]}});
mk('chDisc',{type:'bar',data:{labels:ALL.map(p=>p.name),datasets:[{label:'Discount % vs MRP',data:ALL.map(p=>p.discount),backgroundColor:'#22c55e'}]}})}
$('#pSel').onchange=priceView;

$('#chatForm').onsubmit=async e=>{e.preventDefault();const m=$('#chatIn').value.trim();if(!m)return;$('#chatIn').value='';const c=$('#chat');
c.insertAdjacentHTML('beforeend',`<div class="msg user"></div>`);c.lastChild.textContent=m;c.insertAdjacentHTML('beforeend','<div class="msg bot" id="typing">Thinking…</div>');c.scrollTop=1e9;
const r=await post('/assistant',{message:m});$('#typing').remove();
c.insertAdjacentHTML('beforeend',`<div class="msg bot">${r.reply}<div class="row g-2 mt-1">${r.products.map(p=>`<div class="col-12"><div class="glass p-2 small d-flex justify-content-between"><span><b>${p.name}</b> · ${stars(p.rating)}</span><span>${money(p.price)} · <span class="score">${p.value_score}</span></span></div></div>`).join('')}</div></div>`);c.scrollTop=1e9};

function route(){const p=(location.hash||'#home').slice(1);const page=$('#p-'+p)?p:'home';
$$('.page').forEach(s=>s.classList.toggle('d-none',s.id!=='p-'+page));$$('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.p===page));
if(!ALL.length)return;
if(page==='home'){const by=k=>[...ALL].sort((a,b)=>b[k]-a[k]);fill($('#trending'),by('rating').slice(0,4));fill($('#deals'),by('discount').slice(0,4))}
if(page==='search')search();if(page==='compare')renderCmpChips();if(page==='price')priceView();
if(page==='wishlist')fill($('#wishOut'),ALL.filter(p=>wish.includes(p.id)),empty('Your wishlist is empty','Tap the heart on any product to save it here.'))}
window.addEventListener('hashchange',route);init();
