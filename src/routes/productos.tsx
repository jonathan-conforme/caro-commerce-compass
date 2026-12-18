import {RouteError,RouteNotFound} from '@/components/erp/route-feedback';
import {createFileRoute} from '@tanstack/react-router';
import {Listing} from '@/components/erp/listing';
import {demoOptions} from '@/components/erp/provider';
import {pageHead,listSearch} from '@/lib/route-meta';
export const Route=createFileRoute('/productos')({validateSearch:listSearch,loader:({context})=>context.queryClient.ensureQueryData(demoOptions),head:()=>pageHead('Productos e inventario','Gestiona productos, precios y existencias de Caro by.'),errorComponent:RouteError,notFoundComponent:RouteNotFound,component:Page});
function Page(){const search=Route.useSearch();const navigate=Route.useNavigate();return <Listing section="products" q={search.q??''} status={search.status??''} page={search.page??1} onFilter={changes=>navigate({to:'.',search:prev=>({...prev,...changes}),replace:true})}/>}
