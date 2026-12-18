import { supabase, backendReady } from './supabase/client.js';
const $ = (s) => document.querySelector(s);
const loginView=$('#adminLogin'), dashboard=$('#adminDashboard');
const msg=(selector,value)=>{const el=$(selector);if(el)el.textContent=value;};
const fa=value=>new Intl.NumberFormat('fa-IR').format(value??0);
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(value){const el=$('#adminToast');el.textContent=value;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2800);}
function showLogin(value=''){loginView.hidden=false;dashboard.hidden=true;$('#adminLogout').hidden=true;msg('#adminLoginMessage',value);}
function showDashboard(profile){loginView.hidden=true;dashboard.hidden=false;$('#adminLogout').hidden=false;msg('#adminIdentity',`حساب: ${profile.full_name||profile.id} · نقش: ${profile.role}`);}
async function requireStaff(){
 if(!backendReady){showLogin('ابتدا آدرس پروژه و کلید عمومی Supabase را در supabase/config.js قرار دهید.');return;}
 const {data:{session}}=await supabase.auth.getSession();if(!session){showLogin('برای ادامه وارد حساب مدیریتی شوید.');return;}
 const {data:profile,error}=await supabase.from('profiles').select('id,full_name,role').eq('id',session.user.id).single();
 if(error||!profile||!['admin','manager','product_manager','support'].includes(profile.role)){await supabase.auth.signOut();showLogin('این حساب مجوز ورود به پنل مدیریت را ندارد.');return;}
 window.stepAdminRole=profile.role;showDashboard(profile);await loadDashboard();
}
async function loadDashboard(){
 const [products,orders,pending]=await Promise.all([
  supabase.from('products').select('id',{count:'exact',head:true}),
  supabase.from('orders').select('id',{count:'exact',head:true}),
  supabase.from('orders').select('id',{count:'exact',head:true}).eq('status','pending')
 ]);
 if(products.error||orders.error||pending.error){toast('دریافت آمار ناموفق بود؛ مجوزها و اتصال را بررسی کنید.');return;}
 msg('#statProducts',fa(products.count));msg('#statOrders',fa(orders.count));msg('#statPending',fa(pending.count));
 await loadCategories();await loadOrders();
}
async function loadCategories(){const {data,error}=await supabase.from('categories').select('id,name').eq('active',true).order('name');if(error)return;$('#categorySelect').innerHTML='<option value="">بدون دسته‌بندی</option>'+data.map(x=>`<option value="${x.id}">${escapeHtml(x.name)}</option>`).join('');}
async function loadOrders(){
 const body=$('#ordersTable');body.innerHTML='<tr><td colspan="6">در حال دریافت…</td></tr>';
 const {data,error}=await supabase.from('orders').select('id,order_number,created_at,total_irr,status,payment_status').order('created_at',{ascending:false}).limit(30);
 if(error){body.innerHTML='<tr><td colspan="6">خطا در دریافت سفارش‌ها</td></tr>';return;}
 if(!data.length){body.innerHTML='<tr><td colspan="6">هنوز سفارشی ثبت نشده است.</td></tr>';return;}
 const labels={pending:'در انتظار',paid:'پرداخت‌شده',processing:'در حال آماده‌سازی',shipped:'ارسال‌شده',delivered:'تحویل‌شده',cancelled:'لغوشده',refunded:'مرجوع/بازپرداخت'};
 body.innerHTML=data.map(o=>`<tr><td>${fa(o.order_number)}</td><td>${new Date(o.created_at).toLocaleDateString('fa-IR')}</td><td>${fa(o.total_irr)}</td><td>${labels[o.status]||escapeHtml(o.status)}</td><td>${escapeHtml(o.payment_status)}</td><td>${['admin','manager','support'].includes(window.stepAdminRole)?`<select class="status-select" data-order-status="${o.id}"><option value="">بدون تغییر</option><option value="processing">آماده‌سازی</option><option value="shipped">ارسال شد</option><option value="delivered">تحویل شد</option><option value="cancelled">لغو سفارش</option></select>`:'—'}</td></tr>`).join('');
}
$('#adminLoginForm').addEventListener('submit',async e=>{e.preventDefault();if(!backendReady){showLogin('پیکربندی Supabase انجام نشده است.');return;}const email=$('#adminEmail').value.trim(),password=$('#adminPassword').value;const {error}=await supabase.auth.signInWithPassword({email,password});if(error){showLogin('ورود ناموفق بود؛ ایمیل و رمز عبور را بررسی کنید.');return;}await requireStaff();});
$('#adminLogout').addEventListener('click',async()=>{await supabase.auth.signOut();showLogin('از حساب خارج شدید.');});
$('#refreshOrders').addEventListener('click',loadOrders);
$('#ordersTable').addEventListener('change',async e=>{const select=e.target.closest('[data-order-status]');if(!select||!select.value)return;select.disabled=true;const {error}=await supabase.rpc('set_order_status',{p_order_id:select.dataset.orderStatus,p_status:select.value});if(error){toast(`تغییر وضعیت ناموفق بود: ${error.message}`);select.disabled=false;select.value='';return;}toast('وضعیت سفارش به‌روزرسانی شد.');await loadDashboard();});
$('#productForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);const name=String(f.get('name')||'').trim();
 const sizes=[...new Set(String(f.get('sizes')||'').split(/[,،]/).map(x=>Number(x.trim())).filter(x=>Number.isInteger(x)&&x>=20&&x<=55))];
 const colors=[...new Set(String(f.get('colors')||'').split(/[,،]/).map(x=>x.trim()).filter(Boolean))];
 const priceToman=Number(f.get('price')),compareToman=f.get('compare')?Number(f.get('compare')):null,stock=Number(f.get('stock'));
 const maxToman=Math.floor(Number.MAX_SAFE_INTEGER/10);
 if(!name||!sizes.length||!colors.length||colors.length>20||sizes.length*colors.length>300||!Number.isSafeInteger(priceToman)||priceToman<0||priceToman>maxToman||!Number.isInteger(stock)||stock<0||(compareToman!==null&&(!Number.isSafeInteger(compareToman)||compareToman<priceToman||compareToman>maxToman))){msg('#productMessage','اطلاعات نامعتبر است؛ قیمت، سایز، رنگ و موجودی را بررسی کنید.');return;}
 const slug=name.toLocaleLowerCase('fa').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')+'-'+crypto.randomUUID().slice(0,8);
 const variants=sizes.flatMap(size=>colors.map(color=>({sku:`STEP-${crypto.randomUUID().slice(0,8).toUpperCase()}`,size_eu:size,color,stock})));
 const payload={name,slug,brand:String(f.get('brand')||''),description:String(f.get('description')||''),category_id:f.get('category')||null,price_irr:priceToman*10,compare_at_price_irr:compareToman===null?null:compareToman*10,image_url:String(f.get('image')||'')||null,active:f.get('active')==='on'};
 const button=e.submitter;if(button)button.disabled=true;msg('#productMessage','در حال ذخیره محصول و تنوع‌ها…');
 try{const {data,error}=await supabase.rpc('staff_create_product',{p_product:payload,p_variants:variants});if(error)throw error;e.currentTarget.reset();msg('#productMessage',`محصول با شناسه ${data} ذخیره شد.`);await loadDashboard();}
 catch(error){msg('#productMessage',`ذخیره ناموفق بود: ${error.message}`);}
 finally{if(button)button.disabled=false;}
});
supabase?.auth.onAuthStateChange(async()=>{await requireStaff();});
(async()=>{if(!backendReady){showLogin('برای فعال‌سازی، supabase/config.js را پیکربندی کنید.');return;}const {data:{session}}=await supabase.auth.getSession();if(session){const {data:profile}=await supabase.from('profiles').select('role').eq('id',session.user.id).single();window.stepAdminRole=profile?.role||'customer';}await requireStaff();})();
