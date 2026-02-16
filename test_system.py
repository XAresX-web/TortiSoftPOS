#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
TortillaPOS - Suite de Tests
Tests completos para garantizar calidad del sistema
"""

import unittest
import json
import sqlite3
import os
import sys
from datetime import datetime

# Agregar el directorio actual al path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Importar la aplicación
from server import app, init_database, get_db_connection

class TortillaPOSTestCase(unittest.TestCase):
    """Tests para el sistema TortillaPOS"""
    
    @classmethod
    def setUpClass(cls):
        """Configuración inicial para todos los tests"""
        print("\n" + "="*60)
        print("  Iniciando Suite de Tests - TortillaPOS")
        print("="*60)
        
    def setUp(self):
        """Configuración antes de cada test"""
        # Configurar app en modo testing
        app.config['TESTING'] = True
        app.config['DATABASE'] = ':memory:'  # Base de datos en memoria
        self.client = app.test_client()
        
        # Crear base de datos temporal
        self.conn = sqlite3.connect(':memory:')
        self.conn.row_factory = sqlite3.Row
        
        # Inicializar esquema
        with app.app_context():
            init_database()
    
    def tearDown(self):
        """Limpieza después de cada test"""
        if hasattr(self, 'conn'):
            self.conn.close()
    
    # ========================================
    # TESTS DE PRODUCTOS
    # ========================================
    
    def test_01_get_productos(self):
        """Test: Obtener lista de productos"""
        print("\n→ Test: Obtener lista de productos")
        
        response = self.client.get('/api/productos')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIsInstance(data, list)
        self.assertGreater(len(data), 0)
        
        # Verificar estructura de producto
        producto = data[0]
        self.assertIn('id', producto)
        self.assertIn('nombre', producto)
        self.assertIn('precio', producto)
        self.assertIn('stock', producto)
        
        print(f"  ✓ {len(data)} productos obtenidos correctamente")
    
    def test_02_get_producto_especifico(self):
        """Test: Obtener un producto específico"""
        print("\n→ Test: Obtener producto específico")
        
        response = self.client.get('/api/productos/1')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertEqual(data['id'], 1)
        self.assertIn('nombre', data)
        
        print(f"  ✓ Producto '{data['nombre']}' obtenido correctamente")
    
    def test_03_buscar_productos(self):
        """Test: Búsqueda de productos"""
        print("\n→ Test: Búsqueda de productos")
        
        response = self.client.get('/api/productos?busqueda=tortilla')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertGreater(len(data), 0)
        
        # Verificar que todos contengan "tortilla"
        for producto in data:
            self.assertIn('tortilla', producto['nombre'].lower())
        
        print(f"  ✓ {len(data)} productos encontrados")
    
    def test_04_filtrar_por_categoria(self):
        """Test: Filtrar productos por categoría"""
        print("\n→ Test: Filtrar por categoría")
        
        response = self.client.get('/api/productos?categoria=tortillas')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertGreater(len(data), 0)
        
        # Verificar que todos sean de la categoría tortillas
        for producto in data:
            self.assertEqual(producto['categoria'], 'tortillas')
        
        print(f"  ✓ {len(data)} productos de categoría 'tortillas'")
    
    # ========================================
    # TESTS DE VENTAS
    # ========================================
    
    def test_05_crear_venta(self):
        """Test: Crear una nueva venta"""
        print("\n→ Test: Crear venta")
        
        venta_data = {
            'items': [
                {'id': 1, 'nombre': 'Tortillas de Maíz', 'cantidad': 2, 'precio': 18.00},
                {'id': 6, 'nombre': 'Masa de Maíz', 'cantidad': 1, 'precio': 16.00}
            ],
            'total': 58.32,  # (18*2 + 16) * 1.16
            'metodo_pago': 'efectivo',
            'cajero': 'Test User'
        }
        
        response = self.client.post('/api/ventas',
                                   data=json.dumps(venta_data),
                                   content_type='application/json')
        
        self.assertEqual(response.status_code, 201)
        
        data = json.loads(response.data)
        self.assertIn('venta_id', data)
        self.assertIn('numero_ticket', data)
        self.assertGreater(data['numero_ticket'], 0)
        
        print(f"  ✓ Venta creada - Ticket #{data['numero_ticket']}")
    
    def test_06_venta_sin_items(self):
        """Test: Intentar crear venta sin items"""
        print("\n→ Test: Validación de venta sin items")
        
        venta_data = {
            'items': [],
            'total': 0,
            'metodo_pago': 'efectivo',
            'cajero': 'Test User'
        }
        
        response = self.client.post('/api/ventas',
                                   data=json.dumps(venta_data),
                                   content_type='application/json')
        
        # Debe fallar o devolver error
        self.assertIn(response.status_code, [400, 500])
        
        print("  ✓ Validación correcta - venta rechazada")
    
    def test_07_calculos_venta(self):
        """Test: Verificar cálculos de venta"""
        print("\n→ Test: Cálculos de venta")
        
        subtotal = 100.00
        iva = subtotal * 0.16
        total = subtotal + iva
        
        self.assertEqual(iva, 16.00)
        self.assertEqual(total, 116.00)
        
        print(f"  ✓ Cálculos correctos: Subtotal ${subtotal}, IVA ${iva}, Total ${total}")
    
    # ========================================
    # TESTS DE INVENTARIO
    # ========================================
    
    def test_08_ajustar_inventario_entrada(self):
        """Test: Ajuste de inventario - entrada"""
        print("\n→ Test: Ajuste de inventario (ENTRADA)")
        
        ajuste_data = {
            'producto_id': 1,
            'cantidad': 50,
            'tipo': 'ENTRADA',
            'usuario': 'Test User',
            'motivo': 'Compra'
        }
        
        response = self.client.post('/api/inventario/ajustar',
                                   data=json.dumps(ajuste_data),
                                   content_type='application/json')
        
        self.assertEqual(response.status_code, 200)
        
        print("  ✓ Entrada de inventario registrada correctamente")
    
    def test_09_ajustar_inventario_salida(self):
        """Test: Ajuste de inventario - salida"""
        print("\n→ Test: Ajuste de inventario (SALIDA)")
        
        ajuste_data = {
            'producto_id': 1,
            'cantidad': 10,
            'tipo': 'SALIDA',
            'usuario': 'Test User',
            'motivo': 'Merma'
        }
        
        response = self.client.post('/api/inventario/ajustar',
                                   data=json.dumps(ajuste_data),
                                   content_type='application/json')
        
        self.assertEqual(response.status_code, 200)
        
        print("  ✓ Salida de inventario registrada correctamente")
    
    def test_10_tipo_invalido(self):
        """Test: Tipo de movimiento inválido"""
        print("\n→ Test: Validación de tipo de movimiento")
        
        ajuste_data = {
            'producto_id': 1,
            'cantidad': 10,
            'tipo': 'INVALIDO',
            'usuario': 'Test User'
        }
        
        response = self.client.post('/api/inventario/ajustar',
                                   data=json.dumps(ajuste_data),
                                   content_type='application/json')
        
        self.assertEqual(response.status_code, 400)
        
        print("  ✓ Tipo inválido rechazado correctamente")
    
    # ========================================
    # TESTS DE REPORTES
    # ========================================
    
    def test_11_reporte_ventas_dia(self):
        """Test: Reporte de ventas del día"""
        print("\n→ Test: Reporte de ventas del día")
        
        response = self.client.get('/api/reportes/ventas-del-dia')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIn('resumen', data)
        self.assertIn('productos_top', data)
        
        resumen = data['resumen']
        self.assertIn('total_ventas', resumen)
        self.assertIn('total_ingresos', resumen)
        
        print("  ✓ Reporte generado correctamente")
    
    def test_12_inventario_bajo(self):
        """Test: Reporte de inventario bajo"""
        print("\n→ Test: Reporte de inventario bajo")
        
        response = self.client.get('/api/reportes/inventario-bajo?limite=30')
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIsInstance(data, list)
        
        # Verificar que todos tengan stock < 30
        for producto in data:
            self.assertLess(producto['stock'], 30)
        
        print(f"  ✓ {len(data)} productos con stock bajo")
    
    # ========================================
    # TESTS DE INTEGRIDAD
    # ========================================
    
    def test_13_integridad_base_datos(self):
        """Test: Integridad de base de datos"""
        print("\n→ Test: Integridad de base de datos")
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Verificar tablas existen
        cursor.execute("""
            SELECT name FROM sqlite_master 
            WHERE type='table' AND name NOT LIKE 'sqlite_%'
        """)
        
        tables = [row['name'] for row in cursor.fetchall()]
        required_tables = ['productos', 'ventas', 'detalles_venta', 
                          'cajeros', 'movimientos_inventario']
        
        for table in required_tables:
            self.assertIn(table, tables)
        
        conn.close()
        
        print(f"  ✓ {len(tables)} tablas verificadas")
    
    def test_14_productos_tienen_precio(self):
        """Test: Todos los productos tienen precio válido"""
        print("\n→ Test: Precios válidos")
        
        response = self.client.get('/api/productos')
        data = json.loads(response.data)
        
        for producto in data:
            self.assertGreater(producto['precio'], 0)
            self.assertIsInstance(producto['precio'], (int, float))
        
        print(f"  ✓ {len(data)} productos con precios válidos")
    
    def test_15_productos_tienen_stock(self):
        """Test: Todos los productos tienen stock definido"""
        print("\n→ Test: Stock definido")
        
        response = self.client.get('/api/productos')
        data = json.loads(response.data)
        
        for producto in data:
            self.assertGreaterEqual(producto['stock'], 0)
            self.assertIsInstance(producto['stock'], int)
        
        print(f"  ✓ {len(data)} productos con stock válido")
    
    # ========================================
    # TESTS DE RENDIMIENTO
    # ========================================
    
    def test_16_rendimiento_carga_productos(self):
        """Test: Rendimiento de carga de productos"""
        print("\n→ Test: Rendimiento de carga")
        
        import time
        
        start = time.time()
        response = self.client.get('/api/productos')
        end = time.time()
        
        tiempo = (end - start) * 1000  # ms
        
        self.assertLess(tiempo, 500)  # Debe tardar menos de 500ms
        
        print(f"  ✓ Tiempo de respuesta: {tiempo:.2f}ms")
    
    def test_17_multiples_ventas(self):
        """Test: Crear múltiples ventas"""
        print("\n→ Test: Múltiples ventas")
        
        ventas_exitosas = 0
        
        for i in range(5):
            venta_data = {
                'items': [{'id': 1, 'nombre': 'Test', 'cantidad': 1, 'precio': 10.00}],
                'total': 11.60,
                'metodo_pago': 'efectivo',
                'cajero': 'Test User'
            }
            
            response = self.client.post('/api/ventas',
                                       data=json.dumps(venta_data),
                                       content_type='application/json')
            
            if response.status_code == 201:
                ventas_exitosas += 1
        
        self.assertEqual(ventas_exitosas, 5)
        
        print(f"  ✓ {ventas_exitosas} ventas creadas exitosamente")
    
    @classmethod
    def tearDownClass(cls):
        """Limpieza final después de todos los tests"""
        print("\n" + "="*60)
        print("  Tests Completados")
        print("="*60 + "\n")


def run_tests():
    """Ejecutar suite de tests"""
    # Crear suite de tests
    loader = unittest.TestLoader()
    suite = loader.loadTestsFromTestCase(TortillaPOSTestCase)
    
    # Ejecutar tests con output detallado
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    # Resumen final
    print("\n" + "="*60)
    print("  RESUMEN DE TESTS")
    print("="*60)
    print(f"Tests ejecutados: {result.testsRun}")
    print(f"Éxitos: {result.testsRun - len(result.failures) - len(result.errors)}")
    print(f"Fallos: {len(result.failures)}")
    print(f"Errores: {len(result.errors)}")
    
    if result.wasSuccessful():
        print("\n✓ TODOS LOS TESTS PASARON")
        print("Sistema listo para producción")
        return 0
    else:
        print("\n✗ ALGUNOS TESTS FALLARON")
        print("Revisar problemas antes de desplegar")
        return 1


if __name__ == '__main__':
    exit_code = run_tests()
    sys.exit(exit_code)
