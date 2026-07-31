/**
 * settings.js — AI 设置管理
 */

function loadAISettings() {
    const provider = Bridge.getSetting('ai_provider') || 'deepseek';
    const model = Bridge.getSetting('ai_model') || 'deepseek-chat';
    const apiKey = Bridge.getSetting('ai_api_key') || '';

    document.getElementById('ai-provider').value = provider;
    document.getElementById('ai-model').value = model;
    document.getElementById('ai-apikey').value = apiKey;
}

function initAISettings() {
    loadAISettings();

    // 切换提供商时更新默认模型
    document.getElementById('ai-provider').addEventListener('change', (e) => {
        const models = {
            'deepseek': 'deepseek-chat',
            'openai': 'gpt-4o-mini'
        };
        document.getElementById('ai-model').value = models[e.target.value] || '';
    });

    document.getElementById('btn-save-ai-settings').addEventListener('click', () => {
        const provider = document.getElementById('ai-provider').value;
        const model = document.getElementById('ai-model').value;
        const apiKey = document.getElementById('ai-apikey').value.trim();

        if (!apiKey) {
            showToast('⚠️ 请输入 API Key');
            return;
        }

        Bridge.setSetting('ai_provider', provider);
        Bridge.setSetting('ai_model', model);
        Bridge.setSetting('ai_api_key', apiKey);
        showToast('✅ AI 设置已保存');
    });

    document.getElementById('btn-test-ai').addEventListener('click', async () => {
        const apiKey = document.getElementById('ai-apikey').value.trim();
        if (!apiKey) { showToast('⚠️ 请先输入 API Key'); return; }

        const provider = document.getElementById('ai-provider').value;
        const apiUrl = provider === 'openai'
            ? 'https://api.openai.com/v1/chat/completions'
            : 'https://api.deepseek.com/chat/completions';

        const testBtn = document.getElementById('btn-test-ai');
        testBtn.textContent = '测试中...';
        testBtn.disabled = true;

        try {
            const resp = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: document.getElementById('ai-model').value,
                    messages: [{ role: 'user', content: '你好，请回复"连接成功"' }],
                    max_tokens: 10,
                    stream: false
                })
            });
            if (resp.ok) {
                showToast('✅ 连接成功');
            } else {
                const err = await resp.json();
                showToast('❌ ' + (err.error?.message || '连接失败'));
            }
        } catch {
            showToast('❌ 网络错误，请检查网络');
        }
        testBtn.textContent = '测试连接';
        testBtn.disabled = false;
    });
}
