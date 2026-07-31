/**
 * Project B: AI自然语言录入 — Smart Food Logger
 * 用户说话/打字 → AI解析 → 自动拆解食物 → 一键记录
 */
(function() {
var pendingFoods = []; // AI解析出的待确认食物列表
var abortCtrl = null;

// ============ AI 食物解析 ============

function buildFoodParsePrompt(text) {
    return '你是一个食物营养数据解析器。用户描述了他们吃的东西，请将其拆解为标准食物名称和克数。\n\n' +
        '规则：\n' +
        '1. 识别所有食物及其大约克数\n' +
        '2. "一碗米饭"≈150g, "一个苹果"≈200g, "一盘青菜"≈200g, "一份肉"≈100g\n' +
        '3. 复合菜品拆为原料（如"牛肉面"→牛肉80g+面条200g）\n' +
        '4. 未知食物用最接近的标准食物名\n' +
        '5. 输出严格JSON数组格式，不要任何其他文字\n\n' +
        '示例输入："中午吃了一碗米饭，一份红烧肉，一个苹果"\n' +
        '示例输出：[{"name":"米饭(熟)","amount":150},{"name":"猪肉(肥瘦)","amount":100},{"name":"苹果","amount":200}]\n\n' +
        '现在解析：' + text + '\n输出JSON:';
}

function fuzzyMatchFood(name) {
    if (!name) return null;
    var foods = Bridge.searchFoods(name);
    if (foods && foods.length > 0) return foods[0];
    // 模糊：去掉括号内容再搜
    var simple = name.replace(/\(.*?\)/g, '').trim();
    if (simple !== name) {
        foods = Bridge.searchFoods(simple);
        if (foods && foods.length > 0) return foods[0];
    }
    return null;
}

async function parseFoodText(text) {
    if (!text.trim()) { showToast('请输入你吃了什么'); return; }

    var apiKey = Bridge.getSetting('ai_api_key') || '';
    if (!apiKey) { showToast('请先在设置中配置API Key'); return; }

    document.getElementById('parse-status').textContent = '🤖 AI分析中...';
    document.getElementById('btn-parse').disabled = true;

    var provider = Bridge.getSetting('ai_provider') || 'deepseek';
    var model = Bridge.getSetting('ai_model') || 'deepseek-chat';
    var apiUrl = provider === 'openai'
        ? 'https://api.openai.com/v1/chat/completions'
        : 'https://api.deepseek.com/chat/completions';

    try {
        var resp = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
            body: JSON.stringify({
                model: model,
                messages: [{ role: 'user', content: buildFoodParsePrompt(text) }],
                max_tokens: 500,
                temperature: 0.1,
                stream: false
            })
        });

        if (!resp.ok) {
            var e = await resp.json();
            document.getElementById('parse-status').textContent = '❌ ' + (e.error?.message || 'API错误');
            document.getElementById('btn-parse').disabled = false;
            return;
        }

        var data = await resp.json();
        var content = data.choices[0].message.content.trim();
        // 提取JSON
        var jsonMatch = content.match(/\[[\s\S]*\]/);
        if (!jsonMatch) {
            document.getElementById('parse-status').textContent = '❌ AI返回格式异常，请重试';
            document.getElementById('btn-parse').disabled = false;
            return;
        }

        var rawFoods = JSON.parse(jsonMatch[0]);
        pendingFoods = [];

        rawFoods.forEach(function(item) {
            var matched = fuzzyMatchFood(item.name);
            pendingFoods.push({
                rawName: item.name,
                food: matched,
                amount: item.amount || 100,
                matched: !!matched
            });
        });

        renderPendingFoods();
        document.getElementById('parse-status').textContent = '✅ 识别到 ' + pendingFoods.length + ' 种食物（点击可调整）';
    } catch (err) {
        document.getElementById('parse-status').textContent = '❌ 解析失败: ' + err.message;
    }
    document.getElementById('btn-parse').disabled = false;
}

function renderPendingFoods() {
    var container = document.getElementById('pending-foods');
    if (pendingFoods.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>输入文字后点击"AI解析"</p></div>';
        document.getElementById('btn-confirm-all').disabled = true;
        return;
    }
    container.innerHTML = pendingFoods.map(function(pf, i) {
        var icon = pf.matched ? '✅' : '⚠️';
        var name = pf.matched ? pf.food.name : pf.rawName + '(未匹配)';
        var cal = pf.matched ? (pf.food.energyKCal || pf.food.calories || 0) : 0;
        return '<div class="pending-food-row" data-idx="' + i + '">' +
            '<span>' + icon + '</span>' +
            '<span class="pf-name">' + name + '</span>' +
            '<input type="number" class="pf-amount" value="' + pf.amount + '" min="1" max="5000" step="10" onchange="updatePendingAmount(' + i + ', this.value)">' +
            '<span class="pf-unit">g</span>' +
            '<span class="pf-cal">≈' + Math.round(cal * pf.amount / 100) + 'kcal</span>' +
            '<button onclick="removePending(' + i + ')" style="border:none;background:none;cursor:pointer;color:var(--danger)">✕</button>' +
            '</div>';
    }).join('');
    document.getElementById('btn-confirm-all').disabled = false;
}

function updatePendingAmount(idx, val) {
    pendingFoods[idx].amount = parseInt(val) || 100;
    renderPendingFoods();
}

function removePending(idx) {
    pendingFoods.splice(idx, 1);
    renderPendingFoods();
}

function confirmAllRecords() {
    if (pendingFoods.length === 0) return;
    var today = getToday();
    var mealType = document.getElementById('log-meal-type').value;
    var count = 0;

    pendingFoods.forEach(function(pf) {
        if (!pf.food) return;
        var factor = pf.amount / 100;
        var r = Bridge.addMealRecord({
            date: today,
            mealType: mealType,
            foodId: pf.food.id,
            foodName: pf.food.name,
            amount: pf.amount,
            calories: parseFloat(((pf.food.energyKCal || pf.food.calories || 0) * factor).toFixed(1)),
            protein: parseFloat(((pf.food.protein || 0) * factor).toFixed(1)),
            fat: parseFloat(((pf.food.fat || 0) * factor).toFixed(1)),
            carbs: parseFloat(((pf.food.CHO || pf.food.carbs || 0) * factor).toFixed(1)),
            dietaryFiber: parseFloat(((pf.food.dietaryFiber || 0) * factor).toFixed(1))
        });
        if (r && r.success) count++;
    });

    pendingFoods = [];
    renderPendingFoods();
    document.getElementById('parse-status').textContent = '';
    document.getElementById('log-input').value = '';
    showToast('✅ 已记录 ' + count + ' 条');
    refreshTodaySummary();
}

function refreshTodaySummary() {
    var stats = Bridge.getDailyStats(getToday());
    if (!stats) return;
    document.getElementById('today-summary').innerHTML =
        '今日: 🔥' + Math.round(stats.totalCalories||0) + 'kcal | ' +
        '🥩' + Math.round((stats.totalProtein||0)*10)/10 + 'g | ' +
        '🧈' + Math.round((stats.totalFat||0)*10)/10 + 'g | ' +
        '🍚' + Math.round((stats.totalCarbs||0)*10)/10 + 'g';
}

// ============ Init ============

function init() {
    initFoods().then(function() {
        document.getElementById('btn-parse').addEventListener('click', function() {
            parseFoodText(document.getElementById('log-input').value);
        });
        document.getElementById('log-input').addEventListener('keydown', function(e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                parseFoodText(document.getElementById('log-input').value);
            }
        });
        document.getElementById('btn-confirm-all').addEventListener('click', confirmAllRecords);
        document.getElementById('btn-log-settings').addEventListener('click', function() {
            document.getElementById('modal-ai-settings').classList.add('show');
        });
        document.getElementById('btn-close-settings').addEventListener('click', function() {
            document.getElementById('modal-ai-settings').classList.remove('show');
        });
        initAISettings();
        renderPendingFoods();
        refreshTodaySummary();
    });
}

window.updatePendingAmount = updatePendingAmount;
window.removePending = removePending;

document.addEventListener('DOMContentLoaded', init);
})();
