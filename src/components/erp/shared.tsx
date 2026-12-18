import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from '@/components/ui/select';
import {ArrowUpRight,Package,Plus} from 'lucide-react';
import {money,type Product} from '@/lib/erp-data';
export function Choice({value,onChange,options,label}:{value:string;onChange:(v:string)=>void;options:{value:string;label:string}[];label:string}){return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label}><SelectValue placeholder={label}/></SelectTrigger><SelectContent>{options.map(o=><SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>}
export function Status({value}:{value:string}){return <span className={'status status-'+value.toLowerCase()}><span/>{value}</span>}
export function ProductImage({product}:{product:Product}){return product.image_url?<img className="product-thumb" src={product.image_url} alt={product.name} loading="lazy"/>:<span className="product-thumb product-placeholder"><Package size={22}/></span>}
export function PageHeading({title,description,action,onAction}:{title:string;description:string;action?:string;onAction?:()=>void}){return <div className="page-heading"><div><div className="eyebrow">TU NEGOCIO, EN UN SOLO LUGAR</div><h1>{title}</h1><p>{description}</p></div>{action&&<button className="btn primary" onClick={onAction}><Plus size={17}/>{action}</button>}</div>}
export function Empty({text='No hay registros todavía.'}:{text?:string}){return <div className="empty"><Package size={32}/><h3>{text}</h3><p>Crea tu primer registro para empezar.</p></div>}
export function SalesAmount({value}:{value:number}){return <strong>{money(value)}</strong>}
export {ArrowUpRight};
