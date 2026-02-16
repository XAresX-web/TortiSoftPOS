# 🌮 TortillaPOS - Sistema de Punto de Venta para Tortillerías

Sistema POS profesional diseñado específicamente para tortillerías en México. Interfaz moderna, intuitiva y completamente funcional.

## 🚀 Características Principales

### ✨ Funcionalidades Core
- **Venta Rápida**: Interfaz táctil optimizada para ventas ágiles
- **Gestión de Inventario**: Control en tiempo real de stock
- **Múltiples Métodos de Pago**: Efectivo, tarjeta y transferencia
- **Reportes Detallados**: Estadísticas de ventas diarias
- **Sistema de Tickets**: Numeración automática y comprobantes
- **Categorización de Productos**: Organización por tipo (tortillas, masa, tostadas, etc.)

### 🎨 Diseño
- Interfaz moderna con gradientes naranja/amarillo (colores de tortilla)
- Diseño responsive y optimizado para pantallas táctiles
- Animaciones suaves y transiciones profesionales
- Tipografía clara y legible (Poppins + Montserrat)
- Sistema de colores coherente con variables CSS

### 🔧 Tecnologías
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Python 3 + Flask
- **Base de Datos**: SQLite
- **API RESTful**: Endpoints para todas las operaciones

## 📋 Requisitos del Sistema

- Python 3.8 o superior
- Navegador web moderno (Chrome, Firefox, Edge, Safari)
- 100 MB de espacio en disco
- Conexión a red local (opcional para múltiples terminales)

## 🛠️ Instalación

### 1. Instalar Dependencias

```bash
pip install -r requirements.txt
```

### 2. Iniciar el Servidor

```bash
python server.py
```

El servidor iniciará en `http://localhost:5000`

### 3. Acceder al Sistema

Abrir el navegador y visitar:
```
http://localhost:5000
```

## 📱 Uso del Sistema

### Realizar una Venta

1. **Seleccionar Productos**: Click en las tarjetas de productos
2. **Ajustar Cantidades**: Usar botones +/- en el carrito
3. **Elegir Método de Pago**: Efectivo, tarjeta o transferencia
4. **Procesar Pago**: Click en "Procesar Pago" (F9)
5. **Confirmar**: Ingresar monto recibido (si es efectivo) y confirmar

### Gestión de Inventario

1. Click en "Inventario" (F2)
2. Ver stock actual de todos los productos
3. Ajustar stock con botones +10 / +50
4. Los productos con stock bajo (<30) se marcan en rojo

### Ver Reportes

1. Click en "Reportes" (F3)
2. Consultar:
   - Ventas del día
   - Número de tickets
   - Ticket promedio
   - Producto más vendido
   - Historial de ventas recientes

## ⌨️ Atajos de Teclado

- `F1` - Módulo de ventas
- `F2` - Inventario
- `F3` - Reportes
- `F4` - Configuración
- `F9` - Procesar pago
- `ESC` - Cerrar modales

## 🗄️ Estructura de la Base de Datos

### Tabla: productos
```sql
id, nombre, precio, categoria, stock, icono, activo, fecha_creacion
```

### Tabla: ventas
```sql
id, numero_ticket, subtotal, impuesto, total, metodo_pago, cajero, fecha
```

### Tabla: detalles_venta
```sql
id, venta_id, producto_id, cantidad, precio_unitario, subtotal
```

### Tabla: cajeros
```sql
id, nombre, usuario, turno, activo
```

### Tabla: movimientos_inventario
```sql
id, producto_id, tipo, cantidad, motivo, usuario, fecha
```

## 🔌 API Endpoints

### Productos

- `GET /api/productos` - Listar productos
- `GET /api/productos/{id}` - Obtener producto específico
- `POST /api/productos` - Crear producto
- `PUT /api/productos/{id}` - Actualizar producto
- `DELETE /api/productos/{id}` - Eliminar producto

### Ventas

- `POST /api/ventas` - Registrar venta
- `GET /api/ventas` - Listar ventas
- `GET /api/ventas/{id}` - Obtener venta específica

### Reportes

- `GET /api/reportes/ventas-del-dia` - Reporte de ventas del día
- `GET /api/reportes/inventario-bajo` - Productos con stock bajo

### Inventario

- `POST /api/inventario/ajustar` - Ajustar inventario
- `GET /api/inventario/movimientos` - Historial de movimientos

## 🎯 Categorías de Productos

- **Tortillas**: Maíz, harina, azules, integrales, nopal
- **Masa**: Maíz, nixtamal, preparada
- **Tostadas**: Horneadas, fritas, totopos
- **Otros**: Tlacoyos, sopes, gorditas, memelas, huaraches

## 💡 Características Avanzadas

### Cálculo Automático de IVA
El sistema calcula automáticamente el IVA (16%) en cada venta.

### Control de Stock
- Descuenta automáticamente del inventario al realizar ventas
- Alertas visuales cuando el stock es bajo (<30 unidades)
- Registro de movimientos de inventario

### Múltiples Métodos de Pago
- **Efectivo**: Calcula cambio automáticamente
- **Tarjeta**: Simulación de terminal
- **Transferencia**: Registro de número de referencia

### Sistema de Tickets
- Numeración secuencial automática
- Almacenamiento de historial completo
- Opción de impresión (requiere integración con impresora)

## 🔐 Seguridad

- Validación de datos en frontend y backend
- Transacciones de base de datos con rollback
- Protección contra SQL injection
- CORS configurado para seguridad

## 🚧 Desarrollo Futuro

### Próximas Funcionalidades
- [ ] Sistema de usuarios y permisos
- [ ] Impresión de tickets térmica
- [ ] Reportes PDF exportables
- [ ] Gráficas de ventas
- [ ] Integración con código de barras
- [ ] App móvil para gestión remota
- [ ] Sistema de clientes frecuentes
- [ ] Programa de lealtad
- [ ] Multi-sucursal
- [ ] Facturación electrónica (CFDI)

## 📞 Soporte

Para soporte técnico o consultas:
- Documentación: Ver este README
- Issues: Reportar problemas en el repositorio

## 📄 Licencia

Este software es de código abierto y está disponible para uso en tortillerías.

## 🙏 Créditos

Desarrollado con experiencia en sistemas POS para la industria alimentaria mexicana.

---

**TortillaPOS** - Modernizando las tortillerías de México 🇲🇽
