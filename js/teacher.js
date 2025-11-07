// Gestion du tableau de bord enseignant
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user && user.type === 'teacher') {
        initTeacherDashboard();
    }
});

function initTeacherDashboard() {
    // Gestion de la navigation
    const navLinks = document.querySelectorAll('#teacher-dashboard .sidebar a[data-section]');
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = link.getAttribute('data-section');
            loadTeacherSection(section);
            
            // Mettre à jour l'état actif
            navLinks.forEach(l => l.style.backgroundColor = '');
            link.style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
        });
    });

    // Charger le tableau de bord par défaut
    loadTeacherSection('teacher-dashboard');
}

function loadTeacherSection(section) {
    const content = document.getElementById('teacher-content');
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const teacher = DataStorage.getTeacherById(user.id);
    
    if (!teacher) {
        content.innerHTML = '<p>Profil enseignant non trouvé. Veuillez contacter l\'administrateur.</p>';
        return;
    }
    
    switch(section) {
        case 'teacher-dashboard':
            content.innerHTML = renderTeacherDashboard(teacher);
            break;
        case 'my-classes':
            content.innerHTML = renderMyClasses(teacher);
            break;
        case 'course-completion':
            content.innerHTML = renderCourseCompletion(teacher);
            loadCourseCompletionForm(teacher);
            break;
        default:
            content.innerHTML = '<p>Section non trouvée</p>';
    }
}

function renderTeacherDashboard(teacher) {
    const classes = DataStorage.getClasses();
    const completions = DataStorage.getCourseCompletions().filter(c => c.teacherId === teacher.id);
    const classNames = teacher.classes.map(cId => {
        const c = classes.find(cl => cl.id === cId);
        return c?.name || cId;
    }).join(', ');
    
    return `
        <div class="dashboard-stats">
            <div class="stat-card">
                <h3>${teacher.course}</h3>
                <p>Mon cours</p>
            </div>
            <div class="stat-card">
                <h3>${teacher.classes.length}</h3>
                <p>Classes assignées</p>
            </div>
            <div class="stat-card">
                <h3>${completions.length}</h3>
                <p>Cours complétés</p>
            </div>
        </div>
        <div class="teacher-info">
            <h2>Mes informations</h2>
            <div class="info-card">
                <p><strong>Nom:</strong> ${teacher.name}</p>
                <p><strong>ID:</strong> ${teacher.id}</p>
                <p><strong>Cours:</strong> ${teacher.course}</p>
                <p><strong>Classes:</strong> ${classNames}</p>
            </div>
        </div>
        <div class="recent-completions">
            <h2>Dernières complétions de cours</h2>
            <div class="completion-list">
                ${renderRecentCompletions(completions)}
            </div>
        </div>
    `;
}

function renderRecentCompletions(completions) {
    if (completions.length === 0) {
        return '<p>Aucun cours complété pour le moment</p>';
    }
    
    return completions.slice(-5).reverse().map(completion => `
        <div class="completion-item">
            <div class="completion-info">
                <i class="fas fa-check-circle"></i>
                <div>
                    <strong>${completion.course}</strong> - ${completion.className}
                    <small>${new Date(completion.completedAt).toLocaleDateString('fr-FR')}</small>
                </div>
            </div>
        </div>
    `).join('');
}

function renderMyClasses(teacher) {
    const classes = DataStorage.getClasses();
    const assignedClasses = teacher.classes.map(cId => {
        return classes.find(c => c.id === cId);
    }).filter(c => c !== undefined);
    
    return `
        <h2>Mes classes assignées</h2>
        <div class="classes-grid">
            ${assignedClasses.map(c => `
                <div class="class-card">
                    <h3>${c.name}</h3>
                    <p>Section: ${c.section}</p>
                    <p>ID: ${c.id}</p>
                    <p><strong>Cours:</strong> ${teacher.course}</p>
                </div>
            `).join('')}
        </div>
        <div class="courses-info">
            <h2>Mon cours</h2>
            <div class="info-card">
                <h3>${teacher.course}</h3>
                <p>Vous enseignez ce cours dans ${assignedClasses.length} classe(s)</p>
            </div>
        </div>
    `;
}

function renderCourseCompletion(teacher) {
    const classes = DataStorage.getClasses();
    const assignedClasses = teacher.classes.map(cId => {
        return classes.find(c => c.id === cId);
    }).filter(c => c !== undefined);
    
    return `
        <div class="section-header">
            <h2>Faire signaler un cours complété</h2>
        </div>
        <div class="completion-form-container">
            <form id="completion-form" onsubmit="handleCourseCompletion(event)">
                <div class="form-group">
                    <label>Cours:</label>
                    <input type="text" id="completion-course" class="form-control" value="${teacher.course}" readonly>
                </div>
                <div class="form-group">
                    <label>Classe:</label>
                    <select id="completion-class" class="form-control" required>
                        <option value="">Sélectionnez une classe</option>
                        ${assignedClasses.map(c => 
                            `<option value="${c.id}">${c.name}</option>`
                        ).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Date de complétion:</label>
                    <input type="date" id="completion-date" class="form-control" required>
                </div>
                <div class="form-group">
                    <label>Remarques (optionnel):</label>
                    <textarea id="completion-notes" class="form-control" rows="3"></textarea>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-check"></i> Enregistrer la complétion
                    </button>
                </div>
            </form>
        </div>
        <div class="completions-history">
            <h2>Historique des complétions</h2>
            <div id="completions-list"></div>
        </div>
    `;
}

function loadCourseCompletionForm(teacher) {
    document.getElementById('completion-date').value = new Date().toISOString().split('T')[0];
    loadCompletionsHistory(teacher.id);
}

function handleCourseCompletion(e) {
    e.preventDefault();
    const user = JSON.parse(localStorage.getItem('currentUser'));
    const teacher = DataStorage.getTeacherById(user.id);
    const classes = DataStorage.getClasses();
    
    const classId = document.getElementById('completion-class').value;
    const classInfo = classes.find(c => c.id === classId);
    
    const completion = {
        id: 'COMP' + Date.now(),
        teacherId: user.id,
        teacherName: teacher.name,
        course: document.getElementById('completion-course').value,
        classId: classId,
        className: classInfo?.name || classId,
        completedAt: document.getElementById('completion-date').value,
        notes: document.getElementById('completion-notes').value,
        createdAt: new Date().toISOString()
    };
    
    DataStorage.addCourseCompletion(completion);
    document.getElementById('completion-form').reset();
    document.getElementById('completion-date').value = new Date().toISOString().split('T')[0];
    loadCompletionsHistory(user.id);
    alert('Cours complété enregistré avec succès!');
}

function loadCompletionsHistory(teacherId) {
    const completions = DataStorage.getCourseCompletions()
        .filter(c => c.teacherId === teacherId)
        .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
    
    const container = document.getElementById('completions-list');
    
    if (completions.length === 0) {
        container.innerHTML = '<p>Aucune complétion enregistrée</p>';
        return;
    }
    
    container.innerHTML = `
        <table class="data-table">
            <thead>
                <tr>
                    <th>Cours</th>
                    <th>Classe</th>
                    <th>Date de complétion</th>
                    <th>Remarques</th>
                </tr>
            </thead>
            <tbody>
                ${completions.map(completion => `
                    <tr>
                        <td>${completion.course}</td>
                        <td>${completion.className}</td>
                        <td>${new Date(completion.completedAt).toLocaleDateString('fr-FR')}</td>
                        <td>${completion.notes || '-'}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `;
}

// Exposer les fonctions globalement
window.handleCourseCompletion = handleCourseCompletion;
