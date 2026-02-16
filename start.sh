#!/bin/bash

# ============================================
# TortillaPOS - Script de Inicio
# ============================================

set -e

echo "============================================"
echo "  TortillaPOS - Iniciando Sistema"
echo "============================================"
echo ""

# Colores para output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Función para mensajes de éxito
success() {
    echo -e "${GREEN}✓${NC} $1"
}

# Función para mensajes de advertencia
warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# Función para mensajes de error
error() {
    echo -e "${RED}✗${NC} $1"
}

# Verificar Python
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version | cut -d' ' -f2)
    success "Python $PYTHON_VERSION detectado"
else
    error "Python 3 no está instalado"
    exit 1
fi

# Crear entorno virtual si no existe
if [ ! -d "venv" ]; then
    echo "Creando entorno virtual..."
    python3 -m venv venv
    success "Entorno virtual creado"
fi

# Activar entorno virtual
echo "Activando entorno virtual..."
source venv/bin/activate
success "Entorno virtual activado"

# Instalar dependencias
echo "Instalando dependencias..."
pip install -q -r requirements.txt
success "Dependencias instaladas"

# Crear directorios necesarios
mkdir -p data logs backups
success "Directorios creados"

# Inicializar base de datos si no existe
if [ ! -f "tortillapos.db" ] && [ ! -f "data/tortillapos.db" ]; then
    echo "Inicializando base de datos..."
    python3 setup.py
    success "Base de datos inicializada"
else
    success "Base de datos existente encontrada"
fi

# Crear backup antes de iniciar
if [ -f "tortillapos.db" ]; then
    BACKUP_FILE="backups/tortillapos_$(date +%Y%m%d_%H%M%S).db"
    cp tortillapos.db "$BACKUP_FILE"
    success "Backup creado: $BACKUP_FILE"
fi

echo ""
echo "============================================"
echo "  Iniciando Servidor"
echo "============================================"
echo ""

# Preguntar modo de inicio
echo "Seleccione modo de inicio:"
echo "1) Desarrollo (con auto-reload)"
echo "2) Producción (con Gunicorn)"
echo ""
read -p "Opción (1/2): " mode

if [ "$mode" = "2" ]; then
    # Modo producción
    success "Iniciando en modo PRODUCCIÓN"
    
    # Instalar gunicorn si no está
    pip install -q gunicorn
    
    # Iniciar con Gunicorn
    gunicorn --bind 0.0.0.0:5000 \
             --workers 4 \
             --timeout 120 \
             --access-logfile logs/access.log \
             --error-logfile logs/error.log \
             --log-level info \
             server:app
else
    # Modo desarrollo
    success "Iniciando en modo DESARROLLO"
    python3 server.py
fi
