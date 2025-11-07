// Gestion du tableau de bord élève
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user && user.type === 'student') {
        initStudentDashboard();
    }
});

function initStudentDashboard() {
    // Gestion de la navigation
    const navLinks = document.querySelectorAll('#student-dashboard .sidebar a[data-section]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('data-section');
            loadStudentSection(section);
            
            // Mettre à jour l'état actif
            navLinks.forEach(l => l.style.backgroundColor = '');
            link.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        });
    });

    // Charger le tableau de bord par défaut
    loadStudentSection('student-dashboard');
}

function loadStudentSection(section) {
    const content = document.getElementById('student-content');
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const student = DataStorage.getStudentById(user.id);
    
    if (!student) {
        content.innerHTML = '<p>Profil étudiant non trouvé. Veuillez contacter l\'administrateur.</p>';
        return;
    }
    
    switch(section) {
        case 'student-dashboard':
            content.innerHTML = renderStudentDashboard(student);
            break;
        case 'my-class':
            content.innerHTML = renderMyClass(student);
            break;
        case 'payments':
            content.innerHTML = renderPayments(student);
            loadStudentPayments(student.id);
            break;
        default:
            content.innerHTML = '<p>Section non trouvée</p>';
    }
}

function renderStudentDashboard(student) {
    const payments = DataStorage.getPaymentsByStudentId(student.id);
    const classes = DataStorage.getClasses();
    const classInfo = classes.find(c => c.id === student.classId);
    
    const totalPaid = payments.filter(p => p.verified).reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalPending = payments.filter(p => !p.verified).reduce((sum, p) => sum + (p.amount || 0), 0);
    const tuitionFee = 500000; // Frais de minerval par défaut en FBU
    const remaining = tuitionFee - totalPaid;
    
    return `
        <div class="dashboard-stats">
            <div class="stat-card">
                <h3>${classInfo?.name || student.classId}</h3>
                <p>Ma classe</p>
            </div>
            <div class="stat-card">
                <h3>${formatAmount(totalPaid)} FBU</h3>
                <p>Total payé</p>
            </div>
            <div class="stat-card">
                <h3>${formatAmount(remaining)} FBU</h3>
                <p>Reste à payer</p>
            </div>
            <div class="stat-card">
                <h3>${payments.filter(p => p.verified).length}</h3>
                <p>Paiements vérifiés</p>
            </div>
        </div>
        <div class="payment-summary">
            <h2>Résumé des paiements</h2>
            <div class="summary-card">
                <p><strong>Frais de minerval:</strong> ${formatAmount(tuitionFee)} FBU</p>
                <p><strong>Montant payé:</strong> ${formatAmount(totalPaid)} FBU</p>
                <p><strong>Montant restant:</strong> ${formatAmount(remaining)} FBU</p>
                ${totalPending > 0 ? `<p class="warning"><strong>En attente de vérification:</strong> ${formatAmount(totalPending)} FBU</p>` : ''}
            </div>
        </div>
        <div class="recent-payments">
            <h2>Derniers paiements</h2>
            <div class="payment-list">
                ${renderRecentPayments(payments)}
            </div>
        </div>
    `;
}

function renderRecentPayments(payments) {
    if (payments.length === 0) {
        return '<p>Aucun paiement enregistré</p>';
    }
    
    return payments.slice(-5).reverse().map(payment => `
        <div class="payment-item">
            <div class="payment-info">
                <i class="fas fa-money-bill-wave"></i>
                <div>
                    <strong>${formatAmount(payment.amount)} FBU</strong>
                    <small>${new Date(payment.date).toLocaleDateString('fr-FR')}</small>
                </div>
            </div>
            <span class="badge ${payment.verified ? 'badge-success' : 'badge-warning'}">
                ${payment.verified ? 'Vérifié' : 'En attente'}
            </span>
        </div>
    `).join('');
}

function renderMyClass(student) {
    const classes = DataStorage.getClasses();
    const classInfo = classes.find(c => c.id === student.classId);
    const students = DataStorage.getStudents();
    const classmates = students.filter(s => s.classId === student.classId && s.id !== student.id);
    
    return `
        <div class="class-info">
            <h2>Ma classe</h2>
            <div class="info-card">
                <h3>${classInfo?.name || student.classId}</h3>
                <p><strong>Section:</strong> ${student.section}</p>
                <p><strong>ID de classe:</strong> ${student.classId}</p>
            </div>
            <div class="classmates-section">
                <h3>Mes camarades de classe</h3>
                ${classmates.length > 0 ? `
                    <ul class="classmates-list">
                        ${classmates.map(s => `<li>${s.name} (${s.id})</li>`).join('')}
                    </ul>
                ` : '<p>Aucun autre élève dans cette classe</p>'}
            </div>
        </div>
    `;
}

function renderPayments(student) {
    return `
        <div class="section-header">
            <h2>Mes paiements</h2>
            <button class="btn btn-primary" onclick="showPaymentForm()">
                <i class="fas fa-plus"></i> Enregistrer un bordereau
            </button>
        </div>
        <div id="payment-form" class="form-modal hidden">
            <div class="modal-content">
                <h3>Enregistrer un bordereau de paiement</h3>
                <form id="new-payment-form" onsubmit="handleAddPayment(event)">
                    <div class="form-group">
                        <label>Montant payé (FBU):</label>
                        <input type="number" id="payment-amount" class="form-control" step="0.01" min="0" required>
                    </div>
                    <div class="form-group">
                        <label>Numéro de bordereau:</label>
                        <input type="text" id="payment-receipt" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>Date du paiement:</label>
                        <input type="date" id="payment-date" class="form-control" required>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Enregistrer</button>
                        <button type="button" class="btn btn-secondary" onclick="hidePaymentForm()">Annuler</button>
                    </div>
                </form>
            </div>
        </div>
        <div id="student-payments-list"></div>
    `;
}

function showPaymentForm() {
    document.getElementById('payment-form').classList.remove('hidden');
    document.getElementById('payment-date').value = new Date().toISOString().split('T')[0];
}

function hidePaymentForm() {
    document.getElementById('payment-form').classList.add('hidden');
    document.getElementById('new-payment-form').reset();
}

function handleAddPayment(e) {
    e.preventDefault();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    
    const payment = {
        id: 'PAY' + Date.now(),
        studentId: user.id,
        amount: parseFloat(document.getElementById('payment-amount').value),
        receiptNumber: document.getElementById('payment-receipt').value,
        date: document.getElementById('payment-date').value,
        verified: false,
        createdAt: new Date().toISOString()
    };
    
    DataStorage.addPayment(payment);
    hidePaymentForm();
    loadStudentPayments(user.id);
    alert('Bordereau enregistré avec succès! Il sera vérifié par l\'administrateur.');
}

function loadStudentPayments(studentId) {
    const payments = DataStorage.getPaymentsByStudentId(studentId);
    const container = document.getElementById('student-payments-list');
    
    if (payments.length === 0) {
        container.innerHTML = '<p>Aucun paiement enregistré</p>';
        return;
    }
    
    const totalPaid = payments.filter(p => p.verified).reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalPending = payments.filter(p => !p.verified).reduce((sum, p) => sum + (p.amount || 0), 0);
    
    container.innerHTML = `
        <div class="payments-summary">
            <div class="summary-item">
                <strong>Total payé (vérifié):</strong> ${formatAmount(totalPaid)} FBU
            </div>
            <div class="summary-item">
                <strong>En attente de vérification:</strong> ${formatAmount(totalPending)} FBU
            </div>
        </div>
        <table class="data-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Montant</th>
                    <th>Numéro de bordereau</th>
                    <th>Statut</th>
                </tr>
            </thead>
            <tbody>
                ${payments.sort((a, b) => new Date(b.date) - new Date(a.date)).map(payment => `
                    <tr>
                        <td>${new Date(payment.date).toLocaleDateString('fr-FR')}</td>
                        <td>${formatAmount(payment.amount)} FBU</td>
                        <td>${payment.receiptNumber}</td>
                        <td>
                            <span class="badge ${payment.verified ? 'badge-success' : 'badge-warning'}">
                                ${payment.verified ? 'Vérifié' : 'En attente de vérification'}
                            </span>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Exposer les fonctions globalement
window.showPaymentForm = showPaymentForm;
window.hidePaymentForm = hidePaymentForm;
window.handleAddPayment = handleAddPayment;
