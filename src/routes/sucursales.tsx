import {RouteError,RouteNotFound} from '@/components/erp/route-feedback';
import {createFileRoute} from '@tanstack/react-router';
import {Listing} from '@/components/erp/listing';
import {demoOptions} from '@/components/erp/provider';
import {pageHead,listSearch} from '@/lib/route-meta';
export const Route=createFileRoute('/sucursales')({validateSearch:listSearch,loader:({context})=>context.queryClient.ensureQueryData(demoOptions),head:()=>pageHead('Sucursales','Organiza los puntos de venta y las vendedoras de Caro by.'),errorComponent:RouteError,notFoundComponent:RouteNotFound,component:Page});
function Page(){const search=Route.useSearch();const navigate=Route.useNavigate();return <Listing section="branches" q={search.q??''} status={search.status??''} page={search.page??1} onFilter={changes=>navigate({to:'.',search:prev=>({...prev,...changes}),replace:true})}/>}
