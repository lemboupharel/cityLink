/**
 * Login handler for CityLink
 */
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value;
        const pin = document.getElementById('pin').value;
        const errorDiv = document.getElementById('errorMessage');

        errorDiv.textContent = '';

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, pin })
            });

            const data = await response.json();

            if (response.ok) {
                // Store JWT token
                localStorage.setItem('citylink_token', data.token);
                localStorage.setItem('citylink_user', JSON.stringify(data.user));

                // Redirect to dashboard
                window.location.href = 'index.html';
            } else {
                errorDiv.textContent = data.error || 'Login failed';
            }
        } catch (error) {
            errorDiv.textContent = 'Connection error. Please try again.';
            console.error('Login error:', error);
        }
    });
});
