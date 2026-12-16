let leaving=false;
if(typeof window!=='undefined')window.addEventListener('pageshow',()=>{leaving=false;document.body?.classList.remove('route-exit')});
export function navigate(url:string,replace=false){
 if(typeof window==='undefined'||leaving)return;leaving=true;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduced)document.body.classList.add('route-exit');
 window.setTimeout(()=>replace?window.location.replace(url):window.location.assign(url),reduced?0:180);
}
