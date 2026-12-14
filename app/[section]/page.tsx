import Dashboard from '../../components/Dashboard';
export const dynamicParams=false;
export function generateStaticParams(){return ['dashboard','deposit','withdraw','assets','settings','cold-storage','cards','subscribe','signals','connect-wallet','investing','copy-trading','mining','real-estate','stake','referrals','markets','trade','manage','support'].map(section=>({section}));}
export default function SectionPage({params}:{params:{section:string}}){return <Dashboard section={params.section}/>}
