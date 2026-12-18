import {useRouter,Link,type ErrorComponentProps} from '@tanstack/react-router';
export function RouteError({reset}:ErrorComponentProps){const router=useRouter();return <div className="empty"><h2>No se pudo cargar la información.</h2><p>Verifica tu conexión y vuelve a intentar.</p><button className="btn primary" onClick={()=>{void router.invalidate();reset()}}>Volver a intentar</button></div>}
export function RouteNotFound(){return <div className="empty"><h2>No encontramos esta página.</h2><Link className="btn" to="/">Volver al resumen</Link></div>}
