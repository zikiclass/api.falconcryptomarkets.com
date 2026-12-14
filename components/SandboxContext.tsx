'use client';
import {createContext,useContext,useEffect,useState} from 'react';
export type Summary={balance_cents:number;locked_cents:number;deposits_cents:number;withdrawals_cents:number;holdings:{symbol:string;units_micros:number|string}[];quotes:Record<string,number>;unread:number};
type Mode='real'|'demo';
type Context={summary:Summary;mode:Mode;setMode:(m:Mode)=>void;walletTotal:number;portfolioTotal:number;error:string;revision:number;refresh:()=>Promise<void>;mutate:(action:string,data:object)=>Promise<void>};
const reference:Summary={balance_cents:32426914,locked_cents:8145000,deposits_cents:31872162,withdrawals_cents:143521966,holdings:[{symbol:'BTC',units_micros:1419500},{symbol:'ETH',units_micros:4182600},{symbol:'USDT',units_micros:70933243700},{symbol:'ADA',units_micros:11403796900},{symbol:'XRP',units_micros:8584612000},{symbol:'GOOGL',units_micros:524530200},{symbol:'KO',units_micros:242075700},{symbol:'TSLA',units_micros:171149100},{symbol:'AAPL',units_micros:129333800},{symbol:'AMZN',units_micros:86850400}],quotes:{BTC:4688515,ETH:145535,USDT:100,ADA:12,XRP:78,GOOGL:26955,KO:9416,TSLA:34910,AAPL:33927,AMZN:25275,EURUSD:108},unread:0};
const empty:Summary={...reference,balance_cents:0,locked_cents:0,deposits_cents:0,withdrawals_cents:0,holdings:reference.holdings.map(h=>({...h,units_micros:0}))};
const C=createContext<Context|null>(null);
export function SandboxProvider({children}:{children:React.ReactNode}){const [mode,setModeState]=useState<Mode>('real');useEffect(()=>{if(localStorage.getItem('preview-account-mode')==='demo')setModeState('demo')},[]);const setMode=(m:Mode)=>{setModeState(m);localStorage.setItem('preview-account-mode',m)};return <C.Provider value={{summary:mode==='real'?reference:empty,mode,setMode,walletTotal:mode==='real'?76565912:0,portfolioTotal:mode==='real'?84710912:0,error:'',revision:0,refresh:async()=>{},mutate:async()=>{throw new Error('Financial actions are disabled in this preview.')}}}>{children}</C.Provider>}
export function useSandbox(){const c=useContext(C);if(!c)throw new Error('Preview context missing');return c}
export function money(cents:number|string){return '$'+(Number(cents||0)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
export function units(micros:number|string){return (Number(micros||0)/1000000).toLocaleString('en-US',{minimumFractionDigits:4,maximumFractionDigits:4})}
export function dateText(value:string){return value?value.replace('T',' ').slice(0,16):'—'}
