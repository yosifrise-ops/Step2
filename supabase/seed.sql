-- Optional demo catalog seed. Stock counts below are SAMPLE inventory; edit them before real sales.
insert into public.categories(name,slug,active) values
 ('مردانه','mens',true),('زنانه','womens',true),('ورزشی','sports',true),('روزمره','casual',true)
on conflict(slug) do update set name=excluded.name,active=true;

insert into public.products(name,slug,brand,description,category_id,price_irr,compare_at_price_irr,image_url,active,featured)
select v.name,v.slug,v.brand,v.description,c.id,v.price_toman*10,case when v.old_toman is null then null else v.old_toman*10 end,v.image,true,v.featured
from (values
 ('کتانی ایر مکس فلو','air-max-flow','NIKE','ترکیبی از راحتی، سبکی و طراحی جسورانه برای حرکت روزمره و تمرین.','ورزشی',4850000,5600000,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=85',true),
 ('کتانی کلاسیک ویو','classic-wave','ADIDAS','یک انتخاب ساده و ماندگار با فرم کلاسیک و مناسب استفاده روزانه.','روزمره',3290000,null,'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=800&q=85',true),
 ('رانینگ اسپید پرو','running-speed-pro','ASICS','ساختار سبک و زیره منعطف برای دویدن و فعالیت‌های پرتحرک.','ورزشی',5790000,null,'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=800&q=85',true),
 ('اسنیکر استریت لاین','street-line','PUMA','استایلی شهری با جزئیات مینیمال و راحتی مناسب استفاده طولانی.','مردانه',2890000,3450000,'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=800&q=85',true),
 ('کتانی لونا فم','luna-fem','NEW BALANCE','طراحی ظریف با رنگ‌های خنثی؛ همراهی راحت برای روزهای شلوغ.','زنانه',4150000,null,'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=800&q=85',true),
 ('اسنیکر آرتیست','artist-sneaker','CONVERSE','مدلی الهام‌گرفته از استایل خیابانی؛ ساده، کاربردی و همیشه قابل استفاده.','روزمره',2650000,null,'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?auto=format&fit=crop&w=800&q=85',true),
 ('کفش رانینگ الیت','running-elite','NIKE','برای تمرین‌های جدی‌تر؛ با طراحی پویا و ساختار پشتیبان پا.','مردانه',6250000,7100000,'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=85',true),
 ('اسنیکر مینیمال ارا','minimal-era','VANS','فرم مینیمال و رنگ آرام برای ترکیب با استایل‌های متنوع.','زنانه',3150000,null,'https://images.unsplash.com/photo-1520256862855-398228c41684?auto=format&fit=crop&w=800&q=85',true),
 ('کتانی تراکشن','traction','UNDER ARMOUR','گزینه‌ای مقاوم برای تمرین و فعالیت روزانه با طراحی اسپرت.','ورزشی',4490000,null,'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=85',true)
) as v(name,slug,brand,description,category,price_toman,old_toman,image,featured)
join public.categories c on c.name=v.category
on conflict(slug) do update set name=excluded.name,brand=excluded.brand,description=excluded.description,category_id=excluded.category_id,price_irr=excluded.price_irr,compare_at_price_irr=excluded.compare_at_price_irr,image_url=excluded.image_url,active=true;

-- Each sample product gets size/color variants. Quantities are demo values, not verified stock.
do $$ declare p record; s integer; c text; n integer; colors text[]; sizes integer[]; stock_total integer;
begin
  for p in select slug from public.products where slug in ('air-max-flow','classic-wave','running-speed-pro','street-line','luna-fem','artist-sneaker','running-elite','minimal-era','traction') loop
    case p.slug
      when 'air-max-flow' then sizes:=array[40,41,42,43,44];colors:=array['مشکی','سفید','قرمز'];stock_total:=12;
      when 'classic-wave' then sizes:=array[39,40,41,42,43];colors:=array['سفید','مشکی'];stock_total:=8;
      when 'running-speed-pro' then sizes:=array[40,41,42,43];colors:=array['مشکی','کرم'];stock_total:=5;
      when 'street-line' then sizes:=array[39,40,41,42,43,44];colors:=array['سفید','مشکی'];stock_total:=18;
      when 'luna-fem' then sizes:=array[36,37,38,39,40];colors:=array['کرم','سفید'];stock_total:=9;
      when 'artist-sneaker' then sizes:=array[38,39,40,41,42,43];colors:=array['مشکی','سفید','قرمز'];stock_total:=21;
      when 'running-elite' then sizes:=array[40,41,42,43,44];colors:=array['مشکی','قرمز'];stock_total:=4;
      when 'minimal-era' then sizes:=array[36,37,38,39,40];colors:=array['سفید','کرم'];stock_total:=11;
      else sizes:=array[40,41,42,43,44];colors:=array['مشکی','سفید'];stock_total:=7;
    end case;
    n:=0;
    foreach s in array sizes loop foreach c in array colors loop
      insert into public.product_variants(product_id,sku,size_eu,color,stock,active)
      select id,upper(slug)||'-'||s||'-'||case c when 'مشکی' then 'BLK' when 'سفید' then 'WHT' when 'قرمز' then 'RED' else 'CRM' end,
        s,c,case when n<stock_total then 1 else 0 end,true from public.products where slug=p.slug
      on conflict(sku) do update set size_eu=excluded.size_eu,color=excluded.color,active=true;
      n:=n+1;
    end loop; end loop;
  end loop;
end $$;
