/* Local compatibility; native menus, animations and catalogue keep their own handlers. */
(() => {
  const data=window.OFFLINE_DATA,root=new URL(window.OFFLINE_ROOT,location.href);
  window.OFFLINE_ROOT=root.href;
  // Keep relative assets stable while the catalogue changes the browser URL.
  if (!document.querySelector('base')) {
    const base=document.createElement('base');
    base.href=location.href;
    document.head.prepend(base);
  }
  const productRoutes=data.productRoutes || {};
  const productKeys=new Set(Object.keys(productRoutes));
  const productSlugs=new Map(Object.entries(productRoutes).map(([key,slug])=>[slug,key]));
  window.offlineSetPageMetadata=key=>{
    const meta=key?data.productMetadata?.[key]:data.catalogMetadata;
    if(!meta)return;
    document.title=meta.title;
    let description=document.querySelector('meta[name="description"]');
    if(meta.description==null){description?.remove();return;}
    if(!description){description=document.createElement('meta');description.name='description';document.head.append(description);}
    description.content=meta.description;
  };
  window.offlineCatalogURL=()=>new URL('catalog/'+(root.protocol==='file:'?'index.html':''),root).href;
  window.offlineProductURL=(key,search='',hash='')=>new URL('catalog/'+productRoutes[key]+'/'+(root.protocol==='file:'?'index.html':''),root).href+search+hash;
  const productKey=url=>{
    const match=url.pathname.match(/\/catalog\/([^/]+)(?:\/index\.html)?\/?$/);
    return match && productSlugs.get(match[1]) || '';
  };
  window.offlineCatalogHash=()=>{
    const key=productKey(new URL(location.href)),hash=location.hash;
    if(!key || /^#(?:compare|filters|selection|catalog-results)(?:\/|$)/.test(hash) || productKeys.has(hash.slice(1).split('/')[0]))return hash;
    return '#'+key+(hash?'/'+hash.slice(1):'');
  };
  function productPermalink(raw){
    let url;try{url=new URL(raw,document.baseURI);}catch{return null;}
    if(url.origin!==location.origin && !/^(?:www\.)?(?:prioritet\.pro|prioritetmiass\.ru)$/.test(url.hostname))return null;
    const parts=url.hash.slice(1).split('/'),legacy=parts[0],key=productKey(url);
    if(productKeys.has(legacy) && (key || /\/catalog\/(?:index\.html)?$/.test(url.pathname))){
      parts.shift();return window.offlineProductURL(legacy,url.search,parts.length?'#'+parts.join('/'):'');
    }
    return key?window.offlineProductURL(key,url.search,url.hash):null;
  }
  const originalFetch=window.fetch.bind(window);
  const htmlCache=new Map();
  function htmlSnapshot(path){
    if(htmlCache.has(path))return htmlCache.get(path);
    const owner=new URL(data.pages['https://prioritet.pro'+path]||'index.html',root);
    const decoder=document.createElement('textarea');
    const result=data.html[path].replace(/\b(href|src|poster|srcset|style|data-[a-z0-9_-]+)\s*=\s*(["'])([\s\S]*?)\2/gi,(all,key,quote,encoded)=>{
      let value=encoded;if(value.includes('&')){decoder.innerHTML=value;value=decoder.value;}
      if(!value||/^(#|data:|mailto:|tel:)/.test(value))return all;
      const absolute=v=>resolve(v.startsWith('/')?v:new URL(v,owner).href);
      try{
        if(key==='style')value=styleURLs(value,owner.href);
        else if(key==='srcset'||key.endsWith('srcset'))value=value.split(',').map(part=>{const bits=part.trim().split(/\s+/);bits[0]=absolute(bits[0]);return bits.join(' ');}).join(', ');
        else if(key.startsWith('data-')){if(!/\.(?:png|webp|jpe?g|svg|mp4)(?:[?#].*)?$/.test(value))return all;value=value.split(/\s+/).map(absolute).join(' ');}
        else value=absolute(value);
      }catch{return all;}
      value=value.replace(/&/g,'&amp;').replace(quote==='"'?/"/g:/'/g,quote==='"'?'&quot;':'&#39;');return key+'='+quote+value+quote;
    });htmlCache.set(path,result);return result;
  }
  const host=/^(www\.)?(prioritet\.pro|prioritetmiass\.ru)$/;
  const normalized=url=>{const u=new URL(url,'https://prioritet.pro/');u.hash='';u.hostname='prioritet.pro';u.protocol='https:';['ver','v','version'].forEach(k=>u.searchParams.delete(k));return u.href;};
  const pageAddress=target=>new URL(root.protocol!=='file:' && /^catalog\/[^/]+\/index\.html$/.test(target)?target.replace(/index\.html$/,''):target,root).href;
  function resolve(raw) {
    const product=raw && productPermalink(raw);
    if(product)return product;
    if(!raw||/^(#|data:|mailto:|tel:|javascript:|blob:)/.test(raw))return raw;
    let url;try{url=new URL(raw,raw.startsWith('/')?'https://prioritet.pro/':document.baseURI);}catch{return raw;}
    if(url.protocol!=='file:'&&url.origin===location.origin&&!url.pathname.startsWith(root.pathname))url=new URL(url.pathname+url.search+url.hash,'https://prioritet.pro/');
    if(url.protocol==='file:'){
      if(!url.pathname.startsWith(root.pathname))return resolve('https://prioritet.pro'+url.pathname+url.search+url.hash);
      const path=decodeURI(url.pathname).slice(decodeURI(root.pathname).length);
      const asset=data.assets[normalized('https://prioritet.pro/'+path)];
      return asset?new URL(asset,root).href+url.search+url.hash:url.href;
    }
    const asset=data.assets[normalized(url.href)]||data.assets[normalized(url.origin+url.pathname)];
    if(asset)return new URL(asset,root).href+url.search+url.hash;
    if(url.origin===location.origin&&url.pathname.startsWith(root.pathname)){
      const relative=decodeURI(url.pathname).slice(decodeURI(root.pathname).length),mapped=data.assets[normalized('https://prioritet.pro/'+relative)];
      return mapped?new URL(mapped,root).href+url.search+url.hash:url.href;
    }
    if(host.test(url.hostname)||(url.origin===location.origin&&!url.pathname.startsWith(root.pathname))){
      const path=url.pathname.endsWith('/')||/\.[a-z]+$/i.test(url.pathname)?url.pathname:url.pathname+'/';
      const target=data.pages['https://prioritet.pro'+path+url.search]||data.pages['https://prioritet.pro'+path];
      if(target)return pageAddress(target)+url.search+url.hash;
      if(path.startsWith('/catalog/')&&data.pages['https://prioritet.pro/catalog/'])return new URL(data.pages['https://prioritet.pro/catalog/'],root).href+url.search+'#'+path.split('/').filter(Boolean).at(-1);
    }
    return raw;
  }
  window.offlinePageURL=path=>resolve(new URL(path,'https://prioritet.pro/').href);
  window.offlineResourceURL=resolve;
  // Resolve dynamic media URLs before the browser starts their requests.
  for(const [prototype,name] of [[HTMLImageElement.prototype,'src'],[HTMLVideoElement.prototype,'poster'],[HTMLMediaElement.prototype,'src'],[HTMLSourceElement.prototype,'src']]){
    const descriptor=Object.getOwnPropertyDescriptor(prototype,name);if(!descriptor?.set)continue;
    Object.defineProperty(prototype,name,{...descriptor,set(value){descriptor.set.call(this,resolve(String(value)));}});
  }
  window.offlineAssetText=text=>text.replace(/(?:https?:\/\/[^/\s"'<>`]+)?\/(?:wp-content|wp-includes)\/[^\s"'<>`\)\\]+/g,url=>resolve(url));
  function styleURLs(text,base=location.href){return text.replace(/url\(\s*(['"]?)([^'"\)]+)\1\s*\)/g,(all,quote,value)=>{if(value.startsWith(('data:')))return all;const url=value.startsWith('/')?resolve(value):new URL(value,base).href;return 'url("'+url+'")';});}
  window.fetch=(input,options={})=>{
    const raw=typeof input==='string'?input:input instanceof URL?input.href:input.url;
    const method=(options.method||input?.method||'GET').toUpperCase();
    if(method==='GET'){
      let url;try{url=new URL(raw,raw.startsWith('/')?'https://prioritet.pro/':location.href);}catch{}
      if(url){
        const inPackage=(url.protocol==='file:'||url.origin===location.origin)&&url.pathname.startsWith(root.pathname);
        const fileRelative=inPackage?decodeURI(url.pathname).slice(decodeURI(root.pathname).length):'';
        const path=inPackage?'/'+fileRelative:'/'+(data.assets[normalized(url.href)]||'');
        if(data.json[path])return Promise.resolve(new Response(JSON.stringify(data.json[path]),{headers:{'Content-Type':'application/json'}}));
        if(data.text?.[path])return Promise.resolve(new Response(data.text[path],{headers:{'Content-Type':'image/svg+xml'}}));
        const mapped=inPackage?Object.entries(data.pages).find(([,path])=>path===fileRelative):null;
        const originalPath=inPackage?(mapped?new URL(mapped[0]).pathname:('/'+fileRelative).replace(/index\.html$/,'')):url.pathname;
        if(data.html[originalPath])return Promise.resolve(new Response(htmlSnapshot(originalPath),{headers:{'Content-Type':'text/html'}}));
        if(/^https?:$/.test(url.protocol)&&/(^|\.)(mapbox\.com|yandex\.ru|yandex\.net|yastatic\.net)$/.test(url.hostname))return originalFetch(input,options);
      }
    }
    return Promise.reject(new Error('Для этой операции нужен сервер оригинального сайта.'));
  };
  const push=history.pushState.bind(history),replace=history.replaceState.bind(history);
  for(const [name,native] of [['pushState',push],['replaceState',replace]])history[name]=(state,title,url)=>{
    if(url){const next=resolve(String(url));try{const u=new URL(next,location.href);const relative=u.pathname.slice(root.pathname.length).replace(/index\.html$/,'');const entry=Object.entries(data.pages).find(([,path])=>path.replace(/index\.html$/,'')===relative);window.OFFLINE_ROUTE_PATH=entry?new URL(entry[0]).pathname:window.OFFLINE_ORIGINAL_PATH;}catch{}try{return native(state,title,next);}catch{return native(state,title,location.href);}}
    return native(state,title,url);
  };
  function notice(form,text){let box=form.querySelector('.offline-notice');if(!box){box=document.createElement('p');box.className='offline-notice';box.setAttribute('role','status');form.append(box);}box.textContent=text;}
  document.addEventListener('submit',event=>{
    const form=event.target;event.preventDefault();event.stopImmediatePropagation();
    if(form.querySelector('[name="s"],[name="q"][type="search"]')){
      const field=form.querySelector('[name="s"],[name="q"][type="search"]'),query=field.value.trim();
      if(field.name==='q'&&data.pages['https://prioritet.pro/catalog/']){location.href=new URL(data.pages['https://prioritet.pro/catalog/'],root).href+'?q='+encodeURIComponent(query);return;}
      const matches=data.search.filter(p=>p.title.toLocaleLowerCase('ru').includes(query.toLocaleLowerCase('ru')));
      let box=form.querySelector('.offline-search-results');if(!box){box=document.createElement('div');box.className='offline-search-results';form.append(box);}box.replaceChildren();
      const title=document.createElement('p');title.textContent='Найдено в сохранённых страницах: '+matches.length;box.append(title);
      for(const row of matches){const link=document.createElement('a');link.href=new URL(row.path,root).href;link.textContent=row.title;box.append(link);}return;
    }
    if(!form.reportValidity())return;
    const phone=form.querySelector('[type="tel"]');if(phone&&phone.value.replace(/\D/g,'').length<10){notice(form,'Введите полный номер телефона.');phone.focus();return;}
    notice(form,'Это офлайн-копия сайта. Данные не отправлены. Для заказа свяжитесь с компанией по указанным контактам.');
  },true);
  function localizeTree(scope){
    const selector='a[href],link[href],script[src],img[src],source[src],video[src],video[poster]';
    for(const node of [...(scope.matches?.(selector)?[scope]:[]),...scope.querySelectorAll(selector)]){
      for(const key of ['href','src','poster']){const raw=node.getAttribute(key);if(!raw)continue;const local=resolve(raw);if(local!==raw)node.setAttribute(key,local);}
    }
    for(const node of [...(scope.matches?.('[style*="url("]')?[scope]:[]),...scope.querySelectorAll('[style*="url("]')]){const value=node.getAttribute('style'),updated=styleURLs(value);if(value!==updated)node.setAttribute('style',updated);}
    for(const node of [scope,...scope.querySelectorAll('*')]){
      if(!node.attributes)continue;
      for(const attr of [...node.attributes])if(attr.name.startsWith('data-')&&/\.(?:png|jpe?g|webp|svg|mp4)(?:[?#].*)?$/.test(attr.value)&&!/[{}<>]/.test(attr.value)){
        const updated=attr.value.split(/\s+/).map(value=>resolve(value.startsWith('/')?value:new URL(value,location.href).href)).join(' ');if(updated!==attr.value)node.setAttribute(attr.name,updated);
      }
    }
  }
  new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1)localizeTree(node);}).observe(document.documentElement,{childList:true,subtree:true});
  new MutationObserver(records=>{for(const r of records){const node=r.target,value=node.getAttribute(r.attributeName);if(!value)continue;const updated=resolve(value);try{if(new URL(updated,node.baseURI).href!==new URL(value,node.baseURI).href)node.setAttribute(r.attributeName,updated);}catch{}}}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['href','src','poster']});
  document.addEventListener('DOMContentLoaded',()=>{
    localizeTree(document);
    new MutationObserver(records=>{for(const r of records)for(const node of r.addedNodes)if(node.nodeType===1){localizeTree(node);if(node.matches('a[href]')){const value=resolve(node.getAttribute('href'));node.setAttribute('href',value);}}}).observe(document.body,{childList:true,subtree:true});
    document.querySelectorAll('#contact-map').forEach(mapFallback);
  });
  const setProperty=CSSStyleDeclaration.prototype.setProperty;
  CSSStyleDeclaration.prototype.setProperty=function(name,value,priority){return setProperty.call(this,name,typeof value==='string'&&value.includes('url(')?styleURLs(value):value,priority);};
  function mapFallback(host){
    let box=host.querySelector('.offline-map-fallback');if(box)return box;
    box=document.createElement('div');box.className='offline-map-fallback';box.innerHTML='<strong>Карта расположения компании</strong><span>Для интерактивной карты требуется интернет.</span><a href="https://yandex.ru/maps/?text=Миасс%2C%208%20Марта%2C%204" target="_blank" rel="noopener">Открыть карту</a><button type="button">Повторить загрузку</button>';
    box.querySelector('button').addEventListener('click',()=>location.reload());host.append(box);return box;
  }
  function watchSDK(){
    if(!window.mapboxgl?.Map||mapboxgl.Map.offlineWrapped)return;
    const Native=mapboxgl.Map;
    mapboxgl.Map=class extends Native {constructor(...args){super(...args);const host=this.getContainer(),fallback=mapFallback(host);host.offlineMap=this;const ready=()=>{if(this.isStyleLoaded()&&this.areTilesLoaded())fallback.hidden=true;};this.on('idle',ready);this.on('error',()=>{fallback.hidden=false;});setTimeout(ready,18000);}};
    mapboxgl.Map.offlineWrapped=true;
  }
  document.addEventListener('load',event=>{if(event.target.tagName==='SCRIPT'&&/mapbox-gl/.test(event.target.src))watchSDK();},true);
})();
