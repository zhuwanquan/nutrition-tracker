/**
 * chat.js — AI 智能对话（SSE 流式）
 * 参考: Helper_vue/src/views/Nutrition/nutritionAnalysis.vue
 */

let chatHistory = [];          // 当前会话的消息（用于显示）
let conversationContext = [];  // 发送给 API 的上下文
let currentAssistantMsg = '';
let abortController = null;

// ==================== 初始化 ====================

async function initChatPage() {
    // 加载历史
    const saved = Bridge.getChatHistory();
    if (Array.isArray(saved) && saved.length > 0) {
        chatHistory = saved;
        conversationContext = saved.map(m => ({ role: m.role, content: m.content }));
        renderChatMessages();
    }
    scrollChatBottom();
}

// ==================== 消息渲染 ====================

function renderChatMessages() {
    const container = document.getElementById('chat-messages');
    if (chatHistory.length === 0) {
        container.innerHTML = '<div class="chat-empty"><span>🤖</span><p>我是你的 AI 营养助手<br>基于中国食物成分表（第6版）<br>可以问你任何饮食营养问题</p></div>';
        return;
    }
    container.innerHTML = chatHistory.map(m => `
        <div class="chat-msg ${m.role}">
            <div class="chat-avatar">${m.role === 'user' ? '👤' : '🤖'}</div>
            <div class="chat-bubble ${m.role}">${formatChatContent(m.content)}</div>
        </div>
    `).join('');
}

function formatChatContent(text) {
    // 简单的 Markdown 渲染
    return text
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>')
        .replace(/`(.+?)`/g, '<code>$1</code>');
}

function scrollChatBottom() {
    setTimeout(() => {
        const el = document.getElementById('chat-messages');
        if (el) el.scrollTop = el.scrollHeight;
    }, 50);
}

// ==================== 发送消息 ====================

async function sendChatMessage(message) {
    if (!message.trim()) return;
    if (abortController) { abortController.abort(); abortController = null; }

    // 添加用户消息
    chatHistory.push({ role: 'user', content: message });
    conversationContext.push({ role: 'user', content: message });
    Bridge.addChatMessage('user', message);

    renderChatMessages();
    scrollChatBottom();
    document.getElementById('chat-input').value = '';
    document.getElementById('btn-chat-send').disabled = true;

    // 创建 AI 消息占位
    const msgId = 'msg-' + Date.now();
    currentAssistantMsg = '';
    chatHistory.push({ role: 'assistant', content: '' });
    renderChatMessages();
    addStreamingBubble(msgId);

    // 构建系统提示词
    const systemPrompt = buildSystemPrompt();

    // 调用 SSE
    const provider = Bridge.getSetting('ai_provider') || 'deepseek';
    const apiKey = Bridge.getSetting('ai_api_key') || '';
    const model = Bridge.getSetting('ai_model') || 'deepseek-chat';

    if (!apiKey) {
        updateStreamingBubble(msgId, '⚠️ 请先在「我的 → AI设置」中配置 API Key');
        finalizeMessage(msgId);
        return;
    }

    const apiUrl = provider === 'openai'
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.deepseek.com/chat/completions';

    const body = JSON.stringify({
        model: model,
        messages: [
            { role: 'system', content: systemPrompt },
            ...conversationContext.slice(-20) // 最近20轮
        ],
        stream: true
    });

    abortController = new AbortController();

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: body,
            signal: abortController.signal
        });

        if (!response.ok) {
            const errText = await response.text();
            let errMsg = `API 错误 (${response.status})`;
            try {
                const errJson = JSON.parse(errText);
                errMsg = errJson.error?.message || errMsg;
            } catch {}
            updateStreamingBubble(msgId, '⚠️ ' + errMsg);
            finalizeMessage(msgId);
            return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith('data: ')) continue;
                const data = trimmed.slice(6);
                if (data === '[DONE]') continue;

                try {
                    const json = JSON.parse(data);
                    const content = json.choices?.[0]?.delta?.content || '';
                    if (content) {
                        currentAssistantMsg += content;
                        updateStreamingBubble(msgId, currentAssistantMsg);
                        scrollChatBottom();
                    }
                } catch {}
            }
        }
    } catch (e) {
        if (e.name !== 'AbortError') {
            updateStreamingBubble(msgId, currentAssistantMsg || '⚠️ 网络错误，请检查网络连接和 API Key');
        }
    }

    finalizeMessage(msgId);
}

function buildSystemPrompt() {
    const profile = Bridge.getProfile();
    let prompt = '你是一个专业的营养师助手，基于《中国食物成分表（第6版）》的知识回答用户问题。请用中文回答，简洁专业。';

    if (profile) {
        const goalMap = { '减重': '减重/减脂', '增肌': '增肌', '维持体重': '维持当前体重', '塑形': '塑形/体态改善' };
        prompt += `\n\n当前用户画像：`;
        prompt += `${profile.gender || '未设置'}，${profile.age || '未知'}岁，`;
        prompt += `身高${profile.height || '?'}cm，体重${profile.weight || '?'}kg，`;
        prompt += `活动强度：${profile.activity_level || '未知'}，健康目标：${goalMap[profile.goal] || profile.goal || '未设置'}。`;
        if (profile.allergies) prompt += `过敏源：${profile.allergies}。`;
        if (profile.taboos) prompt += `忌口：${profile.taboos}。`;
        prompt += '\n请基于以上画像给出个性化建议。';
    }

    return prompt;
}

// ==================== 流式气泡 ====================

function addStreamingBubble(msgId) {
    const container = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = 'chat-msg assistant';
    div.id = msgId;
    div.innerHTML = '<div class="chat-avatar">🤖</div><div class="chat-bubble assistant"></div>';
    container.appendChild(div);
}

function updateStreamingBubble(msgId, content) {
    const el = document.getElementById(msgId);
    if (el) {
        el.querySelector('.chat-bubble').innerHTML = formatChatContent(content);
    }
}

function finalizeMessage(msgId) {
    abortController = null;
    document.getElementById('btn-chat-send').disabled = false;
    document.getElementById('btn-chat-stop').style.display = 'none';

    // 保存到数据库
    if (currentAssistantMsg) {
        Bridge.addChatMessage('assistant', currentAssistantMsg);
        conversationContext.push({ role: 'assistant', content: currentAssistantMsg });
        // 更新 chatHistory 中的占位消息
        const last = chatHistory[chatHistory.length - 1];
        if (last && last.role === 'assistant') last.content = currentAssistantMsg;
        currentAssistantMsg = '';
    } else {
        // 移除空的 AI 消息
        chatHistory.pop();
        const el = document.getElementById(msgId);
        if (el) el.remove();
    }
}

function stopGeneration() {
    if (abortController) { abortController.abort(); abortController = null; }
    document.getElementById('btn-chat-stop').style.display = 'none';
    document.getElementById('btn-chat-send').disabled = false;
}

function clearChat() {
    chatHistory = [];
    conversationContext = [];
    currentAssistantMsg = '';
    Bridge.clearChatHistory();
    renderChatMessages();
}

// ==================== 快捷问题 ====================

function sendQuickPrompt(text) {
    document.getElementById('chat-input').value = text;
    sendChatMessage(text);
}

// ==================== 初始化聊天事件 ====================

function initChatEvents() {
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('btn-chat-send');

    sendBtn.addEventListener('click', () => {
        sendChatMessage(input.value);
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendChatMessage(input.value);
        }
    });

    document.getElementById('btn-chat-stop').addEventListener('click', stopGeneration);
    document.getElementById('btn-chat-clear').addEventListener('click', () => {
        if (confirm('确定清除所有对话记录？')) clearChat();
    });
}
