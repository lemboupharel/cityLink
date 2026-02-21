module.exports = {
    apps: [
        {
            name: 'citylink-backend',
            script: './src/index.js',
            cwd: './backend',
            instances: 2,
            exec_mode: 'cluster',
            watch: false,
            env: {
                NODE_ENV: 'production',
                PORT: 3000
            },
            error_file: './logs/backend-error.log',
            out_file: './logs/backend-out.log',
            log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
        },
        {
            name: 'citylink-ai',
            script: 'python',
            args: 'main.py',
            cwd: './AI_model',
            interpreter: 'none',
            instances: 1,
            exec_mode: 'fork',
            watch: false,
            env: {
                PYTHONUNBUFFERED: '1'
            },
            error_file: './logs/ai-error.log',
            out_file: './logs/ai-out.log',
            log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
        }
    ]
};
