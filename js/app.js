// Code partagé entre les différents tableaux de bord
// Système de stockage de données
const DataStorage = {
    // Initialiser les données si elles n'existent pas
    init() {
        if (!localStorage.getItem('students')) {
            localStorage.setItem('students', JSON.stringify([]));
        }
        if (!localStorage.getItem('teachers')) {
            localStorage.setItem('teachers', JSON.stringify([]));
        }
        if (!localStorage.getItem('classes')) {
            localStorage.setItem('classes', JSON.stringify([
                { id: '1A', name: '1ère A', section: 'A' },
                { id: '1B', name: '1ère B', section: 'B' },
                { id: '2A', name: '2ème A', section: 'A' },
                { id: '2B', name: '2ème B', section: 'B' },
                { id: '3A', name: '3ème A', section: 'A' },
                { id: '3B', name: '3ème B', section: 'B' }
            ]));
        }
        if (!localStorage.getItem('courses')) {
            localStorage.setItem('courses', JSON.stringify([
                'Mathématiques', 'Français', 'Anglais', 'Sciences', 'Histoire', 'Géographie'
            ]));
        }
        if (!localStorage.getItem('payments')) {
            localStorage.setItem('payments', JSON.stringify([]));
        }
        if (!localStorage.getItem('courseCompletions')) {
            localStorage.setItem('courseCompletions', JSON.stringify([]));
        }
        if (!localStorage.getItem('admin')) {
            localStorage.setItem('admin', JSON.stringify({
                id: 'admin',
                password: 'admin123',
                name: 'Administrateur'
            }));
        }
    },

    // Gestion des étudiants
    getStudents() {
        return JSON.parse(localStorage.getItem('students') || '[]');
    },
    
    addStudent(student) {
        const students = this.getStudents();
        students.push(student);
        localStorage.setItem('students', JSON.stringify(students));
    },
    
    getStudentById(id) {
        return this.getStudents().find(s => s.id === id);
    },

    // Gestion des enseignants
    getTeachers() {
        return JSON.parse(localStorage.getItem('teachers') || '[]');
    },
    
    addTeacher(teacher) {
        const teachers = this.getTeachers();
        teachers.push(teacher);
        localStorage.setItem('teachers', JSON.stringify(teachers));
    },
    
    getTeacherById(id) {
        return this.getTeachers().find(t => t.id === id);
    },

    // Gestion des classes
    getClasses() {
        return JSON.parse(localStorage.getItem('classes') || '[]');
    },

    // Gestion des cours
    getCourses() {
        return JSON.parse(localStorage.getItem('courses') || '[]');
    },

    // Gestion des paiements
    getPayments() {
        return JSON.parse(localStorage.getItem('payments') || '[]');
    },
    
    addPayment(payment) {
        const payments = this.getPayments();
        payments.push(payment);
        localStorage.setItem('payments', JSON.stringify(payments));
    },
    
    getPaymentsByStudentId(studentId) {
        return this.getPayments().filter(p => p.studentId === studentId);
    },

    // Gestion des complétions de cours
    getCourseCompletions() {
        return JSON.parse(localStorage.getItem('courseCompletions') || '[]');
    },
    
    addCourseCompletion(completion) {
        const completions = this.getCourseCompletions();
        completions.push(completion);
        localStorage.setItem('courseCompletions', JSON.stringify(completions));
    }
};

// Fonction utilitaire pour formater les montants en FBU
function formatAmount(amount) {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return isNaN(numAmount) ? '0' : numAmount.toLocaleString('fr-FR');
}

// Initialiser les données au chargement
document.addEventListener('DOMContentLoaded', () => {
    DataStorage.init();
});
