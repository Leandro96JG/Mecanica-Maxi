# Lógica de Negocio y Flujo de Presupuestos (Tuulapp + La Rioja)
**Proyecto:** Mecanica-Maxi (Mecánica Gordillo)  
**Versión:** 1.0.0  
**Dominio:** Taller Mecánico Integral, Presupuestación Dual y Aprobación Remota  

---

## 1. Identificación y Numeración de Órdenes

Toda orden generada en el sistema posee un código correlativo inmutable con formato:
`#YYYYMMDDXXXX`

Donde:
- `YYYY`: Año de emisión (ej: `2026`).
- `MM`: Mes a dos dígitos (`01` a `12`).
- `DD`: Día de creación (`01` a `31`).
- `XXXX`: Secuencia numérica incremental diaria reiniciada a `0001` a las 00:00 hs (zona horaria `America/Argentina/La_Rioja`).
- **Ejemplo:** `#202610250001` corresponde a la primera orden creada el 25 de Octubre de 2026.

---

## 2. Validación de Dominios y Patentes en Argentina

El sistema da soporte y valida con expresiones regulares estrictas el parque automotor argentino:

1. **Formato Histórico / Tradicional (hasta 2016):**
   - Autos: `^[A-Z]{3}\s?[0-9]{3}$` (Ejemplos: `ABC 123`, `FLK-892`).
   - Motos: `^[0-9]{3}\s?[A-Z]{3}$` (Ejemplos: `123 ABC`, `941-KLP`).
2. **Formato Mercosur (desde 2016):**
   - Autos y Utilitarios: `^[A-Z]{2}\s?[0-9]{3}\s?[A-Z]{2}$` (Ejemplos: `AD 482 TL`, `AF-120-ZZ`).
   - Motos: `^[A-Z]{1}\s?[0-9]{3}\s?[A-Z]{3}$` (Ejemplos: `A 012 BCD`, `A-456-FGH`).
3. **Bandera de Excepción:**
   - Campo booleano `sin_patente_en_tramite: boolean`.
   - Si está activo, el sistema genera un identificador provisional `TRAM-XXXXXX` y exige como obligatorio el número de chasis o cuadro (VIN) o modelo descriptivo.

---

## 3. Fichero Histórico de Vehículos y Métricas Mensuales

1. **Entidad Vehículo como Eje Histórico:**
   - La patente normalizada es la clave de agrupación del vehículo.
   - El fichero almacena: Marca, Modelo, Año, Tipo (Auto, Moto, Camioneta, Utilitario), Combustible, Historial de Kilometrajes, Registro de Clientes/Titulares asociados, Galería histórica de fotos de recepción y todas las Órdenes de Servicio pasadas.
2. **Telemetría y Control de Gestión Mensual:**
   - El taller de Maxi requiere visibilidad inmediata del rendimiento del mes calendario actual y meses anteriores:
     - **Vehículos Ingresados en el Mes:** Cantidad total de órdenes registradas en el período.
     - **Vehículos en Taller (WIP - Work in Progress):** Autos/motos actualmente en boxes o diagnóstico.
     - **Vehículos Entregados / Completados:** Reparaciones finalizadas con conformidad.
     - **Monto Cotizado Total vs. Monto Aprobado Real:** Métrica financiera clave para medir efectividad de presupuesto y venta de repuestos.

---

## 4. Estructura de Presupuesto Dual e Interactivo (Inspirado en Tuulapp)

Un presupuesto de servicio no es una lista plana de precios, sino una estructura jerárquica con capacidad de aprobación selectiva:

```
ORDEN DE SERVICIO (#202610250001)
  ├── MOTIVO DE INGRESO 1: "Service Periódico 10.000 KM" [ESTADO: APROBADO]
  │     ├── Ítem 1 (Repuesto): Filtro de Aceite Original ($ 12.000)
  │     ├── Ítem 2 (Repuesto): Aceite Sintético 5W30 4L ($ 48.000)
  │     └── Ítem 3 (Mano de obra): Mano de obra cambio de fluidos ($ 20.000)
  ├── MOTIVO DE INGRESO 2: "Frenos Delanteros" [ESTADO: RECHAZADO]
  │     ├── Ítem 1 (Repuesto): Pastillas de Freno Cerámicas ($ 55.000)
  │     └── Ítem 2 (Mano de obra): Rectificado de Discos y Colocación ($ 35.000)
  └── MOTIVO DE INGRESO 3: "Alineación y Balanceo" [ESTADO: APROBADO]
        └── Ítem 1 (Mano de obra): Alineación láser + 4 balanceos ($ 25.000)
```

### Reglas de Cálculo en Dos Columnas:
1. **Presupuesto Cotizado (100%):** Suma total de todos los motivos e ítems cotizados por el taller, independientemente de la decisión del cliente.
2. **Presupuesto Aprobado (Dinámico):** Suma de los motivos e ítems que el cliente ha marcado como `APROBADO`.
3. **Campos de cada Ítem:**
   - `tipo`: `'MANO_DE_OBRA'` | `'REPUESTO'`
   - `descripcion`: Texto descriptivo (ej: "Bomba de agua Gates")
   - `precio_unitario`: Importe en ARS
   - `cantidad`: Valor numérico (ej: 1, 4.5 litros)
   - `descuento_porcentaje`: Descuento comercial aplicado (0 a 100%)
   - `base_imponible`: `(precio_unitario * cantidad) * (1 - descuento_porcentaje / 100)`
   - `impuesto_porcentaje`: IVA o retención aplicable (ej: 21% o 0% para consumidor final según condición)
   - `subtotal`: Base imponible + cálculo de impuestos
4. **Selector Maestro:** Checkbox interactivo `"Aprobar todo el presupuesto"` que selecciona simultáneamente todos los motivos de la orden.

---

## 5. Vista Pública de Orden para el Cliente (`/orden/:hash` - Sin Login)

Para garantizar cero fricción al cliente en La Rioja:
1. **Acceso Seguro por Token Hash:**
   - El cliente recibe un enlace único tipo `https://mecanicagordillo.ar/orden/a8f9c1d2e3...` por WhatsApp o SMS.
   - No requiere usuario ni contraseña.
2. **Cabecera del Taller y Vehículo:**
   - Membrete oficial de **Mecánica Gordillo** (Dirección, Teléfono, CUIT, WhatsApp).
   - Ficha del auto: Patente, Marca, Modelo, Año y Kilometraje registrado al ingreso.
3. **Galería de Evidencias de Recepción:**
   - Fotografías tomadas por el mecánico al recibir el auto (golpes previos, estado del motor, tablero encendido, nivel de combustible).
4. **Desglose de Diagnóstico y Presupuesto Interactivo:**
   - El cliente puede desplegar cada motivo de ingreso, ver el diagnóstico de Maxi y los repuestos necesarios.
   - Interruptor / Checkbox en cada motivo para aprobarlo o rechazarlo de forma independiente.
5. **Canvas de Firma Digital Táctil:**
   - Componente interactivo que permite al cliente firmar con el dedo sobre la pantalla de su smartphone.
   - Acciones de confirmación:
     - **BOTÓN VERDE "SÍ, APRUEBO EL TRABAJO":** Valida la presencia de firma en el canvas, congela la selección de motivos aprobados, guarda la firma y envía notificación instantánea al taller.
     - **BOTÓN GRIS "NO, CONSULTAR CON EL TALLER":** Abre un chat de WhatsApp con el asesor técnico indicando las dudas sobre el presupuesto.
6. **Descarga de PDF:** Botón para generar y descargar en el acto el presupuesto formal o comprobante de entrega en formato PDF con la firma incrustada.
