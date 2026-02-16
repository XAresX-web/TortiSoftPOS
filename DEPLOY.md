# 🚀 Guía de Despliegue a Producción - TortillaPOS

## Checklist Pre-Producción

### ✅ Requisitos Mínimos del Servidor

- [ ] Sistema Operativo: Ubuntu 20.04+ / Debian 11+ / CentOS 8+
- [ ] RAM: 2GB mínimo (4GB recomendado)
- [ ] Disco: 10GB disponible (50GB recomendado)
- [ ] CPU: 2 cores mínimo
- [ ] Python: 3.8 o superior
- [ ] Red: Conexión estable a internet

### ✅ Software Necesario

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar dependencias
sudo apt install -y python3 python3-pip python3-venv
sudo apt install -y nginx sqlite3 git
sudo apt install -y supervisor  # Para gestión de procesos
```

## 📋 Método 1: Despliegue Manual (Recomendado para Producción)

### Paso 1: Preparar el Servidor

```bash
# Crear usuario para la aplicación
sudo useradd -m -s /bin/bash tortillapos
sudo usermod -aG sudo tortillapos

# Cambiar a usuario tortillapos
sudo su - tortillapos

# Crear estructura de directorios
mkdir -p ~/tortillapos/{data,logs,backups,ssl}
cd ~/tortillapos
```

### Paso 2: Clonar o Subir Código

```bash
# Si tienes Git repository
git clone https://tu-repo.git .

# O subir archivos manualmente con SCP
# scp -r ./tortillapos tortillapos@servidor:/home/tortillapos/
```

### Paso 3: Configurar Entorno Virtual

```bash
# Crear entorno virtual
python3 -m venv venv

# Activar entorno
source venv/bin/activate

# Instalar dependencias
pip install -r requirements.txt
pip install gunicorn
```

### Paso 4: Configurar Base de Datos

```bash
# Ejecutar script de setup
python3 setup.py

# Verificar que se creó la base de datos
ls -lh tortillapos.db
```

### Paso 5: Configurar Gunicorn

Crear archivo `/home/tortillapos/tortillapos/gunicorn_config.py`:

```python
# Configuración de Gunicorn para Producción
bind = "127.0.0.1:8000"
workers = 4
worker_class = "sync"
worker_connections = 1000
timeout = 120
keepalive = 5

# Logging
accesslog = "/home/tortillapos/tortillapos/logs/gunicorn-access.log"
errorlog = "/home/tortillapos/tortillapos/logs/gunicorn-error.log"
loglevel = "info"

# Proceso
daemon = False
pidfile = "/home/tortillapos/tortillapos/gunicorn.pid"
user = "tortillapos"
group = "tortillapos"

# Seguridad
limit_request_line = 4096
limit_request_fields = 100
limit_request_field_size = 8190
```

### Paso 6: Configurar Supervisor

Crear archivo `/etc/supervisor/conf.d/tortillapos.conf`:

```ini
[program:tortillapos]
directory=/home/tortillapos/tortillapos
command=/home/tortillapos/tortillapos/venv/bin/gunicorn -c gunicorn_config.py server:app
user=tortillapos
autostart=true
autorestart=true
stopasgroup=true
killasgroup=true
stderr_logfile=/home/tortillapos/tortillapos/logs/supervisor-error.log
stdout_logfile=/home/tortillapos/tortillapos/logs/supervisor-stdout.log
environment=PATH="/home/tortillapos/tortillapos/venv/bin"
```

Activar:

```bash
sudo supervisorctl reread
sudo supervisorctl update
sudo supervisorctl start tortillapos
sudo supervisorctl status
```

### Paso 7: Configurar Nginx

Crear archivo `/etc/nginx/sites-available/tortillapos`:

```nginx
server {
    listen 80;
    server_name tu-dominio.com www.tu-dominio.com;

    # Logs
    access_log /var/log/nginx/tortillapos-access.log;
    error_log /var/log/nginx/tortillapos-error.log;

    # Tamaño máximo de petición
    client_max_body_size 20M;

    # Archivos estáticos
    location /static/ {
        alias /home/tortillapos/tortillapos/static/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Proxy a Gunicorn
    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Activar configuración:

```bash
sudo ln -s /etc/nginx/sites-available/tortillapos /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Paso 8: Configurar SSL con Let's Encrypt (HTTPS)

```bash
# Instalar Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtener certificado
sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com

# El certificado se renovará automáticamente
sudo certbot renew --dry-run
```

### Paso 9: Configurar Firewall

```bash
# Permitir SSH, HTTP y HTTPS
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

### Paso 10: Configurar Backups Automáticos

Crear script `/home/tortillapos/tortillapos/backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/home/tortillapos/tortillapos/backups"
DB_FILE="/home/tortillapos/tortillapos/tortillapos.db"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_$DATE.db"

# Crear backup
cp $DB_FILE $BACKUP_FILE
gzip $BACKUP_FILE

# Eliminar backups antiguos (más de 30 días)
find $BACKUP_DIR -name "backup_*.db.gz" -mtime +30 -delete

echo "Backup completado: $BACKUP_FILE.gz"
```

Hacer ejecutable y programar con cron:

```bash
chmod +x /home/tortillapos/tortillapos/backup.sh

# Agregar a crontab (ejecutar a las 2 AM diariamente)
crontab -e
# Agregar esta línea:
0 2 * * * /home/tortillapos/tortillapos/backup.sh >> /home/tortillapos/tortillapos/logs/backup.log 2>&1
```

## 📦 Método 2: Despliegue con Docker (Más Simple)

### Paso 1: Instalar Docker

```bash
# Instalar Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Instalar Docker Compose
sudo apt install -y docker-compose

# Agregar usuario al grupo docker
sudo usermod -aG docker $USER
newgrp docker
```

### Paso 2: Construir y Ejecutar

```bash
# Construir imagen
docker build -t tortillapos:latest .

# Ejecutar con docker-compose
docker-compose up -d

# Ver logs
docker-compose logs -f

# Verificar estado
docker-compose ps
```

### Paso 3: Acceder

El sistema estará disponible en:
- http://tu-servidor:5000 (sin nginx)
- http://tu-servidor (con nginx del compose)

## 🔧 Mantenimiento y Monitoreo

### Ver Logs en Tiempo Real

```bash
# Supervisor
sudo tail -f /home/tortillapos/tortillapos/logs/supervisor-stdout.log

# Nginx
sudo tail -f /var/log/nginx/tortillapos-access.log

# Aplicación
tail -f /home/tortillapos/tortillapos/logs/gunicorn-access.log

# Docker
docker-compose logs -f
```

### Reiniciar Servicio

```bash
# Con Supervisor
sudo supervisorctl restart tortillapos

# Con Docker
docker-compose restart

# Nginx
sudo systemctl restart nginx
```

### Actualizar Aplicación

```bash
# Detener aplicación
sudo supervisorctl stop tortillapos

# Actualizar código
cd /home/tortillapos/tortillapos
git pull

# Activar entorno
source venv/bin/activate

# Actualizar dependencias si es necesario
pip install -r requirements.txt

# Reiniciar
sudo supervisorctl start tortillapos
```

### Restaurar Backup

```bash
# Detener aplicación
sudo supervisorctl stop tortillapos

# Restaurar
cd /home/tortillapos/tortillapos
gunzip backups/backup_20240101_020000.db.gz
cp backups/backup_20240101_020000.db tortillapos.db

# Reiniciar
sudo supervisorctl start tortillapos
```

## 🔐 Seguridad Adicional

### Configurar Fail2Ban (Protección contra ataques)

```bash
sudo apt install -y fail2ban

# Crear configuración
sudo nano /etc/fail2ban/jail.local
```

Agregar:

```ini
[nginx-http-auth]
enabled = true

[nginx-noscript]
enabled = true

[nginx-badbots]
enabled = true
```

Reiniciar:

```bash
sudo systemctl restart fail2ban
```

### Actualizar Regularmente

```bash
# Configurar actualizaciones automáticas
sudo apt install -y unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

## 📊 Monitoreo de Rendimiento

### Instalar Monitoreo Básico

```bash
# htop para ver recursos
sudo apt install -y htop

# Verificar uso
htop
df -h
free -m
```

### Configurar Alerts (Opcional)

Usar servicios como:
- UptimeRobot (monitoreo de disponibilidad)
- Sentry (tracking de errores)
- Google Analytics (uso del sistema)

## 🎯 Optimizaciones de Producción

### 1. Optimizar Base de Datos

```bash
# Compactar base de datos
sqlite3 tortillapos.db "VACUUM;"

# Analizar queries
sqlite3 tortillapos.db "ANALYZE;"
```

### 2. Configurar Caché

Agregar Redis para caché (opcional):

```bash
sudo apt install -y redis-server
pip install redis

# En server.py agregar cache
from flask_caching import Cache
cache = Cache(app, config={'CACHE_TYPE': 'redis'})
```

### 3. CDN para Assets (Opcional)

Usar CloudFlare o similar para assets estáticos.

## 📱 Acceso Remoto Seguro

### VPN o SSH Tunnel

```bash
# SSH tunnel
ssh -L 8080:localhost:5000 usuario@servidor

# Acceder en navegador:
http://localhost:8080
```

## ✅ Verificación Final

Checklist de producción:

- [ ] Sistema arranca automáticamente al reiniciar
- [ ] HTTPS configurado correctamente
- [ ] Backups automáticos funcionando
- [ ] Logs rotando correctamente
- [ ] Firewall configurado
- [ ] Monitoreo activo
- [ ] DNS apuntando al servidor
- [ ] Certificado SSL válido
- [ ] Rendimiento aceptable (< 500ms respuesta)
- [ ] Usuarios de prueba funcionan
- [ ] Impresión de tickets funciona

## 🆘 Troubleshooting

### Error: No se puede conectar

```bash
# Verificar que el servicio está corriendo
sudo supervisorctl status

# Verificar puertos
sudo netstat -tulpn | grep 8000

# Ver logs
tail -f logs/gunicorn-error.log
```

### Error: Base de datos bloqueada

```bash
# Reiniciar servicio
sudo supervisorctl restart tortillapos

# Si persiste, verificar permisos
ls -l tortillapos.db
```

### Rendimiento lento

```bash
# Verificar recursos
htop
df -h

# Optimizar base de datos
sqlite3 tortillapos.db "VACUUM; ANALYZE;"

# Aumentar workers de Gunicorn
# Editar gunicorn_config.py: workers = 8
```

## 📞 Soporte

Para soporte adicional:
- Documentación: README.md
- Email: soporte@tortillapos.com
- GitHub Issues: [tu-repo]/issues

---

**¡Sistema listo para producción! 🚀**
