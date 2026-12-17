import { supabase, backendReady } from './client.js';

function requireBackend(){ if(!backendReady) throw new Error('BACKEND_NOT_CONFIGURED'); }
function requireUser(session){ if(!session?.user?.id) throw new Error('AUTH_REQUIRED'); return session.user; }
export const stepApi = {
  ready: backendReady,
  async signUp({email,password,fullName}){
    requireBackend();
    const normalized=email.trim().toLowerCase();
    const {data,error}=await supabase.auth.signUp({email:normalized,password,options:{data:{full_name:fullName.trim()},emailRedirectTo:new URL('./',window.location.href).toString()}});
    if(error) throw error; return data;
  },
  async verifyEmailOtp({email,token}){
    requireBackend();
    const {data,error}=await supabase.auth.verifyOtp({email:email.trim().toLowerCase(),token:token.trim(),type:'email'});
    if(error) throw error; return data;
  },
  async resendSignupOtp({email}){
    requireBackend();
    const {data,error}=await supabase.auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:new URL('./',window.location.href).toString()}});
    if(error) throw error; return data;
  },
  async signIn({email,password}){
    requireBackend(); const {data,error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
    if(error) throw error; return data;
  },
  async signOut(){ requireBackend(); const {error}=await supabase.auth.signOut(); if(error) throw error; },
  async session(){ if(!backendReady) return null; const {data,error}=await supabase.auth.getSession(); if(error) throw error; return data.session; },
  onAuthChange(callback){ if(!backendReady) return ()=>{}; const {data}=supabase.auth.onAuthStateChange((_event,session)=>callback(session)); return ()=>data.subscription.unsubscribe(); },
  async catalog(){
    requireBackend();
    const {data,error}=await supabase.from('products').select('id,name,slug,brand,description,price_irr,compare_at_price_irr,image_url,featured,categories(name),product_variants(id,sku,size_eu,color,stock)').eq('active',true).eq('product_variants.active',true).order('created_at',{ascending:false});
    if(error) throw error;
    return (data||[]).map(p=>{
      const variants=p.product_variants||[];
      const colors=[...new Set(variants.map(v=>v.color))];
      const sizes=[...new Set(variants.map(v=>v.size_eu))].sort((a,b)=>a-b);
      const swatchMap={'مشکی':'#171717','سفید':'#f4f4ef','قرمز':'#cf4038','کرم':'#c9b99b'};
      return {id:parseInt(p.id.replaceAll('-','').slice(0,8),16),dbId:p.id,name:p.name,brand:p.brand,category:p.categories?.name||'',price:Math.round(p.price_irr/10),oldPrice:p.compare_at_price_irr?Math.round(p.compare_at_price_irr/10):null,rating:0,reviews:0,colors,swatches:colors.map(c=>swatchMap[c]||'#888888'),sizes,stock:variants.reduce((n,v)=>n+v.stock,0),badge:p.featured?'ویژه':'',image:p.image_url||'',description:p.description,variants};
    });
  },
  async saveAddress(input){
    requireBackend(); const user=requireUser(await this.session());
    const payload={...input,user_id:user.id};
    const {data,error}=await supabase.from('addresses').insert(payload).select().single(); if(error) throw error; return data;
  },
  async addresses(){
    requireBackend(); requireUser(await this.session());
    const {data,error}=await supabase.from('addresses').select('*').order('is_default',{ascending:false}).order('created_at',{ascending:false}); if(error) throw error; return data;
  },
  async createOrder({addressId,items,shippingMethod,idempotencyKey=crypto.randomUUID()}){
    requireBackend(); requireUser(await this.session());
    const {data,error}=await supabase.rpc('create_order',{p_address_id:addressId,p_items:items.map(x=>({variant_id:x.variantId,quantity:x.quantity})),p_idempotency_key:idempotencyKey,p_shipping_method:shippingMethod});
    if(error) throw error; return data;
  },
  async sendOrderConfirmation(orderId){
    requireBackend(); requireUser(await this.session());
    const {data,error}=await supabase.functions.invoke('brevo-order-confirmation',{body:{orderId}});
    if(error) throw error; return data;
  },
  async myOrders(){
    requireBackend(); requireUser(await this.session());
    const {data,error}=await supabase.from('orders').select('id,order_number,status,payment_status,subtotal_irr,shipping_irr,total_irr,created_at,order_items(product_name,size_eu,color,unit_price_irr,quantity)').order('created_at',{ascending:false});
    if(error) throw error; return data;
  },
  async subscribe(email){
    requireBackend(); const normalized=email.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) throw new Error('INVALID_EMAIL');
    // Public inserts are deliberately routed through a small RPC in the SQL migration (added below).
    const {data,error}=await supabase.rpc('subscribe_newsletter',{p_email:normalized}); if(error) throw error; return data;
  }
};
export { supabase };
