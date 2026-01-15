/**
 * Admin Panel JavaScript
 */

document.addEventListener('DOMContentLoaded', function () {
    // Check authentication
    checkAuth();

    // Initialize sidebar toggle
    initSidebar();

    // Initialize logout
    initLogout();

    // Load unread count
    loadUnreadCount();
});

/**
 * Check if user is authenticated
 */
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/check');
        const data = await response.json();

        if (!data.authenticated) {
            window.location.href = '/admin/index.html';
            return;
        }

        // Update user name if element exists
        const userNameEl = document.getElementById('user-name');
        if (userNameEl && data.user) {
            userNameEl.textContent = data.user.name || data.user.username;
        }
    } catch (error) {
        console.error('Auth check error:', error);
        window.location.href = '/admin/index.html';
    }
}

/**
 * Initialize sidebar toggle for mobile
 */
function initSidebar() {
    const menuToggle = document.getElementById('menu-toggle');
    const sidebar = document.getElementById('sidebar');

    if (menuToggle && sidebar) {
        menuToggle.addEventListener('click', function () {
            sidebar.classList.toggle('active');
        });

        // Close sidebar when clicking outside
        document.addEventListener('click', function (e) {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove('active');
            }
        });
    }
}

/**
 * Initialize logout button
 */
function initLogout() {
    const logoutBtn = document.getElementById('logout-btn');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function () {
            try {
                await fetch('/api/auth/logout', { method: 'POST' });
                window.location.href = '/admin/index.html';
            } catch (error) {
                console.error('Logout error:', error);
            }
        });
    }
}

/**
 * Load unread submissions count
 */
async function loadUnreadCount() {
    try {
        const response = await fetch('/api/admin/stats');
        if (response.ok) {
            const stats = await response.json();
            const badge = document.getElementById('unread-count');
            if (badge) {
                badge.textContent = stats.unreadSubmissions;
                badge.style.display = stats.unreadSubmissions > 0 ? 'inline-block' : 'none';
            }
        }
    } catch (error) {
        console.error('Error loading unread count:', error);
    }
}

/**
 * Show alert message
 */
function showAlert(type, message, container = 'alert-container') {
    const alertContainer = document.getElementById(container);
    if (alertContainer) {
        alertContainer.innerHTML = `
            <div class="alert alert-${type}">
                ${message}
            </div>
        `;

        setTimeout(() => {
            alertContainer.innerHTML = '';
        }, 5000);
    }
}

/**
 * Confirm delete action
 */
function confirmDelete(message = 'Bu öğeyi silmek istediğinizden emin misiniz?') {
    return confirm(message);
}

/**
 * Format date
 */
function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('tr-TR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Generate slug from title
 */
function generateSlug(title) {
    return title
        .toLowerCase()
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
}

/**
 * Upload image
 */
async function uploadImage(file) {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData
    });

    if (!response.ok) {
        throw new Error('Upload failed');
    }

    const data = await response.json();
    return data.url;
}
