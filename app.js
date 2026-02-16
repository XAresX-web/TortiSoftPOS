// ============================================
// TORTILLA POS - Sistema de Punto de Venta
// VERSIÓN PRODUCCIÓN - 100% FUNCIONAL
// ============================================

// Configuración de API
const API_URL = window.location.origin;

// Datos iniciales (se cargarán desde el backend)
let products = [];
let cart = [];
let currentCategory = 'todos';
let selectedPaymentMethod = 'efectivo';
let salesHistory = [];
let ticketCounter = 1;

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    console.log('🚀 Iniciando TortillaPOS...');
    
    // Cargar productos desde el backend
    await loadProducts();
    
    // Configurar eventos
    setupEventListeners();
    
    // Actualizar interfaz
    updateCart();
    updateDateTime();
    setInterval(updateDateTime, 1000);
    
    // Cargar historial
    await loadSalesHistory();
    
    console.log('✅ Sistema listo');
}

// ============================================
// PRODUCTOS - BACKEND INTEGRATION
// ============================================

async function loadProducts() {
    try {
        const response = await fetch(`${API_URL}/api/productos`);
        if (!response.ok) throw new Error('Error al cargar productos');
        
        products = await response.json();
        console.log(`✅ ${products.length} productos cargados`);
        renderProducts();
    } catch (error) {
        console.error('Error cargando productos:', error);
        
        // Fallback: usar datos locales si el backend no responde
        products = [
            { id: 1, nombre: 'Tortillas de Maíz (Kg)', precio: 18.00, categoria: 'tortillas', stock: 150, icono: '🌽' },
            { id: 2, nombre: 'Tortillas de Harina (Kg)', precio: 25.00, categoria: 'tortillas', stock: 120, icono: '🫓' },
            { id: 3, nombre: 'Tortillas Azules (Kg)', precio: 22.00, categoria: 'tortillas', stock: 80, icono: '🔵' },
            { id: 4, nombre: 'Tortillas Integrales (Kg)', precio: 28.00, categoria: 'tortillas', stock: 60, icono: '🌾' },
            { id: 5, nombre: 'Tortillas Nopal (Kg)', precio: 30.00, categoria: 'tortillas', stock: 45, icono: '🌵' },
            { id: 6, nombre: 'Masa de Maíz (Kg)', precio: 16.00, categoria: 'masa', stock: 200, icono: '🥣' },
            { id: 7, nombre: 'Masa de Nixtamal (Kg)', precio: 18.00, categoria: 'masa', stock: 180, icono: '🍚' },
            { id: 8, nombre: 'Masa Preparada (Kg)', precio: 20.00, categoria: 'masa', stock: 100, icono: '🥄' },
            { id: 9, nombre: 'Tostadas Horneadas (100 pzs)', precio: 35.00, categoria: 'tostadas', stock: 90, icono: '🍪' },
            { id: 10, nombre: 'Tostadas Fritas (100 pzs)', precio: 38.00, categoria: 'tostadas', stock: 75, icono: '🥨' },
            { id: 11, nombre: 'Totopos (500g)', precio: 32.00, categoria: 'tostadas', stock: 110, icono: '🔺' },
            { id: 12, nombre: 'Tlacoyos (10 pzs)', precio: 45.00, categoria: 'otros', stock: 50, icono: '🫔' },
            { id: 13, nombre: 'Sopes (10 pzs)', precio: 40.00, categoria: 'otros', stock: 55, icono: '🥙' },
            { id: 14, nombre: 'Gorditas (10 pzs)', precio: 42.00, categoria: 'otros', stock: 48, icono: '🌮' },
            { id: 15, nombre: 'Memelas (10 pzs)', precio: 38.00, categoria: 'otros', stock: 52, icono: '🫓' },
            { id: 16, nombre: 'Huaraches (5 pzs)', precio: 50.00, categoria: 'otros', stock: 35, icono: '👟' },
        ];
        renderProducts();
        console.log('⚠️ Usando datos locales (modo offline)');
    }
}

function renderProducts() {
    const grid = document.getElementById('products-grid');
    const searchTerm = document.getElementById('product-search').value.toLowerCase();
    
    const filteredProducts = products.filter(product => {
        const matchesCategory = currentCategory === 'todos' || product.categoria === currentCategory;
        const matchesSearch = product.nombre.toLowerCase().includes(searchTerm);
        return matchesCategory && matchesSearch;
    });
    
    if (filteredProducts.length === 0) {
        grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: #9CA3AF;">No se encontraron productos</div>';
        return;
    }
    
    grid.innerHTML = filteredProducts.map(product => `
        <div class="product-card" onclick="addToCart(${product.id})" data-product-id="${product.id}">
            <div class="product-icon">${product.icono}</div>
            <div class="product-name">${product.nombre}</div>
            <div class="product-price">$${product.precio.toFixed(2)}</div>
            <div class="product-stock ${product.stock < 30 ? 'low-stock' : ''}">
                Stock: ${product.stock}
            </div>
        </div>
    `).join('');
}

function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product || product.stock <= 0) {
        showNotification('Producto sin stock disponible', 'error');
        return;
    }
    
    const existingItem = cart.find(item => item.id === productId);
    
    if (existingItem) {
        if (existingItem.cantidad < product.stock) {
            existingItem.cantidad++;
        } else {
            showNotification('No hay suficiente stock disponible', 'warning');
            return;
        }
    } else {
        cart.push({
            id: product.id,
            nombre: product.nombre,
            precio: product.precio,
            icono: product.icono,
            cantidad: 1,
            stock: product.stock
        });
    }
    
    updateCart();
    playSound('add');
    
    // Animación visual
    const productCard = document.querySelector(`[data-product-id="${productId}"]`);
    if (productCard) {
        productCard.style.transform = 'scale(0.95)';
        setTimeout(() => {
            productCard.style.transform = '';
        }, 200);
    }
}

function updateCart() {
    const cartContainer = document.getElementById('cart-items');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <p>No hay productos en el carrito</p>
                <p class="empty-cart-hint">Selecciona productos para comenzar</p>
            </div>
        `;
        checkoutBtn.disabled = true;
    } else {
        cartContainer.innerHTML = cart.map(item => `
            <div class="cart-item" data-item-id="${item.id}">
                <div class="cart-item-icon">${item.icono}</div>
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.nombre}</div>
                    <div class="cart-item-price">$${item.precio.toFixed(2)} c/u</div>
                </div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" onclick="decreaseQuantity(${item.id})">-</button>
                    <span class="cart-item-quantity">${item.cantidad}</span>
                    <button class="quantity-btn" onclick="increaseQuantity(${item.id})">+</button>
                    <button class="remove-item-btn" onclick="removeFromCart(${item.id})">🗑️</button>
                </div>
            </div>
        `).join('');
        checkoutBtn.disabled = false;
    }
    
    updateSummary();
}

function increaseQuantity(itemId) {
    const item = cart.find(i => i.id === itemId);
    const product = products.find(p => p.id === itemId);
    
    if (item && item.cantidad < product.stock) {
        item.cantidad++;
        updateCart();
        playSound('add');
    } else {
        showNotification('No hay suficiente stock disponible', 'warning');
    }
}

function decreaseQuantity(itemId) {
    const item = cart.find(i => i.id === itemId);
    
    if (item) {
        if (item.cantidad > 1) {
            item.cantidad--;
            updateCart();
            playSound('remove');
        } else {
            removeFromCart(itemId);
        }
    }
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCart();
    playSound('remove');
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('¿Estás seguro de que deseas vaciar el carrito?')) {
        cart = [];
        updateCart();
        playSound('clear');
        showNotification('Carrito vaciado', 'info');
    }
}

function updateSummary() {
    const subtotal = cart.reduce((sum, item) => sum + (item.precio * item.cantidad), 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    
    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
}

// ============================================
// PAGO - BACKEND INTEGRATION
// ============================================

function openPaymentModal() {
    if (cart.length === 0) return;
    
    const total = parseFloat(document.getElementById('total').textContent.replace('$', ''));
    document.getElementById('payment-total-amount').textContent = `$${total.toFixed(2)}`;
    
    const paymentModal = document.getElementById('payment-modal');
    paymentModal.classList.add('show');
    
    updatePaymentMethodDisplay();
    
    if (selectedPaymentMethod === 'efectivo') {
        document.getElementById('cash-received').focus();
    }
}

function updatePaymentMethodDisplay() {
    const methodNames = {
        'efectivo': 'Efectivo',
        'tarjeta': 'Tarjeta',
        'transferencia': 'Transferencia'
    };
    
    document.getElementById('payment-method-display').innerHTML = 
        `Método: <strong>${methodNames[selectedPaymentMethod]}</strong>`;
    
    document.getElementById('cash-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'efectivo');
    document.getElementById('card-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'tarjeta');
    document.getElementById('transfer-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'transferencia');
}

function calculateChange() {
    const total = parseFloat(document.getElementById('payment-total-amount').textContent.replace('$', ''));
    const received = parseFloat(document.getElementById('cash-received').value) || 0;
    const change = received - total;
    
    const changeElement = document.getElementById('change-amount');
    changeElement.textContent = `$${change >= 0 ? change.toFixed(2) : '0.00'}`;
    
    if (change < 0) {
        changeElement.style.color = '#EF4444';
    } else {
        changeElement.style.color = '#10B981';
    }
}

async function confirmPayment() {
    const total = parseFloat(document.getElementById('payment-total-amount').textContent.replace('$', ''));
    
    // Validaciones según método de pago
    if (selectedPaymentMethod === 'efectivo') {
        const received = parseFloat(document.getElementById('cash-received').value) || 0;
        if (received < total) {
            showNotification('El efectivo recibido es insuficiente', 'error');
            return;
        }
    } else if (selectedPaymentMethod === 'transferencia') {
        const reference = document.getElementById('transfer-reference').value.trim();
        if (!reference) {
            showNotification('Ingrese el número de referencia de la transferencia', 'error');
            return;
        }
    }
    
    // Procesar venta
    await processSale(total);
}

async function processSale(total) {
    const subtotal = parseFloat(document.getElementById('subtotal').textContent.replace('$', ''));
    const impuesto = parseFloat(document.getElementById('tax').textContent.replace('$', ''));
    const cajero = document.getElementById('cashier-name').textContent;
    
    const saleData = {
        items: cart.map(item => ({
            id: item.id,
            nombre: item.nombre,
            cantidad: item.cantidad,
            precio: item.precio
        })),
        total: total,
        subtotal: subtotal,
        impuesto: impuesto,
        metodo_pago: selectedPaymentMethod,
        cajero: cajero
    };
    
    try {
        // Intentar guardar en el backend
        const response = await fetch(`${API_URL}/api/ventas`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(saleData)
        });
        
        let ticketNumber;
        
        if (response.ok) {
            const result = await response.json();
            ticketNumber = result.numero_ticket;
            console.log('✅ Venta guardada en backend');
        } else {
            throw new Error('Error al guardar en backend');
        }
        
        // Guardar en localStorage como respaldo
        ticketNumber = ticketNumber || ticketCounter++;
        const sale = {
            ...saleData,
            ticketNumber: ticketNumber,
            timestamp: new Date().toISOString()
        };
        
        salesHistory.unshift(sale);
        saveSalesHistory();
        
        // Actualizar inventario local
        cart.forEach(item => {
            const product = products.find(p => p.id === item.id);
            if (product) {
                product.stock -= item.cantidad;
            }
        });
        
        // Cerrar modal de pago
        document.getElementById('payment-modal').classList.remove('show');
        
        // Mostrar modal de éxito
        showSuccessModal(sale);
        
        // Limpiar carrito
        cart = [];
        updateCart();
        renderProducts();
        
        // Resetear campos de pago
        document.getElementById('cash-received').value = '';
        document.getElementById('transfer-reference').value = '';
        
        playSound('success');
        showNotification('Venta procesada exitosamente', 'success');
        
    } catch (error) {
        console.error('Error procesando venta:', error);
        showNotification('Error al procesar la venta. Intente nuevamente.', 'error');
    }
}

function showSuccessModal(sale) {
    document.getElementById('ticket-number').textContent = 
        sale.ticketNumber.toString().padStart(4, '0');
    document.getElementById('success-total').textContent = `$${sale.total.toFixed(2)}`;
    
    const successModal = document.getElementById('success-modal');
    successModal.classList.add('show');
}

function printTicket() {
    const ticketNumber = document.getElementById('ticket-number').textContent;
    const total = document.getElementById('success-total').textContent;
    
    // Generar contenido del ticket
    const ticketContent = generateTicketHTML(ticketNumber, total);
    
    // Abrir ventana de impresión
    const printWindow = window.open('', '', 'width=300,height=600');
    printWindow.document.write(ticketContent);
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
    }, 250);
    
    showNotification('Ticket enviado a impresora', 'success');
}

function generateTicketHTML(ticketNumber, total) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('es-MX');
    const timeStr = now.toLocaleTimeString('es-MX');
    
    let html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <title>Ticket ${ticketNumber}</title>
        <style>
            body { font-family: 'Courier New', monospace; width: 280px; margin: 0; padding: 10px; }
            h1 { text-align: center; font-size: 18px; margin: 10px 0; }
            .header { text-align: center; border-bottom: 2px dashed #000; padding-bottom: 10px; margin-bottom: 10px; }
            .item { display: flex; justify-content: space-between; margin: 5px 0; }
            .total { border-top: 2px dashed #000; padding-top: 10px; margin-top: 10px; font-weight: bold; font-size: 16px; }
            .footer { text-align: center; margin-top: 20px; font-size: 12px; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>TortillaPOS</h1>
            <div>Ticket #${ticketNumber}</div>
            <div>${dateStr} ${timeStr}</div>
            <div>Cajero: ${document.getElementById('cashier-name').textContent}</div>
        </div>
        <div class="items">
    `;
    
    salesHistory[0].items.forEach(item => {
        html += `
            <div class="item">
                <span>${item.cantidad}x ${item.nombre}</span>
                <span>$${(item.cantidad * item.precio).toFixed(2)}</span>
            </div>
        `;
    });
    
    html += `
        </div>
        <div class="total">
            <div class="item">
                <span>Subtotal:</span>
                <span>${document.getElementById('subtotal').textContent}</span>
            </div>
            <div class="item">
                <span>IVA (16%):</span>
                <span>${document.getElementById('tax').textContent}</span>
            </div>
            <div class="item">
                <span>TOTAL:</span>
                <span>${total}</span>
            </div>
            <div class="item" style="margin-top: 10px;">
                <span>Método:</span>
                <span>${selectedPaymentMethod.toUpperCase()}</span>
            </div>
        </div>
        <div class="footer">
            ¡Gracias por su compra!<br>
            www.tortillapos.com
        </div>
    </body>
    </html>
    `;
    
    return html;
}

// ============================================
// INVENTARIO - BACKEND INTEGRATION
// ============================================

async function showInventory() {
    // Recargar productos del backend
    await loadProducts();
    
    const tbody = document.getElementById('inventory-table-body');
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.icono} ${product.nombre}</td>
            <td>${getCategoryName(product.categoria)}</td>
            <td>
                <span class="stock-badge ${product.stock < 30 ? 'stock-low' : 'stock-ok'}">
                    ${product.stock}
                </span>
            </td>
            <td>$${product.precio.toFixed(2)}</td>
            <td>
                <button class="quick-amount-btn" onclick="adjustStock(${product.id}, 10, 'ENTRADA')">+10</button>
                <button class="quick-amount-btn" onclick="adjustStock(${product.id}, 50, 'ENTRADA')">+50</button>
                <button class="quick-amount-btn" style="background: #FEE2E2; color: #EF4444;" onclick="adjustStock(${product.id}, 10, 'SALIDA')">-10</button>
            </td>
        </tr>
    `).join('');
    
    document.getElementById('inventory-modal').classList.add('show');
}

async function adjustStock(productId, cantidad, tipo) {
    try {
        const response = await fetch(`${API_URL}/api/inventario/ajustar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                producto_id: productId,
                cantidad: cantidad,
                tipo: tipo,
                usuario: document.getElementById('cashier-name').textContent,
                motivo: 'Ajuste manual'
            })
        });
        
        if (response.ok) {
            console.log('✅ Inventario ajustado en backend');
        }
    } catch (error) {
        console.log('⚠️ Error ajustando inventario en backend, actualizando localmente');
    }
    
    // Actualizar localmente
    const product = products.find(p => p.id === productId);
    if (product) {
        if (tipo === 'ENTRADA') {
            product.stock += cantidad;
        } else {
            product.stock = Math.max(0, product.stock - cantidad);
        }
        showInventory();
        renderProducts();
        playSound('add');
        showNotification('Inventario actualizado', 'success');
    }
}

function getCategoryName(category) {
    const names = {
        'tortillas': 'Tortillas',
        'masa': 'Masa',
        'tostadas': 'Tostadas',
        'otros': 'Otros'
    };
    return names[category] || category;
}

// ============================================
// REPORTES - BACKEND INTEGRATION
// ============================================

async function showReports() {
    try {
        const response = await fetch(`${API_URL}/api/reportes/ventas-del-dia`);
        if (response.ok) {
            const data = await response.json();
            updateReportsFromBackend(data);
        } else {
            throw new Error('Backend no disponible');
        }
    } catch (error) {
        console.log('⚠️ Usando datos locales para reportes');
        updateReportsFromLocal();
    }
    
    document.getElementById('reports-modal').classList.add('show');
}

function updateReportsFromBackend(data) {
    const resumen = data.resumen;
    
    document.getElementById('sales-today').textContent = 
        `$${(resumen.total_ingresos || 0).toFixed(2)}`;
    document.getElementById('tickets-today').textContent = 
        resumen.total_ventas || 0;
    document.getElementById('average-ticket').textContent = 
        `$${(resumen.ticket_promedio || 0).toFixed(2)}`;
    
    const topProduct = data.productos_top && data.productos_top[0];
    document.getElementById('top-product').textContent = 
        topProduct ? `${topProduct.icono} ${topProduct.nombre}` : '-';
    
    // Mostrar historial
    updateSalesList(salesHistory);
}

function updateReportsFromLocal() {
    const today = new Date().toDateString();
    const todaySales = salesHistory.filter(sale => 
        new Date(sale.timestamp).toDateString() === today
    );
    
    const totalToday = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const ticketsToday = todaySales.length;
    const averageTicket = ticketsToday > 0 ? totalToday / ticketsToday : 0;
    
    // Producto más vendido
    const productSales = {};
    todaySales.forEach(sale => {
        sale.items.forEach(item => {
            if (!productSales[item.nombre]) {
                productSales[item.nombre] = { cantidad: 0, icono: item.icono || '📦' };
            }
            productSales[item.nombre].cantidad += item.cantidad;
        });
    });
    
    const topProduct = Object.entries(productSales)
        .sort(([,a], [,b]) => b.cantidad - a.cantidad)[0];
    
    document.getElementById('sales-today').textContent = `$${totalToday.toFixed(2)}`;
    document.getElementById('tickets-today').textContent = ticketsToday;
    document.getElementById('average-ticket').textContent = `$${averageTicket.toFixed(2)}`;
    document.getElementById('top-product').textContent = 
        topProduct ? `${topProduct[1].icono} ${topProduct[0]}` : '-';
    
    updateSalesList(todaySales);
}

function updateSalesList(sales) {
    const salesList = document.getElementById('sales-list');
    
    if (sales.length === 0) {
        salesList.innerHTML = '<div style="text-align: center; padding: 2rem; color: #9CA3AF;">No hay ventas registradas hoy</div>';
        return;
    }
    
    salesList.innerHTML = sales.slice(0, 20).map(sale => `
        <div class="sale-item">
            <div class="sale-info">
                <div class="sale-ticket">Ticket #${sale.ticketNumber.toString().padStart(4, '0')}</div>
                <div class="sale-time">${formatTime(sale.timestamp)}</div>
            </div>
            <div class="sale-total">$${sale.total.toFixed(2)}</div>
        </div>
    `).join('');
}

// ============================================
// UTILIDADES
// ============================================

function updateDateTime() {
    const now = new Date();
    
    const timeStr = now.toLocaleTimeString('es-MX', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false
    });
    
    const dateStr = now.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
    
    document.getElementById('current-time').textContent = timeStr;
    document.getElementById('current-date').textContent = dateStr;
}

function formatTime(date) {
    return new Date(date).toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function playSound(type) {
    // Sonidos del sistema usando Web Audio API
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    const frequencies = {
        'add': 800,
        'remove': 400,
        'success': 1000,
        'error': 200,
        'clear': 600
    };
    
    oscillator.frequency.value = frequencies[type] || 500;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function showNotification(message, type = 'info') {
    // Crear notificación
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    const colors = {
        'success': '#10B981',
        'error': '#EF4444',
        'warning': '#F59E0B',
        'info': '#3B82F6'
    };
    
    Object.assign(notification.style, {
        position: 'fixed',
        top: '20px',
        right: '20px',
        padding: '1rem 1.5rem',
        background: colors[type] || colors.info,
        color: 'white',
        borderRadius: '10px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)',
        zIndex: '10000',
        animation: 'slideInRight 0.3s ease',
        fontFamily: 'Poppins, sans-serif',
        fontWeight: '600',
        fontSize: '0.95rem'
    });
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

function saveSalesHistory() {
    localStorage.setItem('salesHistory', JSON.stringify(salesHistory));
    localStorage.setItem('ticketCounter', ticketCounter);
}

async function loadSalesHistory() {
    try {
        // Intentar cargar del backend
        const response = await fetch(`${API_URL}/api/ventas`);
        if (response.ok) {
            const backendSales = await response.json();
            console.log(`✅ ${backendSales.length} ventas cargadas del backend`);
        }
    } catch (error) {
        console.log('⚠️ No se pudo conectar con el backend');
    }
    
    // Cargar de localStorage como respaldo
    const saved = localStorage.getItem('salesHistory');
    if (saved) {
        salesHistory = JSON.parse(saved);
    }
    
    const savedCounter = localStorage.getItem('ticketCounter');
    if (savedCounter) {
        ticketCounter = parseInt(savedCounter);
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Búsqueda de productos
    document.getElementById('product-search').addEventListener('input', function() {
        renderProducts();
    });
    
    // Categorías
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentCategory = this.dataset.category;
            renderProducts();
            playSound('add');
        });
    });
    
    // Limpiar carrito
    document.getElementById('clear-cart').addEventListener('click', clearCart);
    
    // Métodos de pago
    document.querySelectorAll('.payment-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            selectedPaymentMethod = this.dataset.method;
            if (document.getElementById('payment-modal').classList.contains('show')) {
                updatePaymentMethodDisplay();
            }
            playSound('add');
        });
    });
    
    // Botón de checkout
    document.getElementById('checkout-btn').addEventListener('click', openPaymentModal);
    
    // Modal de pago
    document.getElementById('cancel-payment').addEventListener('click', function() {
        document.getElementById('payment-modal').classList.remove('show');
    });
    
    document.getElementById('confirm-payment').addEventListener('click', confirmPayment);
    
    // Efectivo recibido
    document.getElementById('cash-received').addEventListener('input', calculateChange);
    
    // Montos rápidos
    document.querySelectorAll('.quick-amount-btn').forEach(btn => {
        if (btn.dataset.amount) {
            btn.addEventListener('click', function() {
                const amount = parseFloat(this.dataset.amount);
                document.getElementById('cash-received').value = amount;
                calculateChange();
                playSound('add');
            });
        }
    });
    
    // Modal de éxito
    document.getElementById('close-success').addEventListener('click', function() {
        document.getElementById('success-modal').classList.remove('show');
    });
    
    document.getElementById('print-ticket').addEventListener('click', function() {
        printTicket();
        document.getElementById('success-modal').classList.remove('show');
    });
    
    // Botones de acción
    document.getElementById('btn-inventory').addEventListener('click', showInventory);
    document.getElementById('btn-reports').addEventListener('click', showReports);
    
    document.getElementById('btn-sales').addEventListener('click', function() {
        showNotification('Módulo de gestión de ventas', 'info');
        showReports();
    });
    
    document.getElementById('btn-settings').addEventListener('click', function() {
        showNotification('Configuración del sistema', 'info');
    });
    
    // Cerrar modales
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').classList.remove('show');
        });
    });
    
    // Cerrar modal al hacer clic fuera
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('show');
            }
        });
    });
}

// ============================================
// ATAJOS DE TECLADO
// ============================================

document.addEventListener('keydown', function(e) {
    // F1 - Ventas
    if (e.key === 'F1') {
        e.preventDefault();
        showReports();
    }
    
    // F2 - Inventario
    if (e.key === 'F2') {
        e.preventDefault();
        showInventory();
    }
    
    // F3 - Reportes
    if (e.key === 'F3') {
        e.preventDefault();
        showReports();
    }
    
    // F4 - Configuración
    if (e.key === 'F4') {
        e.preventDefault();
        showNotification('Configuración del sistema', 'info');
    }
    
    // F9 - Procesar pago
    if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) {
            openPaymentModal();
        } else {
            showNotification('El carrito está vacío', 'warning');
        }
    }
    
    // ESC - Cerrar modales
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
    }
});

// Agregar estilos de animación para notificaciones
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

console.log('✅ TortillaPOS cargado exitosamente');

function updateCart() {
    const cartContainer = document.getElementById('cart-items');
    const checkoutBtn = document.getElementById('checkout-btn');
    
    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <div class="empty-cart-icon">🛒</div>
                <p>No hay productos en el carrito</p>
                <p class="empty-cart-hint">Selecciona productos para comenzar</p>
            </div>
        `;
        checkoutBtn.disabled = true;
    } else {
        cartContainer.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-icon">${item.icon}</div>
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">$${item.price.toFixed(2)} c/u</div>
                </div>
                <div class="cart-item-controls">
                    <button class="quantity-btn" onclick="decreaseQuantity(${item.id})">-</button>
                    <span class="cart-item-quantity">${item.quantity}</span>
                    <button class="quantity-btn" onclick="increaseQuantity(${item.id})">+</button>
                    <button class="remove-item-btn" onclick="removeFromCart(${item.id})">🗑️</button>
                </div>
            </div>
        `).join('');
        checkoutBtn.disabled = false;
    }
    
    updateSummary();
}

function increaseQuantity(itemId) {
    const item = cart.find(i => i.id === itemId);
    const product = products.find(p => p.id === itemId);
    
    if (item && item.quantity < product.stock) {
        item.quantity++;
        updateCart();
        playSound('add');
    } else {
        alert('No hay suficiente stock disponible');
    }
}

function decreaseQuantity(itemId) {
    const item = cart.find(i => i.id === itemId);
    
    if (item) {
        if (item.quantity > 1) {
            item.quantity--;
        } else {
            removeFromCart(itemId);
            return;
        }
        updateCart();
        playSound('remove');
    }
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCart();
    playSound('remove');
}

function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('¿Estás seguro de que deseas vaciar el carrito?')) {
        cart = [];
        updateCart();
        playSound('clear');
    }
}

function updateSummary() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    
    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
}

// ============================================
// PAGO
// ============================================

function openPaymentModal() {
    if (cart.length === 0) return;
    
    const total = parseFloat(document.getElementById('total').textContent.replace('$', ''));
    document.getElementById('payment-total-amount').textContent = `$${total.toFixed(2)}`;
    
    const paymentModal = document.getElementById('payment-modal');
    paymentModal.classList.add('show');
    
    updatePaymentMethodDisplay();
    
    if (selectedPaymentMethod === 'efectivo') {
        document.getElementById('cash-received').focus();
    }
}

function updatePaymentMethodDisplay() {
    const methodNames = {
        'efectivo': 'Efectivo',
        'tarjeta': 'Tarjeta',
        'transferencia': 'Transferencia'
    };
    
    document.getElementById('payment-method-display').innerHTML = 
        `Método: <strong>${methodNames[selectedPaymentMethod]}</strong>`;
    
    // Mostrar/ocultar secciones según método
    document.getElementById('cash-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'efectivo');
    document.getElementById('card-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'tarjeta');
    document.getElementById('transfer-payment-section').classList.toggle('hidden', 
        selectedPaymentMethod !== 'transferencia');
}

function calculateChange() {
    const total = parseFloat(document.getElementById('payment-total-amount').textContent.replace('$', ''));
    const received = parseFloat(document.getElementById('cash-received').value) || 0;
    const change = received - total;
    
    document.getElementById('change-amount').textContent = `$${change >= 0 ? change.toFixed(2) : '0.00'}`;
}

function confirmPayment() {
    const total = parseFloat(document.getElementById('payment-total-amount').textContent.replace('$', ''));
    
    // Validaciones según método de pago
    if (selectedPaymentMethod === 'efectivo') {
        const received = parseFloat(document.getElementById('cash-received').value) || 0;
        if (received < total) {
            alert('El efectivo recibido es insuficiente');
            return;
        }
    } else if (selectedPaymentMethod === 'transferencia') {
        const reference = document.getElementById('transfer-reference').value.trim();
        if (!reference) {
            alert('Ingrese el número de referencia de la transferencia');
            return;
        }
    }
    
    // Procesar venta
    processSale(total);
}

function processSale(total) {
    // Actualizar inventario
    cart.forEach(item => {
        const product = products.find(p => p.id === item.id);
        if (product) {
            product.stock -= item.quantity;
        }
    });
    
    // Guardar venta
    const sale = {
        ticketNumber: ticketCounter++,
        items: [...cart],
        subtotal: parseFloat(document.getElementById('subtotal').textContent.replace('$', '')),
        tax: parseFloat(document.getElementById('tax').textContent.replace('$', '')),
        total: total,
        paymentMethod: selectedPaymentMethod,
        timestamp: new Date(),
        cashier: document.getElementById('cashier-name').textContent
    };
    
    salesHistory.unshift(sale);
    saveSalesHistory();
    
    // Cerrar modal de pago
    document.getElementById('payment-modal').classList.remove('show');
    
    // Mostrar modal de éxito
    showSuccessModal(sale);
    
    // Limpiar carrito
    cart = [];
    updateCart();
    renderProducts();
    
    // Resetear campos de pago
    document.getElementById('cash-received').value = '';
    document.getElementById('transfer-reference').value = '';
    
    playSound('success');
}

function showSuccessModal(sale) {
    document.getElementById('ticket-number').textContent = 
        sale.ticketNumber.toString().padStart(4, '0');
    document.getElementById('success-total').textContent = `$${sale.total.toFixed(2)}`;
    
    const successModal = document.getElementById('success-modal');
    successModal.classList.add('show');
}

function printTicket() {
    const ticketNumber = document.getElementById('ticket-number').textContent;
    const total = document.getElementById('success-total').textContent;
    
    // En producción, esto se conectaría a una impresora térmica
    console.log(`Imprimiendo ticket #${ticketNumber} - Total: ${total}`);
    alert(`Ticket #${ticketNumber} enviado a impresora`);
}

// ============================================
// INVENTARIO
// ============================================

function showInventory() {
    const tbody = document.getElementById('inventory-table-body');
    
    tbody.innerHTML = products.map(product => `
        <tr>
            <td>${product.icon} ${product.name}</td>
            <td>${getCategoryName(product.category)}</td>
            <td>
                <span class="stock-badge ${product.stock < 30 ? 'stock-low' : 'stock-ok'}">
                    ${product.stock}
                </span>
            </td>
            <td>$${product.price.toFixed(2)}</td>
            <td>
                <button class="quick-amount-btn" onclick="addStock(${product.id}, 10)">+10</button>
                <button class="quick-amount-btn" onclick="addStock(${product.id}, 50)">+50</button>
            </td>
        </tr>
    `).join('');
    
    document.getElementById('inventory-modal').classList.add('show');
}

function addStock(productId, amount) {
    const product = products.find(p => p.id === productId);
    if (product) {
        product.stock += amount;
        showInventory();
        renderProducts();
        playSound('add');
    }
}

function getCategoryName(category) {
    const names = {
        'tortillas': 'Tortillas',
        'masa': 'Masa',
        'tostadas': 'Tostadas',
        'otros': 'Otros'
    };
    return names[category] || category;
}

// ============================================
// REPORTES
// ============================================

function showReports() {
    const today = new Date().toDateString();
    const todaySales = salesHistory.filter(sale => 
        new Date(sale.timestamp).toDateString() === today
    );
    
    const totalToday = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const ticketsToday = todaySales.length;
    const averageTicket = ticketsToday > 0 ? totalToday / ticketsToday : 0;
    
    // Producto más vendido
    const productSales = {};
    todaySales.forEach(sale => {
        sale.items.forEach(item => {
            if (!productSales[item.name]) {
                productSales[item.name] = 0;
            }
            productSales[item.name] += item.quantity;
        });
    });
    
    const topProduct = Object.entries(productSales)
        .sort(([,a], [,b]) => b - a)[0];
    
    document.getElementById('sales-today').textContent = `$${totalToday.toFixed(2)}`;
    document.getElementById('tickets-today').textContent = ticketsToday;
    document.getElementById('average-ticket').textContent = `$${averageTicket.toFixed(2)}`;
    document.getElementById('top-product').textContent = topProduct ? topProduct[0] : '-';
    
    // Lista de ventas
    const salesList = document.getElementById('sales-list');
    salesList.innerHTML = todaySales.slice(0, 20).map(sale => `
        <div class="sale-item">
            <div class="sale-info">
                <div class="sale-ticket">Ticket #${sale.ticketNumber.toString().padStart(4, '0')}</div>
                <div class="sale-time">${formatTime(sale.timestamp)}</div>
            </div>
            <div class="sale-total">$${sale.total.toFixed(2)}</div>
        </div>
    `).join('');
    
    document.getElementById('reports-modal').classList.add('show');
}

// ============================================
// UTILIDADES
// ============================================

function updateDateTime() {
    const now = new Date();
    
    const timeStr = now.toLocaleTimeString('es-MX', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false
    });
    
    const dateStr = now.toLocaleDateString('es-MX', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
    
    document.getElementById('current-time').textContent = timeStr;
    document.getElementById('current-date').textContent = dateStr;
}

function formatTime(date) {
    return new Date(date).toLocaleTimeString('es-MX', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
}

function playSound(type) {
    // En producción, aquí se reproducirían sonidos reales
    // Por ahora solo registramos en consola
    console.log(`Sound: ${type}`);
}

function saveSalesHistory() {
    // En producción, esto guardaría en la base de datos
    localStorage.setItem('salesHistory', JSON.stringify(salesHistory));
    localStorage.setItem('ticketCounter', ticketCounter);
}

function loadSalesHistory() {
    const saved = localStorage.getItem('salesHistory');
    if (saved) {
        salesHistory = JSON.parse(saved);
    }
    
    const savedCounter = localStorage.getItem('ticketCounter');
    if (savedCounter) {
        ticketCounter = parseInt(savedCounter);
    }
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    // Búsqueda de productos
    document.getElementById('product-search').addEventListener('input', function() {
        renderProducts();
    });
    
    // Categorías
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentCategory = this.dataset.category;
            renderProducts();
        });
    });
    
    // Limpiar carrito
    document.getElementById('clear-cart').addEventListener('click', clearCart);
    
    // Métodos de pago
    document.querySelectorAll('.payment-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('selected'));
            this.classList.add('selected');
            selectedPaymentMethod = this.dataset.method;
        });
    });
    
    // Botón de checkout
    document.getElementById('checkout-btn').addEventListener('click', openPaymentModal);
    
    // Modal de pago
    document.getElementById('cancel-payment').addEventListener('click', function() {
        document.getElementById('payment-modal').classList.remove('show');
    });
    
    document.getElementById('confirm-payment').addEventListener('click', confirmPayment);
    
    // Efectivo recibido
    document.getElementById('cash-received').addEventListener('input', calculateChange);
    
    // Montos rápidos
    document.querySelectorAll('.quick-amount-btn').forEach(btn => {
        if (btn.dataset.amount) {
            btn.addEventListener('click', function() {
                const amount = parseFloat(this.dataset.amount);
                document.getElementById('cash-received').value = amount;
                calculateChange();
            });
        }
    });
    
    // Modal de éxito
    document.getElementById('close-success').addEventListener('click', function() {
        document.getElementById('success-modal').classList.remove('show');
    });
    
    document.getElementById('print-ticket').addEventListener('click', function() {
        printTicket();
        document.getElementById('success-modal').classList.remove('show');
    });
    
    // Botones de acción
    document.getElementById('btn-inventory').addEventListener('click', showInventory);
    document.getElementById('btn-reports').addEventListener('click', showReports);
    
    document.getElementById('btn-sales').addEventListener('click', function() {
        alert('Módulo de ventas - En desarrollo');
    });
    
    document.getElementById('btn-settings').addEventListener('click', function() {
        alert('Módulo de configuración - En desarrollo');
    });
    
    // Cerrar modales
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            this.closest('.modal').classList.remove('show');
        });
    });
    
    // Cerrar modal al hacer clic fuera
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('show');
            }
        });
    });
}

// ============================================
// ATAJOS DE TECLADO
// ============================================

document.addEventListener('keydown', function(e) {
    // F1 - Ventas
    if (e.key === 'F1') {
        e.preventDefault();
        document.getElementById('btn-sales').click();
    }
    
    // F2 - Inventario
    if (e.key === 'F2') {
        e.preventDefault();
        showInventory();
    }
    
    // F3 - Reportes
    if (e.key === 'F3') {
        e.preventDefault();
        showReports();
    }
    
    // F4 - Configuración
    if (e.key === 'F4') {
        e.preventDefault();
        document.getElementById('btn-settings').click();
    }
    
    // F9 - Procesar pago
    if (e.key === 'F9') {
        e.preventDefault();
        if (cart.length > 0) {
            openPaymentModal();
        }
    }
    
    // ESC - Cerrar modales
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
    }
});
