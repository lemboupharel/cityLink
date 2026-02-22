const AUTH = {
    isAuthenticated() {
        return !!localStorage.getItem('citylink_token');
    },

    getUser() {
        const userStr = localStorage.getItem('citylink_user');
        return userStr ? JSON.parse(userStr) : null;
    },

    saveSession(token, user) {
        localStorage.setItem('citylink_token', token);
        localStorage.setItem('citylink_user', JSON.stringify(user));
    },

    logout() {
        localStorage.removeItem('citylink_token');
        localStorage.removeItem('citylink_user');
        window.location.href = 'login.html';
    },

    async handleLogin(e) {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const pin = document.getElementById('pin').value;
        const errorBox = document.getElementById('errorBox');
        const submitBtn = e.target.querySelector('button[type="submit"]');

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Logging in...';
            errorBox.style.display = 'none';

            const data = await API.login(username, pin);
            if (data && data.token) {
                this.saveSession(data.token, data.user);
                window.location.href = 'index.html';
            } else {
                errorBox.textContent = data ? data.message : 'Invalid credentials';
                errorBox.style.display = 'block';
            }
        } catch (err) {
            errorBox.textContent = err.message || 'Connection error. Try again.';
            errorBox.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Login';
        }
    },

    async handleRegister(e) {
        e.preventDefault();
        const errorBox = document.getElementById('errorBox');
        const submitBtn = e.target.querySelector('button[type="submit"]');

        const pin = document.getElementById('pin').value;
        const confirmPin = document.getElementById('confirmPin').value;

        if (pin !== confirmPin) {
            errorBox.textContent = 'PINs do not match';
            errorBox.style.display = 'block';
            return;
        }

        const formData = {
            firstName: document.getElementById('firstName').value,
            lastName: document.getElementById('lastName').value,
            username: document.getElementById('username').value,
            pin: pin
        };

        try {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating account...';
            errorBox.style.display = 'none';

            const data = await API.register(formData);
            if (data && data.token) {
                this.saveSession(data.token, data.user);
                window.location.href = 'index.html';
            } else {
                errorBox.textContent = data ? data.message : 'Registration failed';
                errorBox.style.display = 'block';
            }
        } catch (err) {
            errorBox.textContent = err.message || 'Connection error. Try again.';
            errorBox.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        }
    }
};

// Bind forms if present
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) loginForm.addEventListener('submit', (e) => AUTH.handleLogin(e));

    const registerForm = document.getElementById('registerForm');
    if (registerForm) registerForm.addEventListener('submit', (e) => AUTH.handleRegister(e));
});

// Auto-redirect if not logged in (except on login/register)
if (!AUTH.isAuthenticated() && !window.location.pathname.includes('login.html') && !window.location.pathname.includes('register.html')) {
    window.location.href = 'login.html';
}
