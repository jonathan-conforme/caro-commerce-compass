import type { Database } from '@/integrations/supabase/types';
export type Product = Database['public']['Tables']['products']['Row'];
export type Customer = Database['public']['Tables']['customers']['Row'];
export type Branch = Database['public']['Tables']['branches']['Row'];
export type Expense = Database['public']['Tables']['expenses']['Row'];
export type Order = Database['public']['Tables']['orders']['Row'];
export type OrderItem = Database['public']['Tables']['order_items']['Row'];
export type Bundle = { products: Product[]; customers: Customer[]; branches: Branch[]; expenses: Expense[]; orders: Order[]; order_items: OrderItem[] };
export type Section = 'orders'|'products'|'customers'|'branches'|'expenses';
export const money = (v: number) => new Intl.NumberFormat('es-EC',{style:'currency',currency:'USD'}).format(v);
export const demoDate = '2026-12-18';
const assets='https://caro-chat-to-checkout.lovable.app/__l5e/assets-v1/';
export const demoData: Bundle = {
 products: [
  {id:'p1',name:'Kit de cuidado íntimo',sku:'CAR-KIT-01',category:'Kits',price:40,stock:24,min_stock:5,image_url:assets+'cf9f0c10-8a13-417c-aabf-5b656bb08df6/caroby-kit.jpg',created_at:demoDate},
  {id:'p2',name:'Splash pequeño',sku:'CAR-SPL-01',category:'Splash',price:9,stock:4,min_stock:5,image_url:assets+'a0f377d8-371d-4427-9a8a-6dac187dd9e1/caroby-splash-mini.jpg',created_at:demoDate},
  {id:'p3',name:'Splash mediano',sku:'CAR-SPL-02',category:'Splash',price:14,stock:38,min_stock:10,image_url:assets+'d6f8dcda-d97b-4c8d-b03c-1d10e790361e/caroby-splash-medio.jpg',created_at:demoDate},
  {id:'p4',name:'Crema corporal',sku:'CAR-CRE-01',category:'Cremas',price:12,stock:3,min_stock:5,image_url:'',created_at:demoDate},
  {id:'p5',name:'Jabón íntimo',sku:'CAR-JAB-01',category:'Cuidado íntimo',price:10,stock:18,min_stock:5,image_url:'',created_at:demoDate},
 ],
 customers: ['María Fernanda','Andrea López','Valentina Torres','Daniela Castro','Gabriela Mendoza','Sofía Jiménez','Camila Ruiz','Isabella Flores'].map((name,i)=>({id:'c'+i,name,email:'',phone:'',created_at:demoDate})).concat([{id:'cf',name:'Consumidor final',email:'',phone:'',created_at:demoDate}]),
 branches: [1,2,3].map(n=>({id:'b'+n,name:'Sucursal '+n,address:'',seller:'',created_at:demoDate})),
 expenses: [{id:'e1',description:'Reposición de empaques',amount:65,category:'Insumos',branch_id:'b1',created_at:demoDate},{id:'e2',description:'Transporte de productos',amount:28,category:'Transporte',branch_id:'b2',created_at:demoDate},{id:'e3',description:'Alquiler del local',amount:250,category:'Alquiler',branch_id:'b1',created_at:demoDate}],
 orders: Array.from({length:180},(_,i)=>({id:'CB-'+String(1042-i),customer_id:'c'+i%8,branch_id:'b'+(i%3+1),total:[40,28,18,80,42,24][i%6]??40,status:i%9===0?'Pendiente':i%7===0?'Cancelado':i%3===0?'Entregado':'Pagado',channel:i%5===0?'Tienda':'WhatsApp',created_at:`2026-12-${String(18-Math.floor(i/10)).padStart(2,'0')}T${String(10+i%8).padStart(2,'0')}:30:00Z`})),
 order_items: Array.from({length:180},(_,i)=>({id:'item'+i,order_id:'CB-'+String(1042-i),product_id:['p1','p3','p2','p1','p3','p4'][i%6]??'p1',quantity:[1,2,2,2,3,2][i%6]??1,unit_price:[40,14,9,40,14,12][i%6]??40})),
};
export function paid(status:string) { return status==='Pagado'||status==='Entregado'; }
export function orderTotal(price:number,quantity:number,stock:number) { if(!Number.isFinite(price)||price<0||!Number.isInteger(quantity)||quantity<=0) throw new Error('Ingresa una cantidad válida.'); if(quantity>stock) throw new Error('No hay suficientes existencias.'); return Math.round(price*quantity*100)/100; }
export function changeStatus(data:Bundle,id:string,status:string):Bundle { const order=data.orders.find(o=>o.id===id); if(!order) throw new Error('Pedido no encontrado.'); if(!['Pendiente','Pagado','Entregado','Cancelado'].includes(status)) throw new Error('Estado no válido.'); if(order.status==='Cancelado'&&status!=='Cancelado') throw new Error('Un pedido cancelado no se puede reabrir.'); return {...data,orders:data.orders.map(o=>o.id===id?{...o,status}:o),products:data.products.map(p=>({...p,stock:p.stock+(status==='Cancelado'&&order.status!=='Cancelado'?data.order_items.filter(item=>item.order_id===id&&item.product_id===p.id).reduce((s,item)=>s+item.quantity,0):0)}))}; }
export function summary(data:Bundle,since:string) { const orders=data.orders.filter(o=>o.created_at>=since); return {sales:orders.filter(o=>paid(o.status)).reduce((s,o)=>s+o.total,0),order_count:orders.length,customer_count:data.customers.filter(c=>c.id!=='cf').length,low_stock:data.products.filter(p=>p.stock<=p.min_stock).length,expenses:data.expenses.filter(e=>e.created_at>=since).reduce((s,e)=>s+e.amount,0),daily:Object.entries(orders.filter(o=>paid(o.status)).reduce<Record<string,number>>((a,o)=>{const d=o.created_at.slice(0,10);a[d]=(a[d]??0)+o.total;return a},{})).sort(([a],[b])=>a.localeCompare(b)).map(([day,total])=>({day,total}))}; }
