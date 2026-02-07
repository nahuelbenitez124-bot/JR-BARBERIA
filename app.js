// Registrar Service Worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('SW registrado'))
            .catch(err => console.log('Error SW:', err));
    });
}

const barberos = ['Agus', 'Gonza', 'Guido', 'Pablo', 'Junior'];
const porcentajes = {
    'Agus': { barbero: 45, barberia: 55 },
    'Gonza': { barbero: 45, barberia: 55 },
    'Guido': { barbero: 50, barberia: 50 },
    'Pablo': { barbero: 45, barberia: 55 },
    'Junior': { barbero: 0, barberia: 100 }
};
const servicios = {
    'Corte': 14000,
    'Corte y Barba': 16000,
    'Barba': 8000
};

let cortes = JSON.parse(localStorage.getItem('cortesBarberiaData')) || [];
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('installBanner').classList.add('show');
});

document.getElementById('installBtn').addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        document.getElementById('installBanner').classList.remove('show');
        if (outcome === 'accepted') {
            showNotification('✅ App instalada');
        }
    } else {
        showNotification('ℹ️ Menú > Agregar a pantalla de inicio');
    }
});

function saveData() {
    localStorage.setItem('cortesBarberiaData', JSON.stringify(cortes));
}

function registrarCorte(barbero, servicio) {
    cortes.push({
        id: Date.now(),
        fecha: new Date().toISOString(),
        barbero: barbero,
        servicio: servicio,
        precio: servicios[servicio]
    });
    saveData();
    showNotification(`✅ ${barbero} - ${servicio}`);
    renderAll();
}

function showNotification(message) {
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.textContent = message;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 2500);
}

function filtrarCortes(periodo) {
    const ahora = new Date();
    const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
    
    return cortes.filter(corte => {
        const fecha = new Date(corte.fecha);
        switch(periodo) {
            case 'hoy':
                return fecha >= hoy;
            case 'semana':
                const inicioSemana = new Date(hoy);
                inicioSemana.setDate(hoy.getDate() - hoy.getDay());
                return fecha >= inicioSemana;
            case 'mes':
                return fecha.getMonth() === ahora.getMonth() && fecha.getFullYear() === ahora.getFullYear();
            case 'ano':
                return fecha.getFullYear() === ahora.getFullYear();
            default:
                return true;
        }
    });
}

function calcularStatsBarbero(cortesperiodo, barbero) {
    const cortesBarbero = cortesperiodo.filter(c => c.barbero === barbero);
    const stats = {
        totalCortes: cortesBarbero.length,
        totalDinero: 0,
        porServicio: {}
    };

    Object.keys(servicios).forEach(servicio => {
        stats.porServicio[servicio] = { cantidad: 0, subtotal: 0 };
    });

    cortesBarbero.forEach(corte => {
        stats.totalDinero += corte.precio;
        stats.porServicio[corte.servicio].cantidad++;
        stats.porServicio[corte.servicio].subtotal += corte.precio;
    });

    return stats;
}

function renderRegistro() {
    const grid = document.getElementById('registroGrid');
    grid.innerHTML = '';
    
    barberos.forEach(barbero => {
        const card = document.createElement('div');
        card.className = 'barbero-card';
        card.innerHTML = `
            <div class="barbero-name">${barbero}</div>
            <div class="service-buttons">
                ${Object.keys(servicios).map(servicio => `
                    <button class="service-btn" onclick="registrarCorte('${barbero}', '${servicio}')">
                        ${servicio}<br>$${servicios[servicio].toLocaleString()}
                    </button>
                `).join('')}
            </div>
        `;
        grid.appendChild(card);
    });
}

function renderResumen(periodo, totalesId, gananciasId, resumenId) {
    const cortesperiodo = filtrarCortes(periodo);
    let totalCortesGeneral = 0;
    let totalDineroGeneral = 0;
    let totalParaBarberos = 0;
    let totalParaBarberia = 0;
    
    barberos.forEach(barbero => {
        const stats = calcularStatsBarbero(cortesperiodo, barbero);
        totalCortesGeneral += stats.totalCortes;
        totalDineroGeneral += stats.totalDinero;
        totalParaBarberos += Math.round(stats.totalDinero * porcentajes[barbero].barbero / 100);
        totalParaBarberia += Math.round(stats.totalDinero * porcentajes[barbero].barberia / 100);
    });

    document.getElementById(totalesId).innerHTML = `
        <div class="general-stat">
            <div class="general-stat-label">Total Cortes</div>
            <div class="general-stat-value">${totalCortesGeneral}</div>
        </div>
        <div class="general-stat">
            <div class="general-stat-label">Total Ventas</div>
            <div class="general-stat-value">$${totalDineroGeneral.toLocaleString()}</div>
        </div>
    `;

    document.getElementById(gananciasId).innerHTML = `
        <div class="general-stat">
            <div class="general-stat-label">💰 Ganancia Barbería</div>
            <div class="general-stat-value">$${totalParaBarberia.toLocaleString()}</div>
        </div>
        <div class="general-stat">
            <div class="general-stat-label">💵 Total a Barberos</div>
            <div class="general-stat-value">$${totalParaBarberos.toLocaleString()}</div>
        </div>
    `;

    const container = document.getElementById(resumenId);
    container.innerHTML = '';

    barberos.forEach(barbero => {
        const stats = calcularStatsBarbero(cortesperiodo, barbero);
        const montoBarbero = Math.round(stats.totalDinero * porcentajes[barbero].barbero / 100);
        const montoBarberia = Math.round(stats.totalDinero * porcentajes[barbero].barberia / 100);
        
        const section = document.createElement('div');
        section.className = 'barbero-section';
        section.innerHTML = `
            <div class="barbero-title-big">✂️ ${barbero.toUpperCase()}</div>
            <div class="servicios-detalle">
                ${Object.keys(servicios).map(servicio => `
                    <div class="servicio-card">
                        <div class="servicio-nombre">${servicio}</div>
                        <div class="servicio-cantidad">${stats.porServicio[servicio].cantidad}</div>
                        <div class="servicio-subtotal">$${stats.porServicio[servicio].subtotal.toLocaleString()}</div>
                    </div>
                `).join('')}
            </div>
            <div class="totales-barbero">
                <div class="total-item">
                    <div class="total-item-label">Total Cortes</div>
                    <div class="total-item-value">${stats.totalCortes}</div>
                </div>
                <div class="total-item">
                    <div class="total-item-label">Total Ventas</div>
                    <div class="total-item-value">$${stats.totalDinero.toLocaleString()}</div>
                </div>
            </div>
            <div class="distribucion-grid">
                <div class="dist-card barbero">
                    <div class="dist-label">💰 ${barbero} (${porcentajes[barbero].barbero}%)</div>
                    <div class="dist-value">$${montoBarbero.toLocaleString()}</div>
                </div>
                <div class="dist-card barberia">
                    <div class="dist-label">🏪 Barbería (${porcentajes[barbero].barberia}%)</div>
                    <div class="dist-value">$${montoBarberia.toLocaleString()}</div>
                </div>
            </div>
        `;
        container.appendChild(section);
    });
}

function renderAll() {
    renderRegistro();
    renderResumen('hoy', 'totalesHoy', 'gananciasHoy', 'resumenHoy');
    renderResumen('semana', 'totalesSemana', 'gananciasSemana', 'resumenSemana');
    renderResumen('mes', 'totalesMes', 'gananciasMes', 'resumenMes');
    renderResumen('ano', 'totalesAno', 'gananciasAno', 'resumenAno');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    event.target.classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

renderAll();
