# 🚀 Guía Rápida de Inicio - TortillaPOS

## Instalación en 3 Pasos

### Paso 1: Configuración Automática
```bash
python setup.py
```

Este script instalará automáticamente:
- ✓ Todas las dependencias necesarias
- ✓ Base de datos con productos de ejemplo
- ✓ Configuración inicial del sistema

### Paso 2: Iniciar el Servidor
```bash
python server.py
```

Verás un mensaje como:
```
==================================================
TortillaPOS - Sistema de Punto de Venta
Inicializando servidor...
==================================================
✓ Base de datos inicializada
✓ Servidor iniciado en http://localhost:5000
==================================================
```

### Paso 3: Abrir el Sistema
Abre tu navegador y visita:
```
http://localhost:5000
```

## 🎯 Primera Venta (Práctica)

1. **Selecciona productos** haciendo click en las tarjetas
   - Ejemplo: Click en "Tortillas de Maíz (Kg)"

2. **Ajusta la cantidad** si es necesario
   - Usa los botones + y - en el carrito

3. **Elige el método de pago**
   - Click en "💵 Efectivo"

4. **Procesa el pago**
   - Click en "Procesar Pago"
   - Ingresa el monto recibido (ejemplo: 100)
   - El sistema calcula el cambio automáticamente
   - Click en "Confirmar Pago"

5. **¡Listo!**
   - Verás el mensaje de éxito
   - Puedes imprimir el ticket (opcional)

## ⚡ Funciones Rápidas

### Ver Inventario
- Click en "📦 Inventario" (o presiona F2)
- Ajusta stock con botones +10 / +50

### Ver Reportes
- Click en "📈 Reportes" (o presiona F3)
- Consulta ventas del día, tickets y productos top

### Buscar Productos
- Usa la barra de búsqueda en la parte superior
- Filtra por categorías: Tortillas, Masa, Tostadas, Otros

## 🎨 Personalización

### Editar Productos
Los productos están en la base de datos `tortillapos.db`

Para agregar productos manualmente:
```python
# Conectarse a la base de datos
import sqlite3
conn = sqlite3.connect('tortillapos.db')
cursor = conn.cursor()

# Insertar producto
cursor.execute('''
    INSERT INTO productos (nombre, precio, categoria, stock, icono)
    VALUES (?, ?, ?, ?, ?)
''', ('Nombre del Producto', 25.00, 'tortillas', 100, '🌮'))

conn.commit()
conn.close()
```

### Modificar Precios
Edita directamente en la interfaz o en la base de datos.

### Cambiar Información del Negocio
Edita el archivo `config.json`:
```json
{
    "nombre_negocio": "Tu Tortillería",
    "direccion": "Tu Dirección",
    "telefono": "Tu Teléfono",
    "rfc": "Tu RFC",
    "impuesto_iva": 0.16
}
```

## 🔧 Solución de Problemas

### El servidor no inicia
```bash
# Verifica que Python esté instalado
python --version

# Reinstala dependencias
pip install -r requirements.txt
```

### Error de base de datos
```bash
# Elimina la base de datos existente
rm tortillapos.db

# Ejecuta setup nuevamente
python setup.py
```

### No se ven los productos
- Verifica que el servidor esté corriendo
- Revisa la consola del navegador (F12) para errores
- Asegúrate de estar en http://localhost:5000

## 📊 Datos de Ejemplo Incluidos

El sistema viene con 16 productos precargados:

**Tortillas:**
- Tortillas de Maíz (Kg) - $18.00
- Tortillas de Harina (Kg) - $25.00
- Tortillas Azules (Kg) - $22.00
- Tortillas Integrales (Kg) - $28.00
- Tortillas Nopal (Kg) - $30.00

**Masa:**
- Masa de Maíz (Kg) - $16.00
- Masa de Nixtamal (Kg) - $18.00
- Masa Preparada (Kg) - $20.00

**Tostadas:**
- Tostadas Horneadas (100 pzs) - $35.00
- Tostadas Fritas (100 pzs) - $38.00
- Totopos (500g) - $32.00

**Otros:**
- Tlacoyos (10 pzs) - $45.00
- Sopes (10 pzs) - $40.00
- Gorditas (10 pzs) - $42.00
- Memelas (10 pzs) - $38.00
- Huaraches (5 pzs) - $50.00

## 🎓 Consejos de Uso

1. **Atajos de Teclado**: Memoriza F2 (Inventario) y F9 (Procesar Pago)

2. **Stock Bajo**: Los productos con stock < 30 se marcan en rojo

3. **Cambio Rápido**: Usa los botones de montos rápidos ($20, $50, $100, etc.)

4. **Búsqueda**: Escribe cualquier parte del nombre del producto

5. **Reportes Diarios**: Revisa los reportes al final de cada turno

## 🆘 Ayuda Adicional

- **Documentación completa**: Ver README.md
- **Estructura de archivos**: 
  - `index.html` - Interfaz de usuario
  - `styles.css` - Estilos visuales
  - `app.js` - Lógica del frontend
  - `server.py` - API backend
  - `tortillapos.db` - Base de datos

## 🎉 ¡Listo para Vender!

El sistema está completamente funcional. Puedes:
- ✅ Realizar ventas completas
- ✅ Gestionar inventario
- ✅ Aceptar múltiples métodos de pago
- ✅ Generar reportes
- ✅ Imprimir tickets

**¡Comienza a vender! 🌮**
