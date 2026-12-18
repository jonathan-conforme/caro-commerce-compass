import {RouteError,RouteNotFound} from '@/components/erp/route-feedback';
import {createFileRoute} from '@tanstack/react-router';
import {Dashboard} from '@/components/erp/dashboard';
import {demoOptions} from '@/components/erp/provider';
import {pageHead} from '@/lib/route-meta';
export const Route=createFileRoute('/')({validateSearch:(raw:Record<string,unknown>):{period?:string}=>({period:typeof raw['period']==='string'?raw['period']:'month'}),loader:({context})=>context.queryClient.ensureQueryData(demoOptions),head:()=>pageHead('Resumen general','El mini ERP de Caro by: ventas, inventario, clientes, sucursales y gastos en un solo lugar.'),errorComponent:RouteError,notFoundComponent:RouteNotFound,component:Home});
function Home(){const {period}=Route.useSearch();const navigate=Route.useNavigate();return <Dashboard period={period??'month'} onPeriod={value=>navigate({to:'.',search:{period:value}})}/>}
