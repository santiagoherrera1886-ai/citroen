# Conciliación de noviembre — 30/11/2026

Fuente de resultados: `DataCitroen` (gid 305031002), 3.712 filas del 1 al 30 de noviembre. Presupuesto y metas: `Citroen Seguimiento 2.0` (gid 16064543), filas 11–151, mismo libro `1ku1vk57fU0_wHChmXObUaUpvw4KARMj6T1vqLpp5YBo`.

## Definición y alcance

Leads = formularios de Meta (G) + conversaciones iniciadas (P). Son eventos, no personas deduplicadas. Se reemplaza noviembre del extracto anual con el corte más reciente de DataCitroen; nunca se anexan ambos cortes. Enero–octubre conserva exactamente sus totales anteriores.

| Alcance | Inversión COP | Leads |
| --- | ---: | ---: |
| Seis modelos de vehículos, igual al seguimiento | 84.150.221 | 18.211 |
| Posventa Takata, mostrado por separado | 1.877.717 | 3 |
| Fuente completa de noviembre | 86.027.938 | 18.214 |

El resumen comercial tiene presupuesto de $86.000.000, meta de 12.370 eventos, CPL de $4.620,85 y cumplimiento del 147,2191%. Los totales crudos, incluidas las actividades fuera del portafolio, se conservan en los archivos fuente.

## Correcciones en Sheets

- DataCitroen Q2: fórmula matricial G + P para todas las filas con fecha, en reemplazo de fórmulas incompletas.
- Seguimiento AF11:AF151: SUMIFS por campaña y fechas; Calle 13, Calle 26 y Calle 72 se relacionan por conjunto en las filas 102–116.
- AK11:AK151: inversión real N / leads AF de la misma fila.
- AJ11:AJ151: presupuesto L / meta AG de la misma fila.
- D161:D166: suma de las metas AG por modelo; elimina discrepancias en Basalt y Aircross.

Se preservaron formatos y datos originales de Meta. El total anterior del seguimiento era 14.391; faltaban 3.820 eventos por fórmulas Q incompletas (3.724), valores manuales AF (78) y filas con alcance de solo formularios (18). Los insights anteriores citaban un corte distinto de 14.365; no debe confundirse con el total observado antes de la corrección.

## Dashboard

- `data/november-reconciliation.json` conserva el cruce exacto por campaña/conjunto y fila del seguimiento.
- Las metas de noviembre por modelo/sede son las del seguimiento. Las distribuciones históricas de enero–octubre continúan identificadas como referencias.
- Los gráficos, tarjetas, tabla y CPL del Resumen comparten el alcance de vehículos. La actividad adicional queda visible junto a los indicadores.
- Los insights operativos se recalculan para este corte mensual. Los valores A/B y la lectura demográfica permanecen atribuidos al experimento original compartido por el equipo; el archivo diario no incluye el desglose necesario para revalidarlo.
- Una sincronización antigua basada solo en el archivo anual no puede reemplazar este corte conciliado. No se afirma que la conexión automática ya haya sido actualizada.

## Reproducibilidad

`scripts/reconcile-tracking.mjs` recibe tres exportaciones JSON: tabla anual completa, `DataCitroen!A1:P3713` y `Citroen Seguimiento 2.0!A10:AL167` corregido. Comprueba identidades únicas, cobertura comercial, totales por fila y resumen, y preservación del histórico antes de escribir los archivos.

Verificado con `scripts/verify.cjs`, `scripts/smoke-planning.cjs`, `scripts/test-november-regression.cjs` y `node --test scripts/test-campaign-feed.cjs`. La regresión contrasta presupuesto, meta, inversión y leads de los seis modelos, filtros diarios y sedes, y evita volver a cargar un corte anual desactualizado.
