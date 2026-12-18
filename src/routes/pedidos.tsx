import {RouteError,RouteNotFound} from '@/components/erp/route-feedback';
import {createFileRoute} from '@tanstack/react-router';
import {Listing} from '@/components/erp/listing';
import {demoOptions} from '@/components/erp/provider';
import {pageHead,listSearch} from '@/lib/route-meta';
export const Route=createFileRoute('/pedidos')({validateSearch:listSearch,loader:({context})=>context.queryClient.ensureQueryData(demoOptions),head:()=>pageHead('Ventas y pedidos','Gestiona los pedidos y estados de venta de Caro by.'),errorComponent:RouteError,notFoundComponent:RouteNotFound,component:Page});
function Page(){const search=Route.useSearch();const navigate=Route.useNavigate();return <Listing section="orders" q={search.q??''} status={search.status??''} page={search.page??1} onFilter={changes=>navigate({to:'.',search:prev=>({...prev,...changes}),replace:true})}/>}
