# Versiones de programa y recibos de Stripe

## Antes de integrar

La aplicación de esta rama requiere ambas migraciones. La versión anterior inserta el
programa nuevo antes de archivar el anterior: el índice de versión vigente impide
esa secuencia. Pausar la generación y los ajustes durante la transición, incluidos
los check-ins que generan programas. Esperar a que terminen las peticiones en curso.

1. Verificar el proyecto Supabase y una copia recuperable. Confirmar que no hay
   duplicados con estas consultas de solo lectura. Si devuelven filas, detenerse
   y revisar el historial; nunca seleccionar automáticamente un plan ganador.

```sql
select cliente_id, version, count(*) from public.programas_generados
group by cliente_id, version having count(*) > 1;
select cliente_id, count(*) from public.programas_generados where vigente
group by cliente_id having count(*) > 1;
```

2. Ensayar primero en un entorno aislado. Ejecutar `20261218_program_versions.sql`
   y `20261219_thyroid_payments.sql` en orden, con autorización de cambios de
   permisos. Verificar el acceso de `service_role`, el rechazo de `anon` y
   `authenticated`, y que PostgREST reconoce la función. Evitar ejecutar la
   vista previa contra la base de producción antes de la migración.
3. Desplegar la aplicación, probar generación y ajuste con un cliente de prueba
   y un evento de Stripe en modo test. Confirmar una versión vigente, un recibo
   por sesión y una bienvenida aunque se repita el evento. Reanudar las escrituras.
4. Si hay que volver al código anterior, mantener la pausa. El índice parcial
   `current_program_per_client` es incompatible con ese código. Revisar la
   reversión con el responsable de la base antes de retirar restricciones.
   Conservar los recibos y el historial de versiones.

## Conciliación

Los importes están en céntimos. La cuota 0 indica pago único. La tabla registra
los nuevos eventos de pago; las notas anteriores no permiten reconstruir el
importe ni el identificador de Stripe. Las marcas se mantienen por compatibilidad.
Un pago confirmado puede estar registrado aunque falle la activación posterior:
reprocesar el evento original tras corregir la causa.

```sql
select application_id, installment, count(*) from public.thyroid_payments
group by application_id, installment having count(*) > 1;
select id from public.asesoria_solicitudes
where strpos(notas, '[payment:installments:2_sending:') > 0;
```

Una reserva de correo persistente puede indicar una entrega sin confirmar.
Comprobar el segundo cobro en Stripe y la entrega en el proveedor antes de
modificarla. Si se entregó, sustituir únicamente la reserva por
`[payment:installments:2_sent]`. Si se confirma el rechazo y la cuota sigue
pendiente, retirar solo esa reserva para el próximo cron. No reenviar en caso
de duda. Comprobar que las notas no cambiaron durante la revisión.

## Prueba local

Con `PG_BIN` apuntando al directorio de binarios de PostgreSQL, ejecutar
`node --test tests/integration/program-versions.test.mjs`. Crea y destruye
un clúster temporal en loopback con datos ficticios. El ensayo de restauración
cubre las tablas de prueba, no una copia real del proyecto.
