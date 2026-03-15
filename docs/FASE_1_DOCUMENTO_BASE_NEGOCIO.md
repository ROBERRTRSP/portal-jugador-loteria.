# FASE 1 — DOCUMENTO BASE DEL NEGOCIO
## Sistema de banca de lotería dominicana online
## Paneles: Administrador, Cajero y Jugador

---

# 1. OBJETIVO DEL SISTEMA

Construir una plataforma de banca de lotería dominicana online con tres paneles principales:

- Panel de Administrador
- Panel de Cajero
- Panel de Jugador

El sistema debe permitir:

- administrar cajeros
- registrar jugadores
- vender y registrar jugadas
- generar tickets
- calcular premios
- calcular comisiones
- controlar exposición por número o combinación
- restringir jugadas según límites
- llevar conciliación diaria
- liquidar cajeros semanalmente
- registrar auditoría completa
- operar de forma segura, auditable y escalable

---

# 2. ACTORES DEL SISTEMA

## 2.1 Administrador
Es el responsable total de la banca.

### Funciones:
- crear cajeros
- editar cajeros
- activar o suspender cajeros
- definir comisiones
- crear o editar loterías
- definir pagos por tipo de jugada
- definir límites por número o combinación
- aprobar pagos
- revisar premios
- revisar reportes
- ver exposición global
- bloquear jugadas manualmente
- revisar conciliaciones
- aprobar liquidaciones semanales
- revisar auditoría
- modificar configuraciones del sistema

### Responsabilidad:
- asume todo el riesgo financiero
- paga premios
- controla la exposición de la banca
- valida cierres y movimientos sensibles

---

## 2.2 Cajero
Es un usuario operativo.

### Funciones:
- crear jugadores
- editar datos básicos de jugadores
- registrar jugadas
- generar tickets
- vender jugadas en nombre de jugadores
- consultar sus jugadores
- consultar sus tickets
- consultar su comisión
- consultar su liquidación semanal
- consultar sus movimientos operativos

### Restricciones:
- no puede cambiar pagos de jugadas
- no puede cambiar límites globales
- no puede aprobar liquidaciones
- no puede borrar tickets cerrados
- no puede alterar auditoría
- no puede modificar comisiones si no tiene permiso específico

---

## 2.3 Jugador
Es el usuario final que realiza apuestas.

### Funciones:
- registrarse o ser registrado por un cajero
- iniciar sesión
- realizar jugadas
- ver tickets
- ver historial
- ver resultados
- ver premios
- ver perfil

### Restricciones:
- no puede modificar jugadas cerradas
- no puede alterar resultados
- no puede cambiar pagos o límites
- no puede acceder a datos de otros jugadores

---

# 3. MODELO GENERAL DEL NEGOCIO

## 3.1 Principio clave
La banca no se controla por tickets aislados, sino por la exposición global de todas las jugadas acumuladas.

## 3.2 Regla financiera central
El administrador asume:
- premios
- exposición
- riesgo
- liquidaciones
- conciliaciones

El cajero gana comisión por la actividad generada, según la configuración del sistema.

## 3.3 Regla operativa central
Toda acción sensible debe quedar registrada en auditoría.

---

# 4. MÓDULOS DEL SISTEMA

## 4.1 Panel Administrador
- Dashboard
- Nueva Venta
- Jugadores
- Cajeros
- Tickets
- Reportes
- Financiero
- Auditoría
- Restricciones y Exposición
- Configuración
- Resultados
- Datos de Ejemplo

## 4.2 Panel Cajero
- Dashboard de cajero
- Crear jugador
- Vender jugadas
- Tickets
- Mis jugadores
- Mi comisión
- Mi liquidación
- Mi historial

## 4.3 Panel Jugador
- Dashboard del jugador
- Nueva jugada
- Mis tickets
- Historial
- Resultados
- Premios
- Perfil

---

# 5. TIPOS DE JUGADA

El sistema debe soportar como mínimo:

- Quiniela
- Palé
- Tripleta
- Super Palé

También debe quedar preparado para:
- Quinielón
- variantes especiales
- pagos personalizados por lotería

---

# 6. PAGOS POR TIPO DE JUGADA

Estos pagos deben ser configurables desde el panel administrador.

## Configuración base recomendada:
- Quiniela 1er premio = 60x
- Quiniela 2do premio = 8x
- Quiniela 3er premio = 4x
- Palé 1ro-2do = 1000x
- Palé 1ro-3ro = 1000x
- Palé 2do-3ro = 100x
- Tripleta exacta = configurable
- Tripleta parcial 2 de 3 = configurable
- Super Palé = configurable

## Regla:
Los pagos pueden configurarse:
- globalmente
- por lotería
- por fecha de vigencia

---

# 7. REGLAS DE CREACIÓN DE USUARIOS

## 7.1 Creación de Cajero
Solo el administrador puede crear cajeros.

### Datos mínimos:
- nombre completo
- teléfono
- usuario
- contraseña temporal
- comisión %
- estado
- día de cierre semanal
- hora de corte
- observaciones

## 7.2 Creación de Jugador
Puede ser creado por:
- administrador
- cajero

### Datos mínimos:
- nombre
- teléfono
- usuario o identificador
- contraseña si aplica
- estado
- cajero asociado
- observaciones

### Regla:
Todo jugador debe quedar asociado a un cajero creador, salvo creación directa por administrador.

---

# 8. FLUJO PRINCIPAL DE OPERACIÓN

## 8.1 Flujo: crear cajero
1. Administrador entra al módulo de cajeros
2. Crea cajero
3. El sistema valida que no exista usuario repetido
4. Se guarda el cajero
5. Se registra auditoría
6. Se inicializan sus parámetros:
   - comisión
   - estado
   - día de cierre
   - hora de corte

## 8.2 Flujo: crear jugador
1. Cajero o admin entra al módulo de jugadores
2. Registra jugador
3. El sistema valida datos básicos
4. Se asigna el jugador al cajero creador
5. Se guarda el jugador
6. Se registra auditoría

## 8.3 Flujo: registrar jugada
1. Cajero o jugador inicia proceso de apuesta
2. Selecciona lotería
3. Selecciona tipo de jugada
4. Introduce números
5. Introduce monto
6. El sistema valida:
   - horario
   - estado de la lotería
   - restricciones
   - límites
   - exposición
7. Si la jugada es válida:
   - se agrega al ticket
8. Si no es válida:
   - se rechaza
   - se muestra motivo

## 8.4 Flujo: generar ticket
1. El ticket agrupa una o varias jugadas
2. Se calcula el total
3. Se genera identificador único
4. Se marca estado inicial
5. Se guarda ticket y detalle
6. Se registra auditoría

## 8.5 Flujo: cargar resultados
1. Administrador entra al módulo de resultados
2. Carga resultados por lotería
3. El sistema valida formato
4. Se actualizan jugadas ganadoras
5. Se calcula premio correspondiente
6. Se actualizan tickets
7. Se generan premios pendientes
8. Se registra auditoría

## 8.6 Flujo: pagar premio
1. Administrador o usuario autorizado revisa premio
2. Verifica ticket y estado
3. Confirma pago
4. El sistema actualiza estado
5. Registra movimiento financiero
6. Registra auditoría

## 8.7 Flujo: pago de comisión
1. El administrador revisa comisión del cajero
2. Ve comisión generada, pagada y pendiente
3. Registra pago total o parcial
4. El sistema actualiza saldo pendiente
5. Se registra movimiento financiero
6. Se registra auditoría

## 8.8 Flujo: conciliación diaria
1. Administrador selecciona fecha
2. El sistema calcula saldo esperado
3. Administrador introduce saldo real
4. El sistema calcula diferencia
5. Se agregan observaciones
6. Se guarda conciliación
7. Se aprueba o deja pendiente
8. Se registra auditoría

## 8.9 Flujo: liquidación semanal por cajero
1. Cada cajero tiene día de cierre y hora de corte
2. El sistema toma el período desde el cierre anterior
3. Calcula:
   - total recargado
   - total jugado
   - premios pagados
   - comisión generada
   - comisión pagada
   - comisión pendiente
   - balance por entregar
4. Se genera liquidación semanal
5. El administrador revisa
6. Aprueba o ajusta
7. Se registra auditoría

---

# 9. REGLAS DE TICKETS

## 9.1 Estados de ticket
- pendiente
- validado
- ganador
- perdedor
- cancelado
- pagado parcialmente si aplica
- pagado

## 9.2 Reglas
- un ticket puede contener múltiples jugadas
- cada ticket debe tener identificador único
- un ticket no debe editarse libremente después del cierre
- cualquier anulación debe requerir motivo
- cualquier anulación debe quedar en auditoría

---

# 10. REGLAS DE RESULTADOS Y PREMIOS

## 10.1 Regla de cálculo de premio
El premio depende de:
- tipo de jugada
- lotería
- multiplicador configurado
- resultado oficial

## 10.2 Fórmulas base

### Quiniela
- premio_quiniela = monto x multiplicador_posición

### Palé
- premio_pale = monto x multiplicador_combinación

### Tripleta
- premio_tripleta = monto x multiplicador_tripleta

### Super Palé
- premio_super_pale = monto x multiplicador_super_pale

## 10.3 Estados de premio
- pendiente
- aprobado
- pagado
- rechazado
- anulado

---

# 11. REGLAS DE COMISIÓN

## 11.1 Regla general
La comisión del cajero debe calcularse según la actividad generada, no como valor fijo manual.

## 11.2 Fórmula principal
- comision_generada = total_jugado x porcentaje_comision

## 11.3 Fórmulas auxiliares
- comision_pendiente = comision_generada - comision_pagada

## 11.4 Reglas
- la comisión debe ser visible por cajero
- debe poder pagarse parcial o total
- todo pago debe quedar auditado
- usuarios con 0% comisión no deben figurar como comisionables

---

# 12. REGLAS DE EXPOSICIÓN Y RESTRICCIONES

## 12.1 Principio
La exposición debe medirse de forma global, acumulando todas las jugadas iguales entre todos los jugadores.

## 12.2 Agrupación global
### Quiniela
Se agrupa por número.

### Palé
Se agrupa por combinación.

### Tripleta
Se agrupa por combinación.

### Super Palé
Se agrupa por combinación.

## 12.3 Fórmulas clave
- total_apostado_global = suma de montos de la misma jugada
- pago_potencial = total_apostado_global x factor_de_pago
- exposicion_neta = pago_potencial - total_apostado_global

## 12.4 Restricciones
El administrador puede definir:
- límite de venta
- límite de exposición
- restricción global
- restricción por lotería
- restricción por horario
- restricción por cajero si aplica

## 12.5 Estados de restricción
- disponible
- atención
- cerca del límite
- bloqueada por venta
- bloqueada por exposición
- bloqueada manualmente

## 12.6 Alertas
El sistema debe alertar cuando:
- una jugada supere 70% del límite
- una jugada supere 90% del límite
- una jugada llegue al 100%
- una jugada entre al top de exposición

---

# 13. REGLAS DEL DASHBOARD DE RIESGO

## 13.1 El dashboard de riesgo debe mostrar:
- top 20 quiniela
- top 20 palé
- top 20 tripleta
- top 20 super palé
- jugada más expuesta por tipo
- mayor pago potencial
- mayor exposición neta
- jugadas bloqueadas
- jugadas cerca del límite

## 13.2 Regla importante
No debe priorizar ticket individual.
Debe priorizar acumulación global por jugada.

---

# 14. REGLAS FINANCIERAS

## 14.1 Estado de caja
Debe mostrar:
- saldo inicial
- ventas del día
- recargas del día
- premios pagados
- premios pendientes
- comisiones generadas
- comisiones pagadas
- comisiones pendientes
- ajustes
- saldo esperado
- saldo real
- diferencia

## 14.2 Fórmula de conciliación
- saldo_esperado = saldo_inicial + ventas + recargas - premios_pagados - comisiones_pagadas +/- ajustes

- diferencia = saldo_real - saldo_esperado

## 14.3 Estados de conciliación
- borrador
- pendiente
- conciliado
- con diferencia
- aprobado
- reabierto
- rechazado

---

# 15. REGLAS DE LIQUIDACIÓN SEMANAL DEL CAJERO

## 15.1 Configuración por cajero
Cada cajero debe tener:
- día de cierre semanal
- hora de corte
- estado de liquidación
- próxima liquidación
- última liquidación

## 15.2 Cálculo de liquidación
La liquidación semanal debe mostrar:
- período desde
- período hasta
- total recargado
- total jugado
- premios pagados
- comisión generada
- comisión pagada
- comisión pendiente
- ajustes
- balance por entregar
- diferencia si aplica

## 15.3 Fórmula base de balance
- balance_por_entregar = total_recargado - premios_pagados - comision_pagada +/- ajustes

## 15.4 Estados
- borrador
- pendiente
- cerrada
- pagada
- parcial
- vencida
- reabierta

---

# 16. REGLAS DE AUDITORÍA

## 16.1 Toda acción sensible debe registrar:
- quién hizo la acción
- rol
- fecha
- hora
- módulo
- acción
- entidad afectada
- monto si aplica
- antes / después si aplica
- IP si aplica
- dispositivo si aplica
- observación

## 16.2 Acciones auditables mínimas
- login
- logout
- crear cajero
- editar cajero
- crear jugador
- editar jugador
- crear ticket
- anular ticket
- pagar premio
- cambiar comisión
- pagar comisión
- cambiar límites
- bloquear jugada
- guardar conciliación
- aprobar conciliación
- reabrir conciliación
- generar liquidación
- aprobar liquidación
- reabrir liquidación
- exportar reportes sensibles
- cambiar configuración de pagos

---

# 17. REGLAS DE PERMISOS

## 17.1 Administrador
Puede:
- ver y editar todo
- aprobar todo
- pagar comisiones
- cerrar y reabrir
- cambiar límites
- cambiar pagos
- auditar

## 17.2 Cajero
Puede:
- crear jugadores
- registrar jugadas
- ver sus tickets
- ver su comisión
- ver su liquidación
- ver su historial

No puede:
- cambiar pagos
- cambiar límites globales
- aprobar cierres
- ver auditoría global

## 17.3 Jugador
Puede:
- crear jugadas
- ver tickets
- ver historial
- ver premios
- editar perfil básico

No puede:
- ver datos de otros
- tocar configuración
- tocar auditoría
- tocar límites

---

# 18. ESTADOS GLOBALES IMPORTANTES

## 18.1 Estados de usuario
- activo
- inactivo
- suspendido
- bloqueado

## 18.2 Estados de ticket
- pendiente
- validado
- ganador
- perdedor
- cancelado
- pagado

## 18.3 Estados de jugada
- registrada
- cerrada
- ganadora
- perdedora
- anulada

## 18.4 Estados de comisión
- generada
- parcial
- pagada
- pendiente

## 18.5 Estados de liquidación
- borrador
- pendiente
- cerrada
- pagada
- parcial
- vencida
- reabierta

## 18.6 Estados de alerta
- atención
- riesgo alto
- riesgo crítico

---

# 19. MÓDULOS QUE DEBEN SER CONFIGURABLES

El administrador debe poder editar desde panel:

- pagos por tipo de jugada
- pagos por lotería
- comisiones por cajero
- loterías activas
- horarios de cierre
- límites por número
- límites por combinación
- límites de exposición
- umbrales de alerta
- día de cierre por cajero
- hora de corte por cajero

---

# 20. REPORTES CLAVE DEL SISTEMA

## 20.1 Reportes administrativos
- ventas del día
- ventas por semana
- ventas por mes
- premios pagados
- comisiones
- balances
- jugadores activos
- cajeros activos

## 20.2 Reportes de exposición
- top 20 quiniela
- top 20 palé
- top 20 tripleta
- top 20 super palé
- mayor pago potencial
- mayor exposición neta
- jugadas bloqueadas

## 20.3 Reportes financieros
- conciliaciones
- movimientos
- pagos de premios
- pagos de comisión
- liquidaciones semanales

---

# 21. DECISIONES TÉCNICAS DE NEGOCIO

## 21.1 Fuente de verdad
La base de datos es la fuente única de verdad.

## 21.2 Regla de seguridad
Ningún cálculo crítico debe depender solo del frontend.

## 21.3 Regla de consistencia
Premios, comisiones, exposición y conciliaciones deben calcularse en backend.

## 21.4 Regla de trazabilidad
Toda modificación sensible debe quedar auditada.

---

# 22. CASOS DE USO MÍNIMOS

## Caso 1
Admin crea cajero

## Caso 2
Cajero crea jugador

## Caso 3
Jugador o cajero registra ticket con varias jugadas

## Caso 4
Sistema valida límites y exposición antes de aceptar jugadas

## Caso 5
Admin carga resultados

## Caso 6
Sistema calcula premios

## Caso 7
Admin paga premio

## Caso 8
Sistema calcula comisión del cajero

## Caso 9
Admin paga comisión parcial o total

## Caso 10
Sistema genera conciliación diaria

## Caso 11
Sistema genera liquidación semanal por cajero

## Caso 12
Sistema dispara alerta por exposición

---

# 23. FÓRMULAS RESUMIDAS

**Convención de moneda:** Todos los montos se expresan en la misma unidad (puntos, pts). Opcional: 1 USD = 100 pts para conversión en reportes.

## Premio
- premio = monto x multiplicador

## Comisión generada
- comision_generada = total_jugado x porcentaje_comision

## Comisión pendiente
- comision_pendiente = comision_generada - comision_pagada

## Total apostado global
- total_apostado_global = suma de todos los montos de la misma jugada

## Pago potencial
- pago_potencial = total_apostado_global x factor_pago

## Exposición neta
- exposicion_neta = pago_potencial - total_apostado_global

## Saldo esperado
- saldo_esperado = saldo_inicial + ventas + recargas - premios_pagados - comisiones_pagadas +/- ajustes

## Diferencia
- diferencia = saldo_real - saldo_esperado

## Balance por entregar
- balance_por_entregar = total_recargado - premios_pagados - comision_pagada +/- ajustes

---

# 24. CRITERIOS DE ÉXITO DE LA FASE 1

La Fase 1 estará completa cuando:

- las reglas del negocio estén definidas
- los actores estén claros
- los flujos estén claros
- las fórmulas estén claras
- los estados estén claros
- los permisos estén claros
- el sistema se pueda traducir a base de datos y backend sin ambigüedad

---

# 25. INSTRUCCIÓN PARA LA FASE 2

A partir de este documento, la siguiente fase debe ser:

- diseñar la base de datos completa
- crear el esquema SQL
- definir relaciones
- definir tablas de auditoría
- definir tablas financieras
- definir tablas de exposición y restricciones
- preparar estructura para backend modular
