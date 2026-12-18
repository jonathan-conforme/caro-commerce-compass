import {describe,it,expect} from 'vitest';
import {orderTotal,changeStatus,demoData,summary} from '@/lib/erp-data';
describe('Reglas de ventas e inventario',()=>{
 it('calcula el precio por la cantidad',()=>expect(orderTotal(14,2,10)).toBe(28));
 it('no permite vender más existencias de las disponibles',()=>expect(()=>orderTotal(9,6,4)).toThrow());
 it('no permite cantidades negativas o fraccionadas',()=>{expect(()=>orderTotal(9,-1,4)).toThrow();expect(()=>orderTotal(9,1.5,4)).toThrow()});
 it('devuelve existencias al cancelar una sola vez',()=>{const next=changeStatus(demoData,'CB-1042','Cancelado');expect(next.products[0]?.stock).toBe(25);expect(changeStatus(next,'CB-1042','Cancelado').products[0]?.stock).toBe(25)});
 it('no reabre pedidos cancelados',()=>expect(()=>changeStatus(changeStatus(demoData,'CB-1042','Cancelado'),'CB-1042','Pagado')).toThrow());
 it('suma únicamente ventas pagadas o entregadas',()=>{expect(summary({...demoData,orders:[{...demoData.orders[0]!,total:40,status:'Pagado'},{...demoData.orders[1]!,total:80,status:'Pendiente'},{...demoData.orders[2]!,total:20,status:'Cancelado'}]},'2026-12-01').sales).toBe(40)});
});
