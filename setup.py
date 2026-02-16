#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Script de configuración inicial para TortillaPOS
Automatiza la instalación y configuración del sistema
"""

import os
import sys
import subprocess
import sqlite3

def print_header(text):
    """Imprime un encabezado formateado"""
    print("\n" + "=" * 60)
    print(f"  {text}")
    print("=" * 60 + "\n")

def check_python_version():
    """Verifica la versión de Python"""
    print("Verificando versión de Python...")
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print("❌ Error: Se requiere Python 3.8 o superior")
        print(f"   Versión actual: {version.major}.{version.minor}.{version.micro}")
        return False
    print(f"✓ Python {version.major}.{version.minor}.{version.micro} detectado")
    return True

def install_dependencies():
    """Instala las dependencias de Python"""
    print("\nInstalando dependencias...")
    try:
        subprocess.check_call([
            sys.executable, "-m", "pip", "install", "-r", "requirements.txt"
        ])
        print("✓ Dependencias instaladas correctamente")
        return True
    except subprocess.CalledProcessError:
        print("❌ Error al instalar dependencias")
        return False

def create_database():
    """Crea la base de datos inicial"""
    print("\nCreando base de datos...")
    
    if os.path.exists('tortillapos.db'):
        respuesta = input("La base de datos ya existe. ¿Desea recrearla? (s/N): ")
        if respuesta.lower() != 's':
            print("✓ Usando base de datos existente")
            return True
        os.remove('tortillapos.db')
    
    try:
        conn = sqlite3.connect('tortillapos.db')
        cursor = conn.cursor()
        
        # Crear tablas
        cursor.execute('''
            CREATE TABLE productos (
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
        
        cursor.execute('''
            CREATE TABLE ventas (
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
        
        cursor.execute('''
            CREATE TABLE detalles_venta (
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
        
        cursor.execute('''
            CREATE TABLE cajeros (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                usuario TEXT UNIQUE NOT NULL,
                turno TEXT,
                activo INTEGER DEFAULT 1
            )
        ''')
        
        cursor.execute('''
            CREATE TABLE movimientos_inventario (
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
        
        # Insertar datos de ejemplo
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
        cursor.execute('''
            INSERT INTO cajeros (nombre, usuario, turno)
            VALUES ('María González', 'maria', '08:00 - 16:00')
        ''')
        
        conn.commit()
        conn.close()
        
        print("✓ Base de datos creada exitosamente")
        print(f"  - {len(productos_iniciales)} productos agregados")
        print("  - 1 cajero de ejemplo creado")
        return True
        
    except Exception as e:
        print(f"❌ Error al crear base de datos: {e}")
        return False

def create_config_file():
    """Crea archivo de configuración"""
    print("\nCreando archivo de configuración...")
    
    config = {
        'nombre_negocio': 'Mi Tortillería',
        'direccion': 'Calle Principal #123',
        'telefono': '33-1234-5678',
        'rfc': 'XAXX010101000',
        'impuesto_iva': 0.16
    }
    
    try:
        with open('config.json', 'w', encoding='utf-8') as f:
            import json
            json.dump(config, f, indent=4, ensure_ascii=False)
        
        print("✓ Archivo de configuración creado")
        return True
    except Exception as e:
        print(f"⚠ No se pudo crear archivo de configuración: {e}")
        return True  # No es crítico

def show_final_instructions():
    """Muestra las instrucciones finales"""
    print_header("Instalación Completada")
    
    print("🎉 TortillaPOS está listo para usar!\n")
    print("Para iniciar el sistema:")
    print("  1. Ejecutar: python server.py")
    print("  2. Abrir navegador en: http://localhost:5000")
    print("\nAtajos de teclado útiles:")
    print("  F1 - Ventas")
    print("  F2 - Inventario")
    print("  F3 - Reportes")
    print("  F9 - Procesar pago")
    print("\nPara más información, consulte README.md")
    print("\n" + "=" * 60)

def main():
    """Función principal de configuración"""
    print_header("TortillaPOS - Configuración Inicial")
    
    # Verificar Python
    if not check_python_version():
        sys.exit(1)
    
    # Instalar dependencias
    if not install_dependencies():
        print("\n⚠ Advertencia: Algunas dependencias no se pudieron instalar")
        respuesta = input("¿Desea continuar de todos modos? (s/N): ")
        if respuesta.lower() != 's':
            sys.exit(1)
    
    # Crear base de datos
    if not create_database():
        sys.exit(1)
    
    # Crear configuración
    create_config_file()
    
    # Mostrar instrucciones finales
    show_final_instructions()

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nConfiguración cancelada por el usuario")
        sys.exit(0)
    except Exception as e:
        print(f"\n❌ Error inesperado: {e}")
        sys.exit(1)
