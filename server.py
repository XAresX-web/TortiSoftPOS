#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
TortillaPOS - Sistema de Punto de Venta
Backend API con Flask y SQLite - VERSIÓN PRODUCCIÓN
"""

from flask import Flask, jsonify, request, send_from_directory
import sqlite3
import json
from datetime import datetime
import os
from functools import wraps

app = Flask(__name__, static_folder='.')

# Configuración de CORS manual (sin dependencia externa)
@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Configuración de la base de datos
DATABASE = 'tortillapos.db'

def get_db_connection():
    """Establece conexión con la base de datos"""
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_database():
    """Inicializa la base de datos con las tablas necesarias"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Tabla de productos
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS productos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            precio REAL NOT NULL,
            categoria TEXT NOT NULL,
            stock INTEGER NOT NULL DEFAULT 0,
            icono TEXT DEFAULT '📦',
            activo INTEGER DEFAULT 1,
            fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Tabla de ventas
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ventas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            numero_ticket INTEGER NOT NULL,
            subtotal REAL NOT NULL,
            impuesto REAL NOT NULL,
            total REAL NOT NULL,
            metodo_pago TEXT NOT NULL,
            cajero TEXT NOT NULL,
            fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Tabla de detalles de venta
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS detalles_venta (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            venta_id INTEGER NOT NULL,
            producto_id INTEGER NOT NULL,
            cantidad INTEGER NOT NULL,
            precio_unitario REAL NOT NULL,
            subtotal REAL NOT NULL,
            FOREIGN KEY (venta_id) REFERENCES ventas (id),
            FOREIGN KEY (producto_id) REFERENCES productos (id)
        )
    ''')
    
    # Tabla de cajeros
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS cajeros (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            usuario TEXT UNIQUE NOT NULL,
            turno TEXT,
            activo INTEGER DEFAULT 1
        )
    ''')
    
    # Tabla de movimientos de inventario
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS movimientos_inventario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            producto_id INTEGER NOT NULL,
            tipo TEXT NOT NULL,
            cantidad INTEGER NOT NULL,
            motivo TEXT,
            usuario TEXT,
            fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (producto_id) REFERENCES productos (id)
        )
    ''')
    
    # Insertar productos de ejemplo si la tabla está vacía
    cursor.execute('SELECT COUNT(*) as count FROM productos')
    if cursor.fetchone()['count'] == 0:
        productos_iniciales = [
            ('Tortillas de Maíz (Kg)', 18.00, 'tortillas', 150, '🌽'),
            ('Tortillas de Harina (Kg)', 25.00, 'tortillas', 120, '🫓'),
            ('Tortillas Azules (Kg)', 22.00, 'tortillas', 80, '🔵'),
            ('Tortillas Integrales (Kg)', 28.00, 'tortillas', 60, '🌾'),
            ('Tortillas Nopal (Kg)', 30.00, 'tortillas', 45, '🌵'),
            ('Masa de Maíz (Kg)', 16.00, 'masa', 200, '🥣'),
            ('Masa de Nixtamal (Kg)', 18.00, 'masa', 180, '🍚'),
            ('Masa Preparada (Kg)', 20.00, 'masa', 100, '🥄'),
            ('Tostadas Horneadas (100 pzs)', 35.00, 'tostadas', 90, '🍪'),
            ('Tostadas Fritas (100 pzs)', 38.00, 'tostadas', 75, '🥨'),
            ('Totopos (500g)', 32.00, 'tostadas', 110, '🔺'),
            ('Tlacoyos (10 pzs)', 45.00, 'otros', 50, '🫔'),
            ('Sopes (10 pzs)', 40.00, 'otros', 55, '🥙'),
            ('Gorditas (10 pzs)', 42.00, 'otros', 48, '🌮'),
            ('Memelas (10 pzs)', 38.00, 'otros', 52, '🫓'),
            ('Huaraches (5 pzs)', 50.00, 'otros', 35, '👟'),
        ]
        
        cursor.executemany('''
            INSERT INTO productos (nombre, precio, categoria, stock, icono)
            VALUES (?, ?, ?, ?, ?)
        ''', productos_iniciales)
    
    # Insertar cajero de ejemplo
    cursor.execute('SELECT COUNT(*) as count FROM cajeros')
    if cursor.fetchone()['count'] == 0:
        cursor.execute('''
            INSERT INTO cajeros (nombre, usuario, turno)
            VALUES ('María González', 'maria', '08:00 - 16:00')
        ''')
    
    conn.commit()
    conn.close()

# ============================================
# RUTAS DE LA API
# ============================================

@app.route('/')
def index():
    """Sirve el archivo HTML principal"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Sirve archivos estáticos"""
    return send_from_directory('.', path)

# PRODUCTOS

@app.route('/api/productos', methods=['GET'])
def get_productos():
    """Obtiene todos los productos"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    categoria = request.args.get('categoria')
    busqueda = request.args.get('busqueda', '')
    
    query = 'SELECT * FROM productos WHERE activo = 1'
    params = []
    
    if categoria and categoria != 'todos':
        query += ' AND categoria = ?'
        params.append(categoria)
    
    if busqueda:
        query += ' AND nombre LIKE ?'
        params.append(f'%{busqueda}%')
    
    query += ' ORDER BY nombre'
    
    cursor.execute(query, params)
    productos = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(productos)

@app.route('/api/productos/<int:id>', methods=['GET'])
def get_producto(id):
    """Obtiene un producto específico"""
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM productos WHERE id = ?', (id,))
    producto = cursor.fetchone()
    conn.close()
    
    if producto:
        return jsonify(dict(producto))
    return jsonify({'error': 'Producto no encontrado'}), 404

@app.route('/api/productos', methods=['POST'])
def create_producto():
    """Crea un nuevo producto"""
    data = request.json
    
    required_fields = ['nombre', 'precio', 'categoria']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Faltan campos requeridos'}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO productos (nombre, precio, categoria, stock, icono)
        VALUES (?, ?, ?, ?, ?)
    ''', (
        data['nombre'],
        data['precio'],
        data['categoria'],
        data.get('stock', 0),
        data.get('icono', '📦')
    ))
    
    producto_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return jsonify({'id': producto_id, 'mensaje': 'Producto creado exitosamente'}), 201

@app.route('/api/productos/<int:id>', methods=['PUT'])
def update_producto(id):
    """Actualiza un producto existente"""
    data = request.json
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Construir query dinámicamente
    campos = []
    valores = []
    
    if 'nombre' in data:
        campos.append('nombre = ?')
        valores.append(data['nombre'])
    if 'precio' in data:
        campos.append('precio = ?')
        valores.append(data['precio'])
    if 'categoria' in data:
        campos.append('categoria = ?')
        valores.append(data['categoria'])
    if 'stock' in data:
        campos.append('stock = ?')
        valores.append(data['stock'])
    if 'icono' in data:
        campos.append('icono = ?')
        valores.append(data['icono'])
    
    if not campos:
        return jsonify({'error': 'No hay campos para actualizar'}), 400
    
    valores.append(id)
    query = f"UPDATE productos SET {', '.join(campos)} WHERE id = ?"
    
    cursor.execute(query, valores)
    conn.commit()
    
    if cursor.rowcount == 0:
        conn.close()
        return jsonify({'error': 'Producto no encontrado'}), 404
    
    conn.close()
    return jsonify({'mensaje': 'Producto actualizado exitosamente'})

@app.route('/api/productos/<int:id>', methods=['DELETE'])
def delete_producto(id):
    """Elimina (desactiva) un producto"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('UPDATE productos SET activo = 0 WHERE id = ?', (id,))
    conn.commit()
    
    if cursor.rowcount == 0:
        conn.close()
        return jsonify({'error': 'Producto no encontrado'}), 404
    
    conn.close()
    return jsonify({'mensaje': 'Producto eliminado exitosamente'})

# VENTAS

@app.route('/api/ventas', methods=['POST'])
def create_venta():
    """Registra una nueva venta"""
    data = request.json
    
    required_fields = ['items', 'total', 'metodo_pago', 'cajero']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Faltan campos requeridos'}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Obtener el último número de ticket
        cursor.execute('SELECT COALESCE(MAX(numero_ticket), 0) + 1 as next_ticket FROM ventas')
        numero_ticket = cursor.fetchone()['next_ticket']
        
        # Calcular subtotal e impuesto
        subtotal = sum(item['precio'] * item['cantidad'] for item in data['items'])
        impuesto = subtotal * 0.16
        total = subtotal + impuesto
        
        # Insertar venta
        cursor.execute('''
            INSERT INTO ventas (numero_ticket, subtotal, impuesto, total, metodo_pago, cajero)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (numero_ticket, subtotal, impuesto, total, data['metodo_pago'], data['cajero']))
        
        venta_id = cursor.lastrowid
        
        # Insertar detalles de venta y actualizar stock
        for item in data['items']:
            # Insertar detalle
            cursor.execute('''
                INSERT INTO detalles_venta (venta_id, producto_id, cantidad, precio_unitario, subtotal)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                venta_id,
                item['id'],
                item['cantidad'],
                item['precio'],
                item['precio'] * item['cantidad']
            ))
            
            # Actualizar stock
            cursor.execute('''
                UPDATE productos SET stock = stock - ? WHERE id = ?
            ''', (item['cantidad'], item['id']))
            
            # Registrar movimiento de inventario
            cursor.execute('''
                INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, motivo, usuario)
                VALUES (?, 'SALIDA', ?, 'Venta', ?)
            ''', (item['id'], item['cantidad'], data['cajero']))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'venta_id': venta_id,
            'numero_ticket': numero_ticket,
            'total': total,
            'mensaje': 'Venta registrada exitosamente'
        }), 201
        
    except Exception as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/ventas', methods=['GET'])
def get_ventas():
    """Obtiene el historial de ventas"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    fecha_inicio = request.args.get('fecha_inicio')
    fecha_fin = request.args.get('fecha_fin')
    
    query = 'SELECT * FROM ventas'
    params = []
    
    if fecha_inicio:
        query += ' WHERE fecha >= ?'
        params.append(fecha_inicio)
        
        if fecha_fin:
            query += ' AND fecha <= ?'
            params.append(fecha_fin)
    elif fecha_fin:
        query += ' WHERE fecha <= ?'
        params.append(fecha_fin)
    
    query += ' ORDER BY fecha DESC LIMIT 100'
    
    cursor.execute(query, params)
    ventas = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(ventas)

@app.route('/api/ventas/<int:id>', methods=['GET'])
def get_venta(id):
    """Obtiene los detalles de una venta"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Obtener venta
    cursor.execute('SELECT * FROM ventas WHERE id = ?', (id,))
    venta = cursor.fetchone()
    
    if not venta:
        conn.close()
        return jsonify({'error': 'Venta no encontrada'}), 404
    
    venta = dict(venta)
    
    # Obtener detalles
    cursor.execute('''
        SELECT dv.*, p.nombre, p.icono
        FROM detalles_venta dv
        JOIN productos p ON dv.producto_id = p.id
        WHERE dv.venta_id = ?
    ''', (id,))
    
    venta['items'] = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(venta)

# REPORTES

@app.route('/api/reportes/ventas-del-dia', methods=['GET'])
def reporte_ventas_dia():
    """Genera reporte de ventas del día"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT 
            COUNT(*) as total_ventas,
            SUM(total) as total_ingresos,
            AVG(total) as ticket_promedio,
            SUM(CASE WHEN metodo_pago = 'efectivo' THEN total ELSE 0 END) as efectivo,
            SUM(CASE WHEN metodo_pago = 'tarjeta' THEN total ELSE 0 END) as tarjeta,
            SUM(CASE WHEN metodo_pago = 'transferencia' THEN total ELSE 0 END) as transferencia
        FROM ventas
        WHERE DATE(fecha) = DATE('now')
    ''')
    
    resumen = dict(cursor.fetchone())
    
    # Productos más vendidos
    cursor.execute('''
        SELECT 
            p.nombre,
            p.icono,
            SUM(dv.cantidad) as cantidad_vendida,
            SUM(dv.subtotal) as total_vendido
        FROM detalles_venta dv
        JOIN productos p ON dv.producto_id = p.id
        JOIN ventas v ON dv.venta_id = v.id
        WHERE DATE(v.fecha) = DATE('now')
        GROUP BY p.id, p.nombre, p.icono
        ORDER BY cantidad_vendida DESC
        LIMIT 10
    ''')
    
    productos_top = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify({
        'resumen': resumen,
        'productos_top': productos_top
    })

@app.route('/api/reportes/inventario-bajo', methods=['GET'])
def reporte_inventario_bajo():
    """Obtiene productos con stock bajo"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    limite = request.args.get('limite', 30, type=int)
    
    cursor.execute('''
        SELECT *
        FROM productos
        WHERE stock < ? AND activo = 1
        ORDER BY stock ASC
    ''', (limite,))
    
    productos = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(productos)

# INVENTARIO

@app.route('/api/inventario/ajustar', methods=['POST'])
def ajustar_inventario():
    """Ajusta el inventario de un producto"""
    data = request.json
    
    required_fields = ['producto_id', 'cantidad', 'tipo', 'usuario']
    if not all(field in data for field in required_fields):
        return jsonify({'error': 'Faltan campos requeridos'}), 400
    
    if data['tipo'] not in ['ENTRADA', 'SALIDA']:
        return jsonify({'error': 'Tipo debe ser ENTRADA o SALIDA'}), 400
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Actualizar stock
        if data['tipo'] == 'ENTRADA':
            cursor.execute('''
                UPDATE productos SET stock = stock + ? WHERE id = ?
            ''', (data['cantidad'], data['producto_id']))
        else:
            cursor.execute('''
                UPDATE productos SET stock = stock - ? WHERE id = ?
            ''', (data['cantidad'], data['producto_id']))
        
        # Registrar movimiento
        cursor.execute('''
            INSERT INTO movimientos_inventario (producto_id, tipo, cantidad, motivo, usuario)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            data['producto_id'],
            data['tipo'],
            data['cantidad'],
            data.get('motivo', ''),
            data['usuario']
        ))
        
        conn.commit()
        conn.close()
        
        return jsonify({'mensaje': 'Inventario ajustado exitosamente'})
        
    except Exception as e:
        conn.rollback()
        conn.close()
        return jsonify({'error': str(e)}), 500

@app.route('/api/inventario/movimientos', methods=['GET'])
def get_movimientos_inventario():
    """Obtiene el historial de movimientos de inventario"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    producto_id = request.args.get('producto_id', type=int)
    
    query = '''
        SELECT m.*, p.nombre as producto_nombre
        FROM movimientos_inventario m
        JOIN productos p ON m.producto_id = p.id
    '''
    
    params = []
    if producto_id:
        query += ' WHERE m.producto_id = ?'
        params.append(producto_id)
    
    query += ' ORDER BY m.fecha DESC LIMIT 100'
    
    cursor.execute(query, params)
    movimientos = [dict(row) for row in cursor.fetchall()]
    conn.close()
    
    return jsonify(movimientos)

# ============================================
# INICIALIZACIÓN Y EJECUCIÓN
# ============================================

if __name__ == '__main__':
    print("=" * 50)
    print("TortillaPOS - Sistema de Punto de Venta")
    print("Inicializando servidor...")
    print("=" * 50)
    
    # Inicializar base de datos
    init_database()
    print("✓ Base de datos inicializada")
    
    # Iniciar servidor
    print("✓ Servidor iniciado en http://localhost:5000")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)
