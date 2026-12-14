'use client';
import {useEffect,useRef,useState} from 'react';
import {Check,ChevronDown,Languages} from 'lucide-react';
import {useLanguage} from './LanguageProvider';
import {languages,type Language} from '../lib/translations';
function Flag({code}:{code:Language}){
 if(code==='fr')return <svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#fff" d="M0 0h30v20H0z"/><path fill="#24448b" d="M0 0h10v20H0z"/><path fill="#e64650" d="M20 0h10v20H20z"/></svg>;
 if(code==='es')return <svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#c72e3a" d="M0 0h30v20H0z"/><path fill="#f6cd4c" d="M0 5h30v10H0z"/><circle cx="9" cy="10" r="2" fill="#c72e3a"/></svg>;
 if(code==='pt')return <svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#d83f48" d="M0 0h30v20H0z"/><path fill="#118154" d="M0 0h12v20H0z"/><circle cx="12" cy="10" r="4" fill="#f0cf5a"/><circle cx="12" cy="10" r="2" fill="#fff"/></svg>;
 return <svg viewBox="0 0 30 20" aria-hidden="true"><path fill="#274781" d="M0 0h30v20H0z"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" strokeWidth="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#d94755" strokeWidth="1.7"/><path d="M15 0v20M0 10h30" stroke="#fff" strokeWidth="6"/><path d="M15 0v20M0 10h30" stroke="#d94755" strokeWidth="3"/></svg>;
}
export default function LanguageSwitcher({auth=false}:{auth?:boolean}){
 const {language,setLanguage,t}=useLanguage();const [open,setOpen]=useState(false);const root=useRef<HTMLDivElement>(null);const active=languages.find(x=>x.code===language)!;
 useEffect(()=>{if(!open)return;const outside=(e:MouseEvent)=>{if(!root.current?.contains(e.target as Node))setOpen(false)};const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false)};document.addEventListener('mousedown',outside);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('mousedown',outside);document.removeEventListener('keydown',escape)}},[open]);
 return <div className={'language-picker '+(auth?'language-picker-auth':'')} ref={root} data-no-translate><button type="button" className="language-trigger" aria-label={t('Language')} aria-expanded={open} aria-haspopup="menu" onClick={()=>setOpen(v=>!v)}><span className="flag"><Flag code={language}/></span><span>{active.short}</span><ChevronDown size={13}/></button>{open&&<div className="language-dropdown" role="menu"><div className="language-dropdown-heading"><Languages size={16}/>{t('Choose language')}</div>{languages.map(l=><button type="button" role="menuitemradio" aria-checked={language===l.code} key={l.code} onClick={()=>{setLanguage(l.code);setOpen(false)}}><span className="flag"><Flag code={l.code}/></span><span>{l.name}</span>{language===l.code&&<Check size={16}/>}</button>)}<p>{t('Interface labels only. Account content and some messages remain in English.')}</p></div>}</div>;
}
