/**
 * Project D: 营养师工作站 — Nutritionist Workstation
 * 多客户管理 + 膳食计划 + 进度跟踪 + 报告生成
 */
(function() {
var clients = [];    // [{id, name, profile, goals, records[]}]
var activeClient = null;

// ============ Client Management ============

function loadClients() {
    var data = Bridge.getSetting('clients_list');
    clients = data ? JSON.parse(data) : [];
    renderClientList();
}

function saveClients() {
    Bridge.setSetting('clients_list', JSON.stringify(clients));
}

function addClient() {
    var name = document.getElementById('new-client-name').value.trim();
    if (!name) { showToast('请输入客户名称'); return; }
    clients.push({
        id: Date.now(),
        name: name,
        profile: { age: 30, gender: '男', height: 170, weight: 70, activity_level: '久坐', goal: '维持体重' },
        createdAt: new Date().toISOString().slice(0, 10)
    });
    saveClients();
    document.getElementById('new-client-name').value = '';
    renderClientList();
    showToast('✅ 已添加客户: ' + name);
}

function selectClient(id) {
    activeClient = clients.find(function(c) { return c.id === id; });
    if (!activeClient) return;
    renderClientList();
    loadClientProfile();
    loadClientRecords();
    loadClientProgress();
}

function renderClientList() {
    var list = document.getElementById('client-list');
    if (clients.length === 0) {
        list.innerHTML = '<div class="empty-state"><p>暂无客户，添加你的第一个客户</p></div>';
        return;
    }
    list.innerHTML = clients.map(function(c) {
        var active = activeClient && activeClient.id === c.id ? ' style="border-left:3px solid var(--primary)"' : '';
        return '<div class="food-card"' + active + ' onclick="selectClient(' + c.id + ')">' +
            '<div><div class="food-name">' + c.name + '</div>' +
            '<div class="food-sub">' + c.profile.gender + ' · ' + c.profile.age + '岁 · ' + c.profile.height + 'cm/' + c.profile.weight + 'kg</div></div>' +
            '<div style="text-align:right"><div class="food-kcal">' + c.createdAt + '</div></div>' +
            '</div>';
    }).join('');
}

// ============ Client Profile ============

function loadClientProfile() {
    if (!activeClient) return;
    var p = activeClient.profile;
    document.getElementById('cl-age').value = p.age;
    document.getElementById('cl-gender').value = p.gender;
    document.getElementById('cl-height').value = p.height;
    document.getElementById('cl-weight').value = p.weight;
    document.getElementById('cl-activity').value = p.activity_level;
    document.getElementById('cl-goal').value = p.goal;

    var goals = calcRecommendedGoals(p);
    document.getElementById('cl-bmi').textContent = goals.bmi;
    document.getElementById('cl-bmr').textContent = goals.bmr + ' kcal';
    document.getElementById('cl-tdee').textContent = goals.tdee + ' kcal';
    document.getElementById('cl-rec-cal').textContent = goals.calories + ' kcal';
}

function saveClientProfile() {
    if (!activeClient) return;
    activeClient.profile = {
        age: parseInt(document.getElementById('cl-age').value) || 30,
        gender: document.getElementById('cl-gender').value,
        height: parseFloat(document.getElementById('cl-height').value) || 170,
        weight: parseFloat(document.getElementById('cl-weight').value) || 70,
        activity_level: document.getElementById('cl-activity').value,
        goal: document.getElementById('cl-goal').value
    };
    saveClients();
    loadClientProfile();
    renderClientList();
    showToast('✅ 画像已保存');
}

// ============ Client Records (simplified - uses shared meal system) ============

function loadClientRecords() {
    // In the workstation, we'd ideally have per-client isolation
    // For single-device use, we store records with client_id prefix in a single table
    document.getElementById('client-records').innerHTML =
        '<div class="empty-state"><p>膳食记录（跨项目共享meal_records表，需切换用户）</p></div>';
}

// ============ Progress Tracking ============

function loadClientProgress() {
    if (!activeClient) return;
    var p = activeClient.profile;
    var goals = calcRecommendedGoals(p);
    var bmiCat = getBMICategory(parseFloat(goals.bmi));

    var html = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">';
    html += '<div class="progress-card"><div class="pc-label">BMI</div><div class="pc-val">' + goals.bmi + '</div><div class="pc-sub" style="color:' + bmiCat.color + '">' + bmiCat.label + '</div></div>';
    html += '<div class="progress-card"><div class="pc-label">推荐热量</div><div class="pc-val">' + goals.calories + '</div><div class="pc-sub">kcal/日</div></div>';
    html += '<div class="progress-card"><div class="pc-label">蛋白质目标</div><div class="pc-val">' + goals.protein + '</div><div class="pc-sub">g/日</div></div>';
    html += '<div class="progress-card"><div class="pc-label">脂肪目标</div><div class="pc-val">' + goals.fat + '</div><div class="pc-sub">g/日</div></div>';
    html += '</div>';
    document.getElementById('progress-cards').innerHTML = html;
}

// ============ Report Generation ============

function generateReport() {
    if (!activeClient) { showToast('请先选择客户'); return; }
    var p = activeClient.profile;
    var goals = calcRecommendedGoals(p);
    var today = getToday();
    var stats = Bridge.getDailyStats(today);

    var html = '<html><head><meta charset="UTF-8"><title>客户营养报告</title><style>' +
        'body{font-family:sans-serif;padding:24px;max-width:600px;margin:0 auto}' +
        'h1{font-size:18px;text-align:center}' +
        '.meta{font-size:12px;color:#666;text-align:center;margin-bottom:16px}' +
        'table{width:100%;border-collapse:collapse;margin:12px 0}' +
        'th,td{border:1px solid #333;padding:6px 10px;font-size:13px}' +
        'th{background:#f0f0f0;text-align:left}' +
        '.section{margin:16px 0}' +
        '.section h3{font-size:14px;border-bottom:2px solid #333;padding-bottom:4px}' +
        '@media print{.no-print{display:none}}' +
        '</style></head><body>' +
        '<h1>营养评估报告</h1>' +
        '<div class="meta">客户: ' + activeClient.name + ' | 日期: ' + today + ' | 生成工具: Nutritionist Workstation</div>' +
        '<div class="section"><h3>客户基本信息</h3>' +
        '<p>性别: ' + p.gender + ' | 年龄: ' + p.age + '岁 | 身高: ' + p.height + 'cm | 体重: ' + p.weight + 'kg</p>' +
        '<p>活动强度: ' + p.activity_level + ' | 健康目标: ' + p.goal + '</p></div>' +
        '<div class="section"><h3>身体指标</h3>' +
        '<table><tr><th>指标</th><th>数值</th><th>评估</th></tr>' +
        '<tr><td>BMI</td><td>' + goals.bmi + '</td><td>' + getBMICategory(parseFloat(goals.bmi)).label + '</td></tr>' +
        '<tr><td>BMR</td><td>' + goals.bmr + ' kcal</td><td></td></tr>' +
        '<tr><td>TDEE</td><td>' + goals.tdee + ' kcal</td><td></td></tr>' +
        '<tr><td>推荐热量</td><td>' + goals.calories + ' kcal</td><td>' + p.goal + '</td></tr></table></div>' +
        '<div class="section"><h3>今日营养摄入</h3>' +
        '<table><tr><th>营养素</th><th>摄入量</th><th>目标</th><th>达成率</th></tr>' +
        '<tr><td>热量</td><td>' + Math.round((stats?stats.totalCalories:0)||0) + 'kcal</td><td>' + goals.calories + 'kcal</td><td>' + Math.round(((stats?stats.totalCalories:0)||0)/goals.calories*100) + '%</td></tr>' +
        '<tr><td>蛋白质</td><td>' + Math.round(((stats?stats.totalProtein:0)||0)*10)/10 + 'g</td><td>' + goals.protein + 'g</td><td>' + Math.round(((stats?stats.totalProtein:0)||0)/goals.protein*100) + '%</td></tr>' +
        '<tr><td>脂肪</td><td>' + Math.round(((stats?stats.totalFat:0)||0)*10)/10 + 'g</td><td>' + goals.fat + 'g</td><td>' + Math.round(((stats?stats.totalFat:0)||0)/goals.fat*100) + '%</td></tr>' +
        '<tr><td>碳水</td><td>' + Math.round(((stats?stats.totalCarbs:0)||0)*10)/10 + 'g</td><td>' + goals.carbs + 'g</td><td>' + Math.round(((stats?stats.totalCarbs:0)||0)/goals.carbs*100) + '%</td></tr>' +
        '</table></div>' +
        '<div class="meta" style="margin-top:24px">本报告由 Nutritionist Workstation 自动生成 | 数据来源: 中国食物成分表(第6版)</div>' +
        '<div class="no-print" style="text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:8px 24px;font-size:14px">🖨️ 打印报告</button></div>' +
        '<script>window.onload=function(){setTimeout(function(){window.print()},500)}<\/script>' +
        '</body></html>';
    var w = window.open('', '_blank', 'width=600,height=700');
    w.document.write(html); w.document.close();
}

// ============ Init ============

function init() {
    initFoods().then(function() {
        document.getElementById('btn-add-client').addEventListener('click', addClient);
        document.getElementById('btn-save-profile').addEventListener('click', saveClientProfile);
        document.getElementById('btn-report').addEventListener('click', generateReport);
        loadClients();
    });
}

window.selectClient = selectClient;

document.addEventListener('DOMContentLoaded', init);
})();
