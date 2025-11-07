// Gestion de l'authentification
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Gestion de la déconnexion
    document.querySelectorAll('#logout, #teacher-logout, #student-logout').forEach(btn => {
        btn.addEventListener('click', handleLogout);
    });
    
    // Vérifier si l'utilisateur est déjà connecté au chargement de la page
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (user) {
        showDashboard(user.type);
    }
});

function handleLogin(e) {
    e.preventDefault();
    
    const userType = document.getElementById('user-type').value;
    const userId = document.getElementById('user-id').value;
    const password = document.getElementById('password').value;
    
    if (!userType || !userId) {
        alert('Veuillez sélectionner un rôle et entrer un ID');
        return;
    }
    
    // Le mot de passe est requis uniquement pour l'admin
    if (userType === 'admin' && !password) {
        alert('Le mot de passe est requis pour l\'administrateur');
        return;
    }
    
    // Vérification des identifiants selon le type d'utilisateur
    let isValid = false;
    let user = null;
    
    if (userType === 'admin') {
        const admin = JSON.parse(localStorage.getItem('admin') || '{}');
        if (admin.id === userId && admin.password === password) {
            isValid = true;
            user = {
                id: userId,
                name: admin.name || 'Administrateur',
                type: userType
            };
        }
    } else if (userType === 'student') {
        const student = DataStorage.getStudentById(userId);
        if (student) {
            // Pour les étudiants, l'ID seul suffit (pas de mot de passe requis)
            isValid = true;
            user = {
                id: student.id,
                name: student.name,
                type: userType
            };
        }
    } else if (userType === 'teacher') {
        const teacher = DataStorage.getTeacherById(userId);
        if (teacher) {
            // Pour les enseignants, l'ID seul suffit (pas de mot de passe requis)
            isValid = true;
            user = {
                id: teacher.id,
                name: teacher.name,
                type: userType
            };
        }
    }
    
    if (!isValid) {
        alert('Identifiants incorrects. Veuillez réessayer.');
        return;
    }
    
    // Stockage de l'utilisateur connecté dans le localStorage
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    // Redirection vers le tableau de bord approprié
    showDashboard(userType);
}

function handleLogout() {
    // Suppression de l'utilisateur du localStorage
    localStorage.removeItem('currentUser');
    
    // Masquer tous les tableaux de bord
    document.querySelectorAll('.dashboard').forEach(dashboard => {
        dashboard.classList.add('hidden');
    });
    
    // Afficher le formulaire de connexion
    document.getElementById('auth-container').classList.remove('hidden');
    
    // Réinitialiser le formulaire
    document.getElementById('login-form').reset();
}

function showDashboard(userType) {
    // Masquer le formulaire de connexion
    document.getElementById('auth-container').classList.add('hidden');
    
    // Masquer tous les tableaux de bord
    document.querySelectorAll('.dashboard').forEach(dashboard => {
        dashboard.classList.add('hidden');
    });
    
    // Afficher le tableau de bord approprié
    const dashboardElement = document.getElementById(`${userType}-dashboard`);
    if (dashboardElement) {
        dashboardElement.classList.remove('hidden');
        
        // Mettre à jour le nom de l'utilisateur dans le tableau de bord
        const user = JSON.parse(localStorage.getItem('currentUser'));
        const nameElement = document.getElementById(`${userType}-name`);
        if (nameElement) {
            nameElement.textContent = user.name;
        }
        
        // Initialiser le tableau de bord approprié
        if (userType === 'admin') {
            if (typeof initAdminDashboard === 'function') {
                setTimeout(() => initAdminDashboard(), 100);
            }
        } else if (userType === 'teacher') {
            if (typeof initTeacherDashboard === 'function') {
                setTimeout(() => initTeacherDashboard(), 100);
            }
        } else if (userType === 'student') {
            if (typeof initStudentDashboard === 'function') {
                setTimeout(() => initStudentDashboard(), 100);
            }
        }
    }
}
