import React,{useEffect,useState} from 'https://esm.sh/react@18.3.1';
import{createRoot}from'https://esm.sh/react-dom@18.3.1/client';
const shoes=[
 ['کتانی ایر مکس فلو','NIKE','https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=88'],
 ['رانینگ اسپید پرو','ASICS','https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=700&q=88'],
 ['کلاسیک ویو','ADIDAS','https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=700&q=88']
];
function Hero(){return React.createElement(React.Fragment,null,shoes.map((s,i)=>React.createElement('figure',{className:'hero-shoe-card',key:s[1],style:{'--shoe-delay':(i*.7)+'s'}},React.createElement('img',{src:s[2],alt:s[0]+' '+s[1],loading:i?'lazy':'eager',decoding:'async'}),React.createElement('figcaption',null,React.createElement('small',null,'0'+(i+1)),React.createElement('span',null,s[0])))))}
function Feedback(){
 const[rating,setRating]=useState(5),[hovered,setHovered]=useState(0),[name,setName]=useState(''),[comment,setComment]=useState(''),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 async function submit(e){
  e.preventDefault();const db=window.stepSupabase;
  if(!db){setStatus('اتصال امن ثبت بازخورد در دسترس نیست.');return}
  setBusy(true);setStatus('در حال ثبت بازخورد…');
  try{const{error}=await db.from('product_feedback').insert({display_name:name.trim(),rating,comment:comment.trim()});if(error)throw error;setStatus('سپاس از همراهی شما؛ بازخوردتان ثبت شد.');setName('');setComment('');setRating(5)}
  catch(err){setStatus('ثبت بازخورد انجام نشد. لطفاً دوباره تلاش کنید.');console.error(err)}
  finally{setBusy(false)}
 }
 const shown=hovered||rating;
 const stars=[1,2,3,4,5].map(n=>React.createElement('button',{type:'button',key:n,role:'radio',className:n<=shown?'active':'',onClick:()=>setRating(n),onMouseEnter:()=>setHovered(n),onMouseLeave:()=>setHovered(0),'aria-label':n+' از ۵ ستاره','aria-checked':rating===n,'aria-pressed':rating===n},React.createElement('span',null,'★'),React.createElement('small',null,String(n))));
 return React.createElement('div',{className:'feedback-panel'},
  React.createElement('form',{className:'feedback-form',onSubmit:submit},
   React.createElement('div',{className:'rating-title'},'امتیاز شما به تجربه ARSAL'),
   React.createElement('div',{className:'feedback-stars',role:'radiogroup','aria-label':'انتخاب امتیاز از یک تا پنج'},stars),
   React.createElement('div',{className:'rating-value','aria-live':'polite'},'امتیاز انتخاب‌شده: '+rating+' از ۵'),
   React.createElement('label',null,'نام شما',React.createElement('input',{value:name,onChange:e=>setName(e.target.value),required:true,minLength:2,maxLength:80,placeholder:'نام خود را بنویسید',autoComplete:'name'})),
   React.createElement('label',null,'نظر شما',React.createElement('textarea',{value:comment,onChange:e=>setComment(e.target.value),required:true,minLength:5,maxLength:1200,placeholder:'از تجربه‌تان برای ما بنویسید…'})),
   React.createElement('button',{className:'btn btn-dark full',type:'submit',disabled:busy},busy?'در حال ثبت…':'ثبت بازخورد'),
   React.createElement('div',{className:'feedback-status','aria-live':'polite'},status)
  )
 );
}
function readThemePreference(){try{const saved=localStorage.getItem('arsal_theme');return ['system','light','dark'].includes(saved)?saved:'system'}catch{return 'system'}}
function ThemeButton(){const[mode,setMode]=useState(readThemePreference);useEffect(()=>{const media=window.matchMedia('(prefers-color-scheme: dark)');const apply=()=>{const dark=mode==='dark'||(mode==='system'&&media.matches);document.documentElement.classList.toggle('theme-dark',dark);document.body.classList.toggle('theme-dark',dark);const b=document.getElementById('themeToggle');if(b){const next=mode==='system'?'light':mode==='light'?'dark':'system';const names={system:'سیستم',light:'روشن',dark:'تیره'};b.textContent=mode==='system'?'◐':mode==='light'?'☾':'☀';b.title='حالت فعلی: '+names[mode]+'؛ تغییر به '+names[next];b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(mode==='dark'))}};apply();if(mode==='system')media.addEventListener('change',apply);try{localStorage.setItem('arsal_theme',mode)}catch{}return()=>{if(mode==='system')media.removeEventListener('change',apply)}},[mode]);useEffect(()=>{const b=document.getElementById('themeToggle');if(!b)return;const fn=()=>setMode(v=>v==='system'?'light':v==='light'?'dark':'system');b.addEventListener('click',fn);return()=>b.removeEventListener('click',fn)},[]);return null}
function FontPicker(){useEffect(()=>{const s=document.getElementById('fontToggle');if(!s)return;let v='vazirmatn';try{const saved=localStorage.getItem('arsal_font');if(['vazirmatn','estedad','noto'].includes(saved))v=saved}catch{}const apply=x=>{document.documentElement.dataset.font=x;s.value=x;try{localStorage.setItem('arsal_font',x)}catch{}};apply(v);const fn=()=>apply(s.value);s.addEventListener('change',fn);return()=>s.removeEventListener('change',fn)},[]);return null}
function BackButton(){useEffect(()=>{const b=document.getElementById('floatingBack');if(!b)return;const fn=()=>{const sameOrigin=(()=>{try{return document.referrer&&new URL(document.referrer).origin===location.origin}catch{return false}})();if(sameOrigin&&history.length>1)history.back();else window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};b.addEventListener('click',fn);return()=>b.removeEventListener('click',fn)},[]);return null}
try{const hero=document.getElementById('heroShoes');if(hero)createRoot(hero).render(React.createElement(Hero));const feedback=document.getElementById('feedback-react-root');if(feedback)createRoot(feedback).render(React.createElement(Feedback));for(const C of [ThemeButton,FontPicker,BackButton]){const n=document.createElement('div');n.hidden=true;document.body.append(n);createRoot(n).render(React.createElement(C))}}catch(e){console.error('ARSAL enhancements could not start',e)}
