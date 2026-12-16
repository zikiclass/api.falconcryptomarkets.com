'use client';
import {useState} from 'react';
import {House,CirclePlus,CircleMinus,WalletMinimal,Settings,Snowflake,CreditCard,Server,Wifi,Link as LinkIcon,Shrub,Copy,Cpu,Building2,Coins,Users,PieChart,TrendingUp,ChevronDown,X,Bell,Wrench} from 'lucide-react';
import type {User} from '../lib/api';import {useBrand} from './Branding';
import {navigate} from '../lib/navigation';
import type {LucideIcon} from 'lucide-react';
type Props={mobileOpen:boolean;onClose:()=>void;onUnavailable:()=>void;onNotifications:()=>void;user:User;section:string};
const groups:{name:string;items:[string,string,LucideIcon][]}[]=[
 {name:'',items:[['Dashboard','dashboard',House],['Deposit','deposit',CirclePlus],['Withdraw','withdraw',CircleMinus],['Assets','assets',WalletMinimal],['Settings','settings',Settings]]},
 {name:'Services',items:[['Cold Storage','cold-storage',Snowflake],['Cards','cards',CreditCard],['Subscribe','subscribe',Server],['Signals','signals',Wifi],['Connect wallet','connect-wallet',LinkIcon]]},
 {name:'Earn',items:[['Investing','investing',Shrub],['Copy trading','copy-trading',Copy],['Mining','mining',Cpu],['Real Estate','real-estate',Building2],['Stake','stake',Coins],['Referrals','referrals',Users]]},
 {name:'Trade',items:[['Markets','markets',PieChart],['Trade','trade',TrendingUp],['Manage','manage',Wrench]]},
];
export default function Sidebar({mobileOpen,onClose,onNotifications,user,section}:Props){
 const {brand}=useBrand();
 const [collapsed,setCollapsed]=useState<string[]>([]),[slide,setSlide]=useState(0),[touchX,setTouchX]=useState(0);
 const permitted=groups.flatMap(g=>g.items).filter(item=>item[1]!=='manage'||user.role==='admin');
 const order=['dashboard','deposit','withdraw','cold-storage','investing','cards','assets','copy-trading','markets','mining','trade','real-estate','subscribe','signals','connect-wallet','stake','referrals','settings','manage'];
 const ordered=order.map(path=>permitted.find(item=>item[1]===path)).filter((x):x is [string,string,LucideIcon]=>!!x);
 const go=(path:string)=>{onClose();if(path==='settings'){window.dispatchEvent(new Event('settings:open'));return}if(path!==section)navigate('/'+path+'/')};
 return <><div className={'mobile-menu '+(mobileOpen?'is-open':'')} role="dialog" aria-label="Mobile navigation" aria-hidden={!mobileOpen}>
  <div className="mobile-menu-top"><div className="mobile-identity"><img className="mobile-avatar" src="/assets/avatar-placeholder.svg" alt=""/><span><strong>{user.name}</strong><small>{user.role==='admin'?'Admin account':'User account'}</small></span></div><div className="mobile-menu-actions"><button onClick={onNotifications} aria-label="Notifications"><Bell size={20}/></button><button onClick={()=>go('settings')} aria-label="Settings"><Settings size={20}/></button><button onClick={onClose} aria-label="Close menu"><X size={20}/></button></div></div>
  <div className="mobile-menu-grid" onTouchStart={e=>setTouchX(e.touches[0].clientX)} onTouchEnd={e=>{const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>50)setSlide(delta<0?1:0)}}>{ordered.slice(slide*12,slide*12+12).map(([label,path,Icon])=><button key={path} onClick={()=>go(path)}><Icon size={20}/><span>{label}</span></button>)}</div>
 <div className="mobile-menu-dots" aria-label="Menu pages"><button aria-label="Menu page 1" className={slide===0?'active':''} onClick={()=>setSlide(0)}/><button aria-label="Menu page 2" className={slide===1?'active':''} onClick={()=>setSlide(1)}/></div>
 </div><aside className="sidebar" aria-label="Main navigation"><div className="brand"><img src={brand.logo} alt=""/><strong className={brand.site_name==='Diaspora Markets'?'default-brand-name':''}>{brand.site_name}</strong></div><nav>{groups.map(g=><div className="nav-group" key={g.name||'main'}>
 {g.name&&<button className="nav-heading" onClick={()=>setCollapsed(v=>v.includes(g.name)?v.filter(x=>x!==g.name):[...v,g.name])}>{g.name}<ChevronDown size={14} className={collapsed.includes(g.name)?'rotated':''}/></button>}
 {!collapsed.includes(g.name)&&g.items.filter(i=>i[1]!=='manage'||user.role==='admin').map(([label,path,Icon])=><button key={path} className={'nav-item '+(section===path?'active':'')} onClick={()=>go(path)}><Icon size={18} strokeWidth={1.5}/><span>{label}</span></button>)}
 </div>)}</nav><div className="sidebar-identity">{user.name}<br/><span>{user.role==='admin'?'Admin account':'User account'}</span></div></aside></>
}
