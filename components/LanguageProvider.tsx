'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {translate,type Language} from '../lib/translations';
type LanguageContextValue={language:Language;setLanguage:(language:Language)=>void;t:(text:string)=>string};
const LanguageContext=createContext<LanguageContextValue>({language:'en',setLanguage:()=>{},t:s=>s});
const supported:Language[]=['en','fr','es','pt'];
type RecordOfTranslation={source:string;last:string};
export function LanguageProvider({children}:{children:React.ReactNode}){
 const [language,setLanguageState]=useState<Language>('en');
 const textRecords=useRef(new WeakMap<Text,RecordOfTranslation>());
 const attrRecords=useRef(new WeakMap<Element,Map<string,RecordOfTranslation>>());
 useEffect(()=>{try{const saved=localStorage.getItem('demo-ui-language') as Language|null;if(saved&&supported.includes(saved))setLanguageState(saved)}catch{}},[]);
 function setLanguage(next:Language){setLanguageState(next);try{localStorage.setItem('demo-ui-language',next)}catch{}}
 useEffect(()=>{
  document.documentElement.lang=language;
  // Never translate user-supplied content, control values, scripts or widget internals.
  const excluded='script,style,svg,textarea,[contenteditable="true"],[data-no-translate],[data-user-content],.ticket-message,.ticket-button strong,.notification-row strong,.sandbox-product h2,.sandbox-product p,.sidebar-identity,.mobile-identity strong,.chart-widget';
  const attrs=['placeholder','aria-label','title'];
  const rendered=(source:string)=>{const key=source.trim();if(!key)return source;const translated=translate(key,language);return translated===key?source:source.replace(key,translated)};
  const updateText=(node:Text)=>{const parent=node.parentElement;if(!parent||parent.closest(excluded)||(parent.closest('td')&&!parent.closest('button,a')))return;const value=node.nodeValue||'';const old=textRecords.current.get(node);const source=old&&old.last===value?old.source:value;const next=rendered(source);textRecords.current.set(node,{source,last:next});if(next!==value)node.nodeValue=next};
  const updateElement=(element:Element)=>{if(element.closest(excluded))return;let previous=attrRecords.current.get(element);if(!previous){previous=new Map();attrRecords.current.set(element,previous)}for(const attr of attrs){const value=element.getAttribute(attr);if(value===null)continue;const old=previous.get(attr);const source=old&&old.last===value?old.source:value;const next=rendered(source);previous.set(attr,{source,last:next});if(next!==value)element.setAttribute(attr,next)}};
  const visit=(root:Node)=>{if(root.nodeType===Node.TEXT_NODE){updateText(root as Text);return}if(root.nodeType!==Node.ELEMENT_NODE)return;updateElement(root as Element);const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let node:Node|null;while((node=walker.nextNode())){if(node.nodeType===Node.TEXT_NODE)updateText(node as Text);else updateElement(node as Element)}};
  const pending=new Set<Node>();let frame=0;const schedule=(node:Node)=>{pending.add(node);if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const item of pending)if(item.isConnected)visit(item);pending.clear()})};
  const observer=new MutationObserver(changes=>{for(const c of changes){if(c.type==='characterData'||c.type==='attributes')schedule(c.target);else c.addedNodes.forEach(schedule)}});
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});visit(document.body);
  return()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame)};
 },[language]);
 return <LanguageContext.Provider value={{language,setLanguage,t:(text)=>translate(text,language)}}>{children}</LanguageContext.Provider>;
}
export function useLanguage(){return useContext(LanguageContext)}
