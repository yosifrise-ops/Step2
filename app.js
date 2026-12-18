import { stepApi } from './supabase/step-api.js';

'use strict';

let products = [
  {id:1,name:'کتانی ایر مکس فلو',brand:'NIKE',category:'ورزشی',price:4850000,oldPrice:5600000,rating:4.8,reviews:124,colors:['مشکی','سفید','قرمز'],swatches:['#171717','#f4f4ef','#cf4038'],sizes:[40,41,42,43,44],stock:12,badge:'پرفروش',image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85',description:'ترکیبی از راحتی، سبکی و طراحی جسورانه برای حرکت روزمره و تمرین.'},
  {id:2,name:'کتانی کلاسیک وِیو',brand:'ADIDAS',category:'روزمره',price:3290000,oldPrice:null,rating:4.6,reviews:86,colors:['سفید','مشکی'],swatches:['#f4f4ef','#171717'],sizes:[39,40,41,42,43],stock:8,badge:'جدید',image:'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=800&q=85',description:'یک انتخاب ساده و ماندگار با فرم کلاسیک و مناسب استفاده روزانه.'},
  {id:3,name:'رانینگ اسپید پرو',brand:'ASICS',category:'ورزشی',price:5790000,oldPrice:null,rating:4.9,reviews:57,colors:['مشکی','کرم'],swatches:['#171717','#c9b99b'],sizes:[40,41,42,43],stock:5,badge:'انتخاب ویژه',image:'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=85',description:'ساختار سبک و زیره منعطف برای دویدن و فعالیت‌های پرتحرک.'},
  {id:4,name:'اسنیکر استریت لاین',brand:'PUMA',category:'مردانه',price:2890000,oldPrice:3450000,rating:4.5,reviews:42,colors:['سفید','مشکی'],swatches:['#f4f4ef','#171717'],sizes:[39,40,41,42,43,44],stock:18,badge:'۱۵٪ تخفیف',image:'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=800&q=85',description:'استایلی شهری با جزئیات مینیمال و راحتی مناسب استفاده طولانی.'},
  {id:5,name:'کتانی لونا فِم',brand:'NEW BALANCE',category:'زنانه',price:4150000,oldPrice:null,rating:4.7,reviews:73,colors:['کرم','سفید'],swatches:['#c9b99b','#f4f4ef'],sizes:[36,37,38,39,40],stock:9,badge:'جدید',image:'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=85',description:'طراحی ظریف با رنگ‌های خنثی؛ همراهی راحت برای روزهای شلوغ.'},
  {id:6,name:'اسنیکر آرتیست',brand:'CONVERSE',category:'روزمره',price:2650000,oldPrice:null,rating:4.4,reviews:91,colors:['مشکی','سفید','قرمز'],swatches:['#171717','#f4f4ef','#cf4038'],sizes:[38,39,40,41,42,43],stock:21,badge:'محبوب',image:'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=800&q=85',description:'مدلی الهام‌گرفته از استایل خیابانی؛ ساده، کاربردی و همیشه قابل استفاده.'},
  {id:7,name:'کفش رانینگ اِلِیت',brand:'NIKE',category:'مردانه',price:6250000,oldPrice:7100000,rating:4.8,reviews:36,colors:['مشکی','قرمز'],swatches:['#171717','#cf4038'],sizes:[40,41,42,43,44],stock:4,badge:'تخفیف ویژه',image:'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=85',description:'برای تمرین‌های جدی‌تر؛ با طراحی پویا و ساختار پشتیبان پا.'},
  {id:8,name:'اسنیکر مینیمال اِرا',brand:'VANS',category:'زنانه',price:3150000,oldPrice:null,rating:4.6,reviews:29,colors:['سفید','کرم'],swatches:['#f4f4ef','#c9b99b'],sizes:[36,37,38,39,40],stock:11,badge:'',image:'https://images.unsplash.com/photo-1520256862855-398228c41684?auto=format&fit=crop&w=800&q=85',description:'فرم مینیمال و رنگ آرام برای ترکیب با استایل‌های متنوع.'},
  {id:9,name:'کتانی تراکشن',brand:'UNDER ARMOUR',category:'ورزشی',price:4490000,oldPrice:null,rating:4.7,reviews:64,colors:['مشکی','سفید'],swatches:['#171717','#f4f4ef'],sizes:[40,41,42,43,44],stock:7,badge:'',image:'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=85',description:'گزینه‌ای مقاوم برای تمرین و فعالیت روزانه با طراحی اسپرت.'},
  // Twenty additional, distinct preview-only catalog concepts (IDs 10–29).
  ...[
    ['آرک مینیمال','ARSAL ATELIER','روزمره',3690000,'#e7dfd2','photo-1542291026-7eec264c27ff'],
    ['مونولیت رانر','ARSAL FORM','ورزشی',5290000,'#292929','photo-1539185441755-769473a23570'],
    ['استودیو لو','ARSAL ATELIER','زنانه',3990000,'#d8c9b5','photo-1525966222134-fcfa99b8ae77'],
    ['کورت کلاسیک','ARSAL FORM','مردانه',3490000,'#f1eee8','photo-1552346154-21d32810aba3'],
    ['دِی‌لایت واک','ARSAL MOVE','روزمره',3190000,'#c7b9a5','photo-1495555961986-6d4c1ecb7be3'],
    ['اِیرو فریم','ARSAL MOVE','ورزشی',5590000,'#b7b7b2','photo-1552674605-db6ffd4facb5'],
    ['سافت لاین','ARSAL ATELIER','زنانه',4290000,'#e8d8c4','photo-1543163521-1bf539c55dd2'],
    ['اربن کورت','ARSAL FORM','مردانه',3790000,'#6d6a64','photo-1520256862855-398228c41684'],
    ['تِرِیل اِج','ARSAL MOVE','ورزشی',5890000,'#77796c','photo-1556906781-9a412961c28c'],
    ['وِیفِر لو','ARSAL ATELIER','زنانه',4090000,'#d9d0c2','photo-1514989940723-e8e51635b782'],
    ['کِیوس لِدِر','ARSAL ATELIER','روزمره',4590000,'#8a7562','photo-1542291026-7eec264c27ff'],
    ['نوا اسپرت','ARSAL MOVE','ورزشی',4990000,'#b9b8b2','photo-1539185441755-769473a23570'],
    ['فُرم ۰۱','ARSAL FORM','مردانه',3890000,'#d8d1c5','photo-1552346154-21d32810aba3'],
    ['اِسکِیپ لایت','ARSAL MOVE','روزمره',3390000,'#b7afa2','photo-1495555961986-6d4c1ecb7be3'],
    ['اِلیس فِم','ARSAL ATELIER','زنانه',4390000,'#e2d5c6','photo-1543163521-1bf539c55dd2'],
    ['پالس ران','ARSAL MOVE','ورزشی',5690000,'#555b59','photo-1552674605-db6ffd4facb5'],
    ['سیتی اِج','ARSAL FORM','مردانه',3590000,'#c8c0b5','photo-1520256862855-398228c41684'],
    ['کلاود واک','ARSAL MOVE','روزمره',3290000,'#e4ded4','photo-1514989940723-e8e51635b782'],
    ['آرک فِم','ARSAL ATELIER','زنانه',4190000,'#b8aa98','photo-1525966222134-fcfa99b8ae77'],
    ['اِندور پرو','ARSAL MOVE','ورزشی',6090000,'#41413d','photo-1556906781-9a412961c28c']
  ].map(([name,brand,category,price,swatch,photo],index)=>({
    id:index+10,name,brand,category,price,oldPrice:null,rating:0,reviews:0,
    colors:['کرم','مشکی'],swatches:[swatch,'#242321'],
    sizes:category==='زنانه'?[36,37,38,39,40]:[39,40,41,42,43,44],
    stock:5,badge:'',image:`https://images.unsplash.com/${photo}?auto=format&fit=crop&w=900&q=88`,
    description:'مدلی مفهومی از کالکشن نمایشی ARSAL؛ مشخصات و موجودی آن نمونه و صرفاً برای پیش‌نمایش طراحی است.'
  }))

 ];

// If Supabase is configured, the shared database becomes the source of truth for catalog data.
if (stepApi.ready) {
  try { products = await stepApi.catalog(); }
  catch (error) { console.error('دریافت کاتالوگ از سرور ناموفق بود:', error); products = []; }
}

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const money = n => new Intl.NumberFormat('fa-IR').format(n) + ' تومان';
const fa = n => new Intl.NumberFormat('fa-IR').format(n);
const normalize = value => String(value ?? '').toLocaleLowerCase('fa').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F\u0670]/g,'').trim();
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const safeImageUrl = value => { try { const url = new URL(String(value ?? ''), window.location.href); return ['https:','http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
document.addEventListener('error', event => {
  const image = event.target;
  if (image instanceof HTMLImageElement && image.dataset.fallbackApplied !== 'true') {
    image.dataset.fallbackApplied = 'true';
    image.classList.add('image-unavailable');
    image.src = 'image-fallback.svg';
  }
}, true);

function readStorage(key, fallback, validator) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null');
    return validator(parsed) ? parsed : fallback;
  } catch (error) {
    console.warn(`داده ذخیره‌شده ${key} قابل خواندن نبود و بازنشانی شد.`, error);
    return fallback;
  }
}
const validCart = value => Array.isArray(value) && value.every(x => x && Number.isInteger(x.id) && products.some(p=>p.id===x.id) && Number.isInteger(x.size) && typeof x.color==='string' && Number.isInteger(x.qty) && x.qty>0);
const validWishlist = value => Array.isArray(value) && value.every(id=>Number.isInteger(id)&&products.some(p=>p.id===id));
function loadCart() {
  let raw;
  try { raw = JSON.parse(localStorage.getItem('step_cart') || '[]'); }
  catch (error) { console.warn('سبد خرید ذخیره‌شده خراب بود و بازنشانی شد.', error); return []; }
  if (!Array.isArray(raw)) return [];
  // Migrate Phase 1 cart rows (which had no color field) without discarding them.
  const migrated = raw.map(row => {
    const product = products.find(p=>p.id===row?.id);
    if (!product || !Number.isInteger(row.size) || !Number.isInteger(row.qty) || row.qty<1) return null;
    return {id:row.id,size:row.size,color:product.colors.includes(row.color)?row.color:product.colors[0],qty:row.qty};
  }).filter(Boolean).filter(row=>{
    const product=products.find(p=>p.id===row.id);
    return product.sizes.includes(row.size) && product.colors.includes(row.color);
  });
  const normalized=[];
  for (const row of migrated) {
    const product=products.find(p=>p.id===row.id);
    const already=normalized.filter(x=>x.id===row.id).reduce((sum,x)=>sum+x.qty,0);
    const accepted=Math.min(row.qty,Math.max(0,product.stock-already));
    if(!accepted) continue;
    const same=normalized.find(x=>x.id===row.id&&x.size===row.size&&x.color===row.color);
    if(same) same.qty+=accepted; else normalized.push({...row,qty:accepted});
  }
  return normalized;
}
let cart = loadCart();
let wishlist = readStorage('step_wishlist', [], validWishlist);
let selectedProduct = null;
let selectedSize = null;
let selectedColor = null;
let checkoutIdempotencyKey = null;

function persist() {
  try {
    localStorage.setItem('step_cart', JSON.stringify(cart));
    localStorage.setItem('step_wishlist', JSON.stringify(wishlist));
  } catch (error) {
    console.error('ذخیره اطلاعات فروشگاه ناموفق بود:', error);
    toast('ذخیره اطلاعات در مرورگر ممکن نشد. فضای ذخیره‌سازی را بررسی کن.');
  }
  updateCounts();
}
function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(()=>el.classList.remove('show'), 2600);
}
function updateCounts() {
  const count = cart.reduce((sum,item)=>sum+item.qty,0);
  $('#cartCount').textContent = fa(count);
  $('#wishCount').textContent = fa(wishlist.length);
  $('#drawerCount').textContent = fa(count);
}
function totalProductQty(productId) { return cart.filter(item=>item.id===productId).reduce((sum,item)=>sum+item.qty,0); }
function totalVariantQty(productId,size,color) { return cart.filter(item=>item.id===productId&&item.size===size&&item.color===color).reduce((sum,item)=>sum+item.qty,0); }
function variantStock(product,size,color) { return product.variants?.find(v=>v.size_eu===size&&v.color===color)?.stock ?? product.stock; }
function discountPercent(product) {
  return product.oldPrice ? Math.round((1-product.price/product.oldPrice)*100) : 0;
}

function renderProducts() {
  const hasRatings = products.some(product => Number(product.rating) > 0 && Number(product.reviews) > 0);
  const ratingGroup = $('#ratingFilter')?.closest('.filter-group');
  if (ratingGroup) ratingGroup.hidden = !hasRatings;
  const ratingOption = $('#sortSelect option[value="rating"]');
  if (ratingOption) ratingOption.disabled = !hasRatings;
  if (!hasRatings && $('#sortSelect').value === 'rating') $('#sortSelect').value = 'featured';
  let list = [...products];
  const query = normalize($('#searchInput').value);
  if (query) list = list.filter(p=>normalize(`${p.name} ${p.brand} ${p.category}`).includes(query));
  const categories = $$('input[name="category"]:checked').map(x=>x.value);
  if (categories.length) list = list.filter(p=>categories.includes(p.category));
  const colors = $$('input[name="color"]:checked').map(x=>x.value);
  if (colors.length) list = list.filter(p=>colors.some(color=>p.colors.includes(color)));
  const minRaw = $('#minPrice').value;
  const maxRaw = $('#maxPrice').value;
  const min = minRaw === '' ? 0 : Number(minRaw)*1e6;
  const max = maxRaw === '' ? Infinity : Number(maxRaw)*1e6;
  const invalidRange = (minRaw!=='' && (!Number.isFinite(min)||min<0)) || (maxRaw!=='' && (!Number.isFinite(max)||max<0)) || min>max;
  $('#priceError')?.remove();
  if (invalidRange) {
    const error = document.createElement('small');
    error.id='priceError'; error.className='field-error'; error.textContent='بازه قیمت معتبر نیست؛ مقدار حداقل و حداکثر را بررسی کن.';
    $('.price-inputs')?.after(error);
    list = [];
  } else list = list.filter(p=>p.price>=min&&p.price<=max);
  if ($('#ratingFilter').checked) list = list.filter(p=>p.rating>=4);
  if ($('#saleFilter').checked) list = list.filter(p=>Boolean(p.oldPrice));
  const sort = $('#sortSelect').value;
  if (sort==='priceAsc') list.sort((a,b)=>a.price-b.price);
  if (sort==='priceDesc') list.sort((a,b)=>b.price-a.price);
  if (sort==='rating') list.sort((a,b)=>b.rating-a.rating);
  if (sort==='newest') list.sort((a,b)=>b.id-a.id);
  if (sort==='discount') list.sort((a,b)=>discountPercent(b)-discountPercent(a));

  $('#resultCount').textContent = `${fa(list.length)} محصول از ${fa(products.length)} محصول`;
  $('#productGrid').innerHTML = list.map(p=>`
    <article class="product-card">
      <div class="product-image" data-open="${p.id}" role="button" tabindex="0" aria-label="مشاهده ${escapeHtml(p.name)}">
        <img src="${escapeHtml(safeImageUrl(p.image) || "image-fallback.svg")}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" data-product-image>
        ${p.badge?`<span class="product-badge">${escapeHtml(p.badge)}</span>`:''}
        ${p.oldPrice?`<span class="discount-badge">${fa(discountPercent(p))}٪</span>`:''}
        <button class="wish-btn ${wishlist.includes(p.id)?'active':''}" data-wish="${p.id}" aria-label="${wishlist.includes(p.id)?'حذف از':'افزودن به'} علاقه‌مندی‌ها" aria-pressed="${wishlist.includes(p.id)}">${wishlist.includes(p.id)?'♥':'♡'}</button>
      </div>
      <div class="product-info"><div class="product-brand">${escapeHtml(p.brand)}</div><div class="product-name" data-open="${p.id}" role="button" tabindex="0">${escapeHtml(p.name)}</div>
        <div class="product-bottom"><div class="price">${money(p.price)} ${p.oldPrice?`<span class="old-price">${money(p.oldPrice)}</span>`:''}</div><span class="rating">${p.rating?`★ ${p.rating}`:'بدون امتیاز'}</span></div>
        <div class="product-colors" aria-label="رنگ‌های موجود">${p.swatches.map((color,i)=>`<i title="${escapeHtml(p.colors[i])}" style="background:${escapeHtml(color)}"></i>`).join('')}</div>
      </div><button class="quick-add" data-open="${p.id}">مشاهده و انتخاب سایز <span>←</span></button>
    </article>`).join('');
  $('#emptyState').hidden = list.length>0;
  $('#productGrid').style.display = list.length?'grid':'none';
  const active = categories.length+colors.length+($('#ratingFilter').checked?1:0)+($('#saleFilter').checked?1:0)+(query?1:0)+(minRaw?1:0)+(maxRaw?1:0);
  $('#filterCount').textContent = active?`(${fa(active)})`:'';
  $('#activeChips').textContent = active?'فیلتر فعال است':'';
}

function openProduct(id) {
  selectedProduct = products.find(p=>p.id===id);
  if (!selectedProduct) return;
  selectedSize = null;
  selectedColor = selectedProduct.colors[0] || null;
  const p = selectedProduct;
  $('#modalContent').innerHTML = `
    <img class="modal-product-image" src="${escapeHtml(safeImageUrl(p.image) || "image-fallback.svg")}" alt="${escapeHtml(p.name)}" decoding="async">
    <div class="modal-product-info"><div class="product-brand">${escapeHtml(p.brand)} · ${escapeHtml(p.category)}</div><h2>${escapeHtml(p.name)}</h2>
      <div class="rating">★ ${p.rating?`${p.rating} <span style="color:#92998d">(${fa(p.reviews)} دیدگاه)</span>`:'بدون امتیاز ثبت‌شده'}</div>
      <div class="modal-price">${money(p.price)}</div><p>${escapeHtml(p.description)}</p>
      <b class="selector-label">انتخاب رنگ</b><div class="variant-options">${p.colors.map((color,i)=>`<button type="button" data-color="${escapeHtml(color)}" class="variant-option ${i===0?'selected':''}" aria-pressed="${i===0}"><i style="background:${p.swatches[i]}"></i>${escapeHtml(color)}</button>`).join('')}</div>
      <b class="selector-label">انتخاب سایز (EU)</b><div class="size-options">${p.sizes.map(size=>`<button type="button" data-size="${size}" aria-pressed="false" ${variantStock(p,size,selectedColor)<1?'disabled':''}>${fa(size)}</button>`).join('')}</div>
      <p>موجودی کل: ${fa(Math.max(0,p.stock-totalProductQty(p.id)))} عدد</p>
      <button class="btn btn-dark full" id="modalAdd">افزودن به سبد خرید <span>←</span></button>
      <button class="text-link" style="margin-top:16px;border:0;background:none" id="modalWish">♡ ${wishlist.includes(p.id)?'حذف از':'افزودن به'} علاقه‌مندی‌ها</button>
    </div>`;
  $('#productModal').classList.add('show');
  $('#overlay').classList.add('show');
  $('#productModal').setAttribute('aria-hidden','false');
  $('#productModal .modal-close').focus();
}

function addToCart(product,size,color) {
  if (!product || !size || !product.sizes.includes(size)) { toast('لطفاً یک سایز معتبر انتخاب کن.'); return false; }
  if (!color || !product.colors.includes(color)) { toast('لطفاً رنگ محصول را انتخاب کن.'); return false; }
  const existing = cart.find(item=>item.id===product.id&&item.size===size&&item.color===color);
  const available=variantStock(product,size,color); if (totalVariantQty(product.id,size,color)>=available) { toast('این سایز و رنگ موجود نیست یا موجودی آن کافی نیست.'); return false; }
  if (existing) existing.qty += 1;
  else cart.push({id:product.id,size,color,qty:1});
  persist(); renderCart(); toast('محصول به سبد خرید اضافه شد.'); return true;
}

function renderCart() {
  cart = cart.filter(item=>products.some(p=>p.id===item.id)&&item.qty>0);
  if (!cart.length) {
    $('#cartItems').innerHTML='<div class="empty-cart">سبد خریدت هنوز خالی است.<br>وقت انتخاب یک قدم تازه رسیده!</div>';
  } else {
    $('#cartItems').innerHTML = cart.map(item=>{
      const p=products.find(product=>product.id===item.id);
      return `<div class="cart-item"><img src="${escapeHtml(safeImageUrl(p.image) || "image-fallback.svg")}" alt="${escapeHtml(p.name)}" loading="lazy"><div><h4>${escapeHtml(p.name)}</h4><p>سایز ${fa(item.size)} · رنگ ${escapeHtml(item.color)} · ${money(p.price)}</p><div class="qty-control"><button type="button" data-qty="${item.id}|${item.size}|${item.color}" data-delta="-1" aria-label="کاهش تعداد">−</button><span>${fa(item.qty)}</span><button type="button" data-qty="${item.id}|${item.size}|${item.color}" data-delta="1" aria-label="افزایش تعداد" ${totalVariantQty(item.id,item.size,item.color)>=variantStock(p,item.size,item.color)?'disabled':''}>+</button></div></div><button type="button" class="remove-item" data-remove="${item.id}|${item.size}|${item.color}" aria-label="حذف محصول">×</button></div>`;
    }).join('');
  }
  const total=cart.reduce((sum,item)=>sum+products.find(p=>p.id===item.id).price*item.qty,0);
  $('#cartTotal').textContent=money(total);
  updateCounts();
}
function renderWishlist() {
  const items=products.filter(p=>wishlist.includes(p.id));
  $('#wishItems').innerHTML=items.length?items.map(p=>`<div class="wish-item"><img src="${escapeHtml(safeImageUrl(p.image) || "image-fallback.svg")}" alt="${escapeHtml(p.name)}" loading="lazy"><div><h4>${escapeHtml(p.name)}</h4><p>${money(p.price)}</p><button class="text-link" data-open="${p.id}">مشاهده محصول ←</button></div><button class="remove-item" data-wish="${p.id}" aria-label="حذف از علاقه‌مندی‌ها">×</button></div>`).join(''):'<div class="empty-cart">هنوز محصولی ذخیره نکرده‌ای.</div>';
}
function showDrawer(id) { closeAll(false); $('#overlay').classList.add('show'); $(id).classList.add('open'); }
function closeAll(focus=true) {
  $('#overlay').classList.remove('show');
  $$('.drawer').forEach(el=>el.classList.remove('open'));
  $$('.modal-wrap').forEach(el=>{el.classList.remove('show');el.setAttribute('aria-hidden','true')});
  if(focus) $('#cartToggle').focus({preventScroll:true});
}
function resetFilters() {
  $$('.filters input[type="checkbox"]').forEach(input=>input.checked=false);
  $('#minPrice').value=''; $('#maxPrice').value=''; $('#searchInput').value='';
  renderProducts();
}

$('#productGrid').addEventListener('click',event=>{
  const wishButton=event.target.closest('[data-wish]');
  if(wishButton){const id=Number(wishButton.dataset.wish);wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];persist();renderProducts();renderWishlist();toast(wishlist.includes(id)?'به علاقه‌مندی‌ها اضافه شد.':'از علاقه‌مندی‌ها حذف شد.');return;}
  const openButton=event.target.closest('[data-open]'); if(openButton) openProduct(Number(openButton.dataset.open));
});
$('#productGrid').addEventListener('keydown',event=>{if((event.key==='Enter'||event.key===' ')&&event.target.matches('[data-open][role="button"]')){event.preventDefault();openProduct(Number(event.target.dataset.open));}});
$('#modalContent').addEventListener('click',event=>{
  const sizeButton=event.target.closest('[data-size]');
  if(sizeButton){selectedSize=Number(sizeButton.dataset.size);$$('.size-options button').forEach(button=>{const active=button===sizeButton;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});}
  const colorButton=event.target.closest('[data-color]');
  if(colorButton){selectedColor=colorButton.dataset.color;$$('.variant-options button').forEach(button=>{const active=button===colorButton;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});$$('.size-options button').forEach(button=>{const size=Number(button.dataset.size);button.disabled=variantStock(selectedProduct,size,selectedColor)<1;if(button.disabled&&Number(button.dataset.size)===selectedSize)selectedSize=null;});}
  if(event.target.closest('#modalAdd')&&selectedProduct){if(addToCart(selectedProduct,selectedSize,selectedColor))closeAll();}
  if(event.target.closest('#modalWish')&&selectedProduct){const id=selectedProduct.id;wishlist=wishlist.includes(id)?wishlist.filter(x=>x!==id):[...wishlist,id];persist();renderProducts();renderWishlist();$('#modalWish').textContent=wishlist.includes(id)?'♥ حذف از علاقه‌مندی‌ها':'♡ افزودن به علاقه‌مندی‌ها';toast('علاقه‌مندی‌ها به‌روزرسانی شد.');}
});
$('#cartItems').addEventListener('click',event=>{
  const qtyButton=event.target.closest('[data-qty]');
  if(qtyButton){const [id,size,color]=qtyButton.dataset.qty.split('|');const item=cart.find(x=>x.id===Number(id)&&x.size===Number(size)&&x.color===color);const product=products.find(x=>x.id===Number(id));if(!item||!product)return;const next=item.qty+Number(qtyButton.dataset.delta);if(next<1){cart=cart.filter(x=>x!==item);}else if(next<=variantStock(product,item.size,item.color)){item.qty=next;}else{toast('بیشتر از موجودی قابل سفارش نیست.');return;}persist();renderCart();return;}
  const removeButton=event.target.closest('[data-remove]');
  if(removeButton){const [id,size,color]=removeButton.dataset.remove.split('|');cart=cart.filter(x=>!(x.id===Number(id)&&x.size===Number(size)&&x.color===color));persist();renderCart();}
});
$('#wishItems').addEventListener('click',event=>{const wish=event.target.closest('[data-wish]');if(wish){const id=Number(wish.dataset.wish);wishlist=wishlist.filter(x=>x!==id);persist();renderWishlist();renderProducts();}const open=event.target.closest('[data-open]');if(open)openProduct(Number(open.dataset.open));});

$('#cartToggle').onclick=()=>{renderCart();showDrawer('#cartDrawer');};
$('#wishlistToggle').onclick=()=>{renderWishlist();showDrawer('#wishDrawer');};
$('#overlay').onclick=()=>closeAll();
$$('[data-close]').forEach(button=>button.onclick=()=>closeAll());
$('#searchToggle').onclick=()=>{$('#shop').scrollIntoView({behavior:'smooth'});setTimeout(()=>$('#searchInput').focus(),250);};
$('#searchInput').addEventListener('input',renderProducts);
$('#clearSearch').onclick=()=>{$('#searchInput').value='';renderProducts();$('#searchInput').focus();};
$('#sortSelect').onchange=renderProducts;
$$('.filters input').forEach(input=>input.addEventListener('change',renderProducts));
$('#minPrice').oninput=renderProducts; $('#maxPrice').oninput=renderProducts;
$('#clearFilters').onclick=resetFilters; $('#emptyReset').onclick=resetFilters;
$('#filterToggle').onclick=()=>$('#filtersPanel').classList.toggle('open');
$$('[data-category]').forEach(element=>element.addEventListener('click',()=>{const category=element.dataset.category;resetFilters();if(category!=='همه'){const checkbox=$$('[name="category"]').find(input=>input.value===category);if(checkbox)checkbox.checked=true;else $('#searchInput').value=category;}renderProducts();$('#shop').scrollIntoView({behavior:'smooth'});$('#mainNav').classList.remove('open');}));
$('#mobileMenu').onclick=()=>{const nav=$('#mainNav');nav.classList.toggle('open');$('#mobileMenu').setAttribute('aria-expanded',String(nav.classList.contains('open')));};
let authMode='signup';
let authStep='credentials';
let pendingSignupEmail='';
const setAuthStatus=(message,isError=false)=>{const el=$('#authStatus');el.textContent=message;el.style.color=isError?'#b23b35':'';};
const showAccountModal=()=>{$('#accountModal').classList.add('show');$('#overlay').classList.add('show');$('#accountModal').setAttribute('aria-hidden','false');};
const setAuthMode=(mode)=>{
 authMode=mode;authStep='credentials';pendingSignupEmail='';$('#authEmail').readOnly=false;$('#emailOtp').value='';$('#otpWrap').hidden=true;$('#passwordWrap').hidden=false;$('#signupNameWrap').hidden=mode!=='signup';
 $('#authTitle').textContent=mode==='signup'?'ساخت حساب کاربری':'ورود به حساب کاربری';
 $('#authIntro').textContent=mode==='signup'?'به خانواده ARSAL بپیوند؛ حساب خودت را بساز و خریدهایت را مدیریت کن.':'برای ادامه خرید و مشاهده سفارش‌ها وارد حساب خودت شو.';
 $('#authSubmit').textContent=mode==='signup'?'ساخت حساب و ارسال کد':'ورود به حساب';
 $('#authModeToggle').textContent=mode==='signup'?'قبلاً حساب داری؟ ورود':'حساب نداری؟ ثبت‌نام کن';
 $('#authPassword').autocomplete=mode==='signup'?'new-password':'current-password';
 setAuthStatus(mode==='signup'?'برای ساخت حساب، ایمیل معتبر و رمز عبور وارد کن.':'ایمیل و رمز عبور حساب خودت را وارد کن.');
};
$('#authModeToggle').onclick=()=>setAuthMode(authMode==='signup'?'login':'signup');
$('#loginForm').onsubmit=async event=>{
 event.preventDefault();
 if(!stepApi.ready){setAuthStatus('اتصال سرویس حساب کاربری آماده نیست؛ تنظیمات Supabase را بررسی کنید.',true);return;}
 const email=$('#authEmail').value.trim().toLowerCase();
 const submit=$('#authSubmit');submit.disabled=true;
 try{
  if(authStep==='otp'){
   const token=$('#emailOtp').value.trim();
   if(!/^\d{6,8}$/.test(token)){setAuthStatus('کد تأیید باید ۶ تا ۸ رقم باشد.',true);return;}
   setAuthStatus('در حال بررسی کد تأیید…');
   await stepApi.verifyEmailOtp({email:pendingSignupEmail,token});
   authStep='credentials';closeAll();toast('ایمیل تأیید شد؛ به ARSAL خوش آمدی.');setAuthStatus('ایمیل با موفقیت تأیید شد.');return;
  }
  const password=$('#authPassword').value;
  if(password.length<8){setAuthStatus('رمز عبور باید حداقل ۸ کاراکتر باشد.',true);return;}
  if(authMode==='signup'){
   const fullName=$('#signupName').value.trim();
   if(fullName.length<2){setAuthStatus('نام و نام خانوادگی را کامل وارد کن.',true);return;}
   setAuthStatus('در حال ساخت حساب و درخواست ارسال ایمیل…');
   const data=await stepApi.signUp({email,password,fullName});
   if(data.session){closeAll();toast('ثبت‌نام و ورود با موفقیت انجام شد.');}
   else{
    pendingSignupEmail=email;authStep='otp';$('#otpWrap').hidden=false;$('#passwordWrap').hidden=true;$('#signupNameWrap').hidden=true;$('#authEmail').readOnly=true;
    $('#authTitle').textContent='تأیید ایمیل';$('#authIntro').textContent=`کد تأیید را در ایمیل ${email} جست‌وجو کن.`;submit.textContent='تأیید و فعال‌سازی حساب';
    setAuthStatus('درخواست ثبت‌نام پذیرفته شد. اگر قالب ایمیل Supabase روی کد یک‌بارمصرف تنظیم شده باشد، کد را وارد کن؛ در غیر این صورت لینک تأیید ایمیل را باز کن.');$('#emailOtp').focus();
   }
  }else{
   setAuthStatus('در حال ورود امن…');await stepApi.signIn({email,password});closeAll();toast('ورود موفق بود؛ به ARSAL خوش آمدی.');
  }
 }catch(error){
  const message=error?.message||'خطای نامشخص';
  const friendly=message.includes('Invalid login credentials')?'ایمیل یا رمز عبور صحیح نیست.':message.includes('User already registered')?'این ایمیل قبلاً ثبت‌نام کرده است؛ از بخش ورود استفاده کن.':message.includes('Email not confirmed')?'ایمیل هنوز تأیید نشده است؛ صندوق ایمیل و Spam را بررسی کن.':message.includes('rate limit')?'تعداد درخواست‌ها زیاد است؛ کمی بعد دوباره تلاش کن.':message;
  setAuthStatus(`انجام عملیات ناموفق بود: ${friendly}`,true);
 }finally{submit.disabled=false;}
};
$('#resendOtp').onclick=async()=>{
 if(!pendingSignupEmail||!stepApi.ready)return;
 const button=$('#resendOtp');button.disabled=true;setAuthStatus('در حال درخواست ارسال مجدد…');
 try{await stepApi.resendSignupOtp({email:pendingSignupEmail});setAuthStatus('درخواست ارسال مجدد ثبت شد. صندوق ورودی و Spam را بررسی کن.');}
 catch(error){setAuthStatus(`ارسال مجدد انجام نشد: ${error.message}`,true);}
 finally{button.disabled=false;}
};
$('#accountBtn').onclick=async()=>{
 if(stepApi.ready){try{const session=await stepApi.session();if(session){if(confirm(`وارد شده‌ای: ${session.user.email}\nبرای خروج OK را بزن.`)){await stepApi.signOut();toast('از حساب خارج شدی.');}return;}}catch(error){console.warn(error);}}
 $('#authEmail').readOnly=false;setAuthMode('signup');showAccountModal();$('#authEmail').focus();
};
$('#footerAccountLink')?.addEventListener('click',event=>{event.preventDefault();$('#authEmail').readOnly=false;setAuthMode('signup');showAccountModal();$('#authEmail').focus();});
stepApi.onAuthChange(session=>{if(session){setAuthStatus(`وارد شده‌اید: ${session.user.email}`);if($('#accountModal').classList.contains('show')){closeAll();toast('حساب کاربری با موفقیت تأیید شد.');}}});
$('#checkoutBtn').onclick=async()=>{
 if(!cart.length){toast('سبد خرید خالی است.');return;}
 if(!stepApi.ready){toast('اتصال بک‌اند هنوز پیکربندی نشده است.');return;}
 const session=await stepApi.session();if(!session){toast('برای ثبت سفارش ابتدا وارد حساب کاربری شو.');$('#accountBtn').click();return;}
 closeAll(false);const total=cart.reduce((sum,item)=>sum+products.find(p=>p.id===item.id).price*item.qty,0);
 $('#checkoutSummary').textContent=`جمع محصولات: ${money(total)} · هزینه ارسال در سرور محاسبه می‌شود.`;
 $('#checkoutModal').classList.add('show');$('#checkoutModal').setAttribute('aria-hidden','false');$('#overlay').classList.add('show');
};
$('#checkoutForm').onsubmit=async event=>{
 event.preventDefault();if(!cart.length){toast('سبد خرید خالی است.');closeAll();return;}
 if(!stepApi.ready){toast('اتصال بک‌اند پیکربندی نشده است.');return;}
 const data=Object.fromEntries(new FormData(event.target));
 if(!/^09[0-9]{9}$/.test(data.phone)||!/^\d{10}$/.test(data.postal_code)){toast('شماره موبایل یا کد پستی معتبر نیست.');return;}
 const submit=event.submitter; if(submit)submit.disabled=true;
 try{
   const items=cart.map(item=>{const product=products.find(p=>p.id===item.id);const variant=product?.variants?.find(v=>v.size_eu===item.size&&v.color===item.color);if(!variant)throw new Error('VARIANT_NOT_FOUND');return {variantId:variant.id,quantity:item.qty};});
   const address=await stepApi.saveAddress({recipient_name:data.name.trim(),phone:data.phone,province:data.province.trim(),city:data.city.trim(),postal_code:data.postal_code,address_line:data.address.trim(),is_default:false});
   const order=await stepApi.createOrder({addressId:address.id,items,shippingMethod:data.shipping,idempotencyKey:checkoutIdempotencyKey || undefined});
   cart=[];persist();renderCart();event.target.reset();closeAll();checkoutIdempotencyKey=null;
   toast(`سفارش ${fa(order.order_number)} ثبت شد؛ پرداخت آنلاین هنوز فعال نیست.`);
   // Order email is intentionally disabled for the current demo release.
 }catch(error){console.error(error);toast(error.message==='INSUFFICIENT_STOCK'?'موجودی یکی از سایزها کافی نیست.':`ثبت سفارش ناموفق بود: ${error.message}`);}
 finally{if(submit)submit.disabled=false;}
};
$('#joinClub').onclick=event=>{event.preventDefault();const feedback=$('#feedback');feedback?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});$('#feedback-react-root input')?.focus({preventScroll:true});};
// Newsletter signup is intentionally omitted from the current storefront release.

document.addEventListener('keydown',event=>{if(event.key==='Escape')closeAll();});

// Keep stale or malformed browser data from breaking the storefront.
cart=cart.filter(item=>{const product=products.find(p=>p.id===item.id);return product&&product.sizes.includes(item.size)&&product.colors.includes(item.color)&&item.qty<=variantStock(product,item.size,item.color);});
persist(); renderProducts(); renderCart(); renderWishlist();


// A permanent back control: return in browser history when available, otherwise return to the storefront top.
const stepBackButton = $('#stepBackButton');
stepBackButton?.addEventListener('click', () => {
  if (window.history.length > 1 && document.referrer && new URL(document.referrer).origin === window.location.origin) {
    window.history.back();
    return;
  }
  closeAll(false);
  $('#mainNav')?.classList.remove('open');
  window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});
