/**
 * AI Educational Chat Controller
 */

const AIChat = {
    cache: {
        container: document.getElementById('chatContainer'),
        messages: document.getElementById('chatMessages'),
        input: document.getElementById('chatInput'),
        sendBtn: document.getElementById('sendChatBtn'),
        closeBtn: document.getElementById('closeChat'),
        suggestions: document.querySelectorAll('.suggestion-btn')
    },

    init() {
        this.bindEvents();
    },

    bindEvents() {
        this.cache.sendBtn.addEventListener('click', () => this.sendMessage());
        this.cache.input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
        this.cache.closeBtn.addEventListener('click', () => this.close());

        this.cache.suggestions.forEach(btn => {
            btn.addEventListener('click', () => {
                this.cache.input.value = btn.textContent;
                this.sendMessage();
            });
        });
    },

    open() {
        this.cache.container.classList.add('active');
    },

    close() {
        this.cache.container.classList.remove('active');
    },

    async sendMessage() {
        const text = this.cache.input.value.trim();
        if (!text) return;

        this.addMessage(text, 'user');
        this.cache.input.value = '';

        // Show loading state
        const loadingMsg = this.addMessage('Thinking...', 'ai loading');

        try {
            const data = await API.aiChat(text);
            loadingMsg.remove();
            this.addMessage(data?.reply || data?.message || 'I received your message but couldn\'t generate a response.', 'ai');
        } catch (err) {
            loadingMsg.textContent = "Sorry, I'm having trouble connecting right now. Please check your internet.";
        }
    },

    addMessage(text, type) {
        const div = document.createElement('div');
        div.className = `message ${type}`;
        div.textContent = text;
        this.cache.messages.appendChild(div);
        this.cache.messages.scrollTop = this.cache.messages.scrollHeight;
        return div;
    }
};

AIChat.init();
