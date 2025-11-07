// Gestion du tableau de bord administrateur
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user && user.type === 'admin') {
        initAdminDashboard();
    }
});

function initAdminDashboard() {
    // Gestion de la navigation
    const navLinks = document.querySelectorAll('#admin-dashboard .sidebar a[data-section]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('data-section');
            loadAdminSection(section);
            
            // Mettre à jour l'état actif
            navLinks.forEach(l => l.style.backgroundColor = '');
            link.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        });
    });

    // Charger le tableau de bord par défaut
    loadAdminSection('dashboard');
}

function loadAdminSection(section) {
    const content = document.getElementById('admin-content');
    
    switch(section) {
        case 'dashboard':
            content.innerHTML = renderAdminDashboard();
            break;
        case 'students':
            content.innerHTML = renderManageStudents();
            loadStudentsList();
            break;
        case 'teachers':
            content.innerHTML = renderManageTeachers();
            loadTeachersList();
            break;
        case 'classes':
            content.innerHTML = renderManageClasses();
            break;
        case 'payments':
            content.innerHTML = renderPaymentsOverview();
            setTimeout(() => loadPaymentsOverview(), 100);
            break;
        default:
            content.innerHTML = '<p>Section non trouvée</p>';
    }
}

function renderAdminDashboard() {
    const students = DataStorage.getStudents();
    const teachers = DataStorage.getTeachers();
    const payments = DataStorage.getPayments();
    const completions = DataStorage.getCourseCompletions();
    
    const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    
    return `
        <div class="dashboard-stats">
            <div class="stat-card">
                <h3>${students.length}</h3>
                <p>Élèves inscrits</p>
            </div>
            <div class="stat-card">
                <h3>${teachers.length}</h3>
                <p>Enseignants</p>
            </div>
            <div class="stat-card">
                <h3>${payments.length}</h3>
                <p>Paiements enregistrés</p>
            </div>
            <div class="stat-card">
                <h3>${completions.length}</h3>
                <p>Cours complétés</p>
            </div>
        </div>
        <div class="recent-activities">
            <h2>Activités récentes</h2>
            <div class="activity-list">
                ${renderRecentActivities()}
            </div>
        </div>
    `;
}

function renderRecentActivities() {
    const payments = DataStorage.getPayments().slice(-5).reverse();
    const completions = DataStorage.getCourseCompletions().slice(-5).reverse();
    
    let html = '';
    [...payments, ...completions]
        .sort((a, b) => new Date(b.date || b.completedAt) - new Date(a.date || a.completedAt))
        .slice(0, 10)
        .forEach(item => {
            if (item.studentId) {
                const student = DataStorage.getStudentById(item.studentId);
                html += `<div class="activity-item">
                    <i class="fas fa-money-bill-wave"></i>
                    <span>Paiement de ${formatAmount(item.amount)} FBU par ${student?.name || item.studentId}</span>
                    <small>${new Date(item.date).toLocaleDateString('fr-FR')}</small>
                </div>`;
            } else if (item.teacherId) {
                const teacher = DataStorage.getTeacherById(item.teacherId);
                html += `<div class="activity-item">
                    <i class="fas fa-check-circle"></i>
                    <span>${teacher?.name || item.teacherId} a complété ${item.course} en ${item.className}</span>
                    <small>${new Date(item.completedAt).toLocaleDateString('fr-FR')}</small>
                </div>`;
            }
        });
    
    return html || '<p>Aucune activité récente</p>';
}

function renderManageStudents() {
    return `
        <div class="section-header">
            <h2>Gérer les élèves</h2>
            <button class="btn btn-primary" onclick="showAddStudentForm()">
                <i class="fas fa-plus"></i> Ajouter un élève
            </button>
        </div>
        <div id="add-student-form" class="form-modal hidden">
            <div class="modal-content">
                <h3>Ajouter un nouvel élève</h3>
                <form id="student-form" onsubmit="handleAddStudent(event)">
                    <div class="form-group">
                        <label>Nom complet:</label>
                        <input type="text" id="student-name" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>ID (sera généré automatiquement):</label>
                        <input type="text" id="student-id" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>Classe:</label>
                        <select id="student-class" class="form-control" required>
                            <option value="">Sélectionnez une classe</option>
                            ${DataStorage.getClasses().map(c => 
                                `<option value="${c.id}">${c.name}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Section:</label>
                        <select id="student-section" class="form-control" required>
                            <option value="">Sélectionnez une section</option>
                            <option value="A">Section A</option>
                            <option value="B">Section B</option>
                            <option value="C">Section C</option>
                        </select>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Enregistrer</button>
                        <button type="button" class="btn btn-secondary" onclick="hideAddStudentForm()">Annuler</button>
                    </div>
                </form>
            </div>
        </div>
        <div id="students-list"></div>
    `;
}

function showAddStudentForm() {
    document.getElementById('add-student-form').classList.remove('hidden');
    // Générer un ID automatique
    const students = DataStorage.getStudents();
    const newId = 'STU' + String(students.length + 1).padStart(4, '0');
    document.getElementById('student-id').value = newId;
}

function hideAddStudentForm() {
    document.getElementById('add-student-form').classList.add('hidden');
    document.getElementById('student-form').reset();
}

function handleAddStudent(e) {
    e.preventDefault();
    
    const student = {
        id: document.getElementById('student-id').value,
        name: document.getElementById('student-name').value,
        classId: document.getElementById('student-class').value,
        section: document.getElementById('student-section').value,
        createdAt: new Date().toISOString()
    };
    
    DataStorage.addStudent(student);
    hideAddStudentForm();
    loadStudentsList();
    alert('Élève ajouté avec succès!');
}

function loadStudentsList() {
    const students = DataStorage.getStudents();
    const classes = DataStorage.getClasses();
    const container = document.getElementById('students-list');
    
    if (students.length === 0) {
        container.innerHTML = '<p>Aucun élève enregistré</p>';
        return;
    }
    
    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nom</th>
                    <th>Classe</th>
                    <th>Section</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${students.map(student => {
                    const classInfo = classes.find(c => c.id === student.classId);
                    return `
                        <tr>
                            <td>${student.id}</td>
                            <td>${student.name}</td>
                            <td>${classInfo?.name || student.classId}</td>
                            <td>${student.section}</td>
                            <td>
                                <button class="btn btn-sm btn-danger" onclick="deleteStudent('${student.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

function deleteStudent(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet élève?')) {
        const students = DataStorage.getStudents().filter(s => s.id !== id);
        localStorage.setItem('students', JSON.stringify(students));
        loadStudentsList();
    }
}

function renderManageTeachers() {
    return `
        <div class="section-header">
            <h2>Gérer les enseignants</h2>
            <button class="btn btn-primary" onclick="showAddTeacherForm()">
                <i class="fas fa-plus"></i> Ajouter un enseignant
            </button>
        </div>
        <div id="add-teacher-form" class="form-modal hidden">
            <div class="modal-content">
                <h3>Ajouter un nouvel enseignant</h3>
                <form id="teacher-form" onsubmit="handleAddTeacher(event)">
                    <div class="form-group">
                        <label>Nom complet:</label>
                        <input type="text" id="teacher-name" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>ID (sera généré automatiquement):</label>
                        <input type="text" id="teacher-id" class="form-control" required>
                    </div>
                    <div class="form-group">
                        <label>Cours à enseigner:</label>
                        <select id="teacher-course" class="form-control" required>
                            <option value="">Sélectionnez un cours</option>
                            ${DataStorage.getCourses().map(c => 
                                `<option value="${c}">${c}</option>`
                            ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Classes assignées (sélection multiple):</label>
                        <select id="teacher-classes" class="form-control" multiple required>
                            ${DataStorage.getClasses().map(c => 
                                `<option value="${c.id}">${c.name}</option>`
                            ).join('')}
                        </select>
                        <small>Maintenez Ctrl (Cmd sur Mac) pour sélectionner plusieurs classes</small>
                    </div>
                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary">Enregistrer</button>
                        <button type="button" class="btn btn-secondary" onclick="hideAddTeacherForm()">Annuler</button>
                    </div>
                </form>
            </div>
        </div>
        <div id="teachers-list"></div>
    `;
}

function showAddTeacherForm() {
    document.getElementById('add-teacher-form').classList.remove('hidden');
    const teachers = DataStorage.getTeachers();
    const newId = 'TCH' + String(teachers.length + 1).padStart(4, '0');
    document.getElementById('teacher-id').value = newId;
}

function hideAddTeacherForm() {
    document.getElementById('add-teacher-form').classList.add('hidden');
    document.getElementById('teacher-form').reset();
}

function handleAddTeacher(e) {
    e.preventDefault();
    
    const selectedClasses = Array.from(document.getElementById('teacher-classes').selectedOptions)
        .map(opt => opt.value);
    
    const teacher = {
        id: document.getElementById('teacher-id').value,
        name: document.getElementById('teacher-name').value,
        course: document.getElementById('teacher-course').value,
        classes: selectedClasses,
        createdAt: new Date().toISOString()
    };
    
    DataStorage.addTeacher(teacher);
    hideAddTeacherForm();
    loadTeachersList();
    alert('Enseignant ajouté avec succès!');
}

function loadTeachersList() {
    const teachers = DataStorage.getTeachers();
    const classes = DataStorage.getClasses();
    const container = document.getElementById('teachers-list');
    
    if (teachers.length === 0) {
        container.innerHTML = '<p>Aucun enseignant enregistré</p>';
        return;
    }
    
    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Nom</th>
                    <th>Cours</th>
                    <th>Classes</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${teachers.map(teacher => {
                    const classNames = teacher.classes.map(cId => {
                        const c = classes.find(cl => cl.id === cId);
                        return c?.name || cId;
                    }).join(', ');
                    return `
                        <tr>
                            <td>${teacher.id}</td>
                            <td>${teacher.name}</td>
                            <td>${teacher.course}</td>
                            <td>${classNames}</td>
                            <td>
                                <button class="btn btn-sm btn-danger" onclick="deleteTeacher('${teacher.id}')">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

function deleteTeacher(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet enseignant?')) {
        const teachers = DataStorage.getTeachers().filter(t => t.id !== id);
        localStorage.setItem('teachers', JSON.stringify(teachers));
        loadTeachersList();
    }
}

function renderManageClasses() {
    const classes = DataStorage.getClasses();
    return `
        <h2>Gérer les classes</h2>
        <div class="classes-grid">
            ${classes.map(c => `
                <div class="class-card">
                    <h3>${c.name}</h3>
                    <p>Section: ${c.section}</p>
                    <p>ID: ${c.id}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function renderPaymentsOverview() {
    const payments = DataStorage.getPayments();
    const pendingCount = payments.filter(p => !p.verified).length;
    const verifiedCount = payments.filter(p => p.verified).length;
    const totalPending = payments.filter(p => !p.verified).reduce((sum, p) => sum + (p.amount || 0), 0);
    
    return `
        <div class="section-header">
            <h2>Suivi des paiements</h2>
            ${pendingCount > 0 ? `
                <div class="alert alert-warning" style="background: #fff3cd; padding: 1rem; border-radius: 4px; border-left: 4px solid #ffc107;">
                    <strong>${pendingCount}</strong> paiement(s) en attente de validation (${formatAmount(totalPending)} FBU)
                </div>
            ` : ''}
        </div>
        <div id="payments-overview">
            <div class="filters">
                <select id="payment-filter" class="form-control" onchange="loadPaymentsOverview()">
                    <option value="all">Tous les paiements (${payments.length})</option>
                    <option value="pending">En attente (${pendingCount})</option>
                    <option value="verified">Vérifiés (${verifiedCount})</option>
                </select>
            </div>
            <div id="payments-list"></div>
        </div>
    `;
}

function loadPaymentsOverview() {
    const payments = DataStorage.getPayments();
    const students = DataStorage.getStudents();
    const filter = document.getElementById('payment-filter')?.value || 'all';
    
    let filteredPayments = payments;
    if (filter === 'pending') {
        filteredPayments = payments.filter(p => !p.verified);
    } else if (filter === 'verified') {
        filteredPayments = payments.filter(p => p.verified);
    }
    
    const container = document.getElementById('payments-list');
    
    if (filteredPayments.length === 0) {
        container.innerHTML = '<p>Aucun paiement trouvé</p>';
        return;
    }
    
    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Élève</th>
                    <th>Montant</th>
                    <th>Date</th>
                    <th>Bordereau</th>
                    <th>Statut</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${filteredPayments.map(payment => {
                    const student = students.find(s => s.id === payment.studentId);
                    return `
                        <tr>
                            <td>${student?.name || payment.studentId}</td>
                            <td>${formatAmount(payment.amount)} FBU</td>
                            <td>${new Date(payment.date).toLocaleDateString('fr-FR')}</td>
                            <td>${payment.receiptNumber || 'N/A'}</td>
                            <td>
                                <span class="badge ${payment.verified ? 'badge-success' : 'badge-warning'}">
                                    ${payment.verified ? 'Vérifié' : 'En attente'}
                                </span>
                            </td>
                            <td>
                                ${!payment.verified ? `
                                    <button class="btn btn-sm btn-success" onclick="verifyPayment('${payment.id}')" title="Valider ce paiement">
                                        <i class="fas fa-check"></i> Valider
                                    </button>
                                ` : `
                                    <span class="text-success">
                                        <i class="fas fa-check-circle"></i> Validé
                                    </span>
                                `}
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

function verifyPayment(paymentId) {
    const payments = DataStorage.getPayments();
    const payment = payments.find(p => p.id === paymentId);
    if (payment) {
        const students = DataStorage.getStudents();
        const student = students.find(s => s.id === payment.studentId);
        const studentName = student?.name || payment.studentId;
        
        if (confirm(`Voulez-vous vraiment valider le paiement de ${formatAmount(payment.amount)} FBU de ${studentName}?\n\nBordereau: ${payment.receiptNumber || 'N/A'}\nDate: ${new Date(payment.date).toLocaleDateString('fr-FR')}`)) {
            payment.verified = true;
            payment.verifiedAt = new Date().toISOString();
            localStorage.setItem('payments', JSON.stringify(payments));
            
            // Recharger la section complète pour mettre à jour les statistiques
            const content = document.getElementById('admin-content');
            content.innerHTML = renderPaymentsOverview();
            setTimeout(() => {
                loadPaymentsOverview();
                alert('Paiement validé avec succès!');
            }, 100);
        }
    }
}

// Exposer les fonctions globalement
window.showAddStudentForm = showAddStudentForm;
window.hideAddStudentForm = hideAddStudentForm;
window.handleAddStudent = handleAddStudent;
window.deleteStudent = deleteStudent;
window.showAddTeacherForm = showAddTeacherForm;
window.hideAddTeacherForm = hideAddTeacherForm;
window.handleAddTeacher = handleAddTeacher;
window.deleteTeacher = deleteTeacher;
window.loadPaymentsOverview = loadPaymentsOverview;
window.verifyPayment = verifyPayment;
