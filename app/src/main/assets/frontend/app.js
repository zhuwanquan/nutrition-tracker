/**
 * Project A: 个人健康记录 — SPA Router v5 (医院级标准)
 */
(function() {
var currentPage = 'dashboard', pageStack = [];

function navTo(p) {
    if (p === currentPage) return;
    var pages = document.querySelectorAll('.page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');
    var t = document.getElementById('page-' + p);
    if (t) t.classList.add('active');
    var btns = document.querySelectorAll('.nav-btn');
    for (var j = 0; j < btns.length; j++) btns[j].classList.toggle('active', btns[j].dataset.page === p);
    pageStack.push(currentPage); currentPage = p;
    onEnter(p);
}

function onEnter(p) {
    switch (p) {
        case 'dashboard': refreshDashboard(); renderTrendChart(); break;
        case 'add':
            loadAddPageFoods((document.querySelector('#category-filter .cat-btn.active') || {}).dataset?.cat || 'all',
                document.getElementById('food-search').value); break;
        case 'foods':
            loadFoodsPage((document.querySelector('#foods-category-filter .cat-btn.active') || {}).dataset?.cat || 'all',
                document.getElementById('foods-search').value); break;
        case 'profile':
            initProfilePage(); initGoalsPage(); loadAISettings();
            loadBackupUI(); break;
    }
}

function onBack() {
    var modals = ['modal-add-meal','modal-custom-food','modal-food-detail','modal-import','modal-recipe','modal-portion', 'modal-trend'];
    for (var i = 0; i < modals.length; i++) {
        var m = document.getElementById(modals[i]);
        if (m && m.classList.contains('show')) { m.classList.remove('show'); return true; }
    }
    if (pageStack.length > 0) { navSilent(pageStack.pop()); return true; }
    return false;
}

function navSilent(p) {
    var pages = document.querySelectorAll('.page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');
    var t = document.getElementById('page-' + p);
    if (t) t.classList.add('active');
    var btns = document.querySelectorAll('.nav-btn');
    for (var j = 0; j < btns.length; j++) btns[j].classList.toggle('active', btns[j].dataset.page === p);
    currentPage = p; onEnter(p);
}

// 7日趋势图
function renderTrendChart() {
    var today = getToday();
    var d = new Date(today);
    var labels = [], calData = [], proData = [], fatData = [], carbData = [];
    for (var i = 6; i >= 0; i--) {
        var dt = new Date(d); dt.setDate(dt.getDate() - i);
        var ds = dt.getFullYear() + '-' + String(dt.getMonth()+1).padStart(2,'0') + '-' + String(dt.getDate()).padStart(2,'0');
        var m = dt.getMonth()+1, day = dt.getDate();
        labels.push(m+'/'+day);
        var stats = Bridge.getDailyStats(ds);
        calData.push(stats ? Math.round(stats.totalCalories||0) : 0);
        proData.push(stats ? Math.round((stats.totalProtein||0)*10)/10 : 0);
        fatData.push(stats ? Math.round((stats.totalFat||0)*10)/10 : 0);
        carbData.push(stats ? Math.round((stats.totalCarbs||0)*10)/10 : 0);
    }
    drawLineChart('trend-canvas', labels, [
        {data: calData, color: '#FF6B35', label: '热量(kcal)'},
        {data: proData, color: '#4CAF50', label: '蛋白质(g)'},
        {data: fatData, color: '#FFC107', label: '脂肪(g)'},
        {data: carbData, color: '#2196F3', label: '碳水(g)'}
    ]);
}

function drawLineChart(canvasId, labels, series) {
    var c = document.getElementById(canvasId);
    if (!c) return;
    var ctx = c.getContext('2d');
    var W = c.width = c.parentElement.clientWidth - 32;
    var H = c.height = 160;
    ctx.clearRect(0, 0, W, H);

    var allVals = []; series.forEach(function(s) { allVals = allVals.concat(s.data); });
    var maxV = Math.max.apply(null, allVals) || 1;
    var padding = {top: 20, right: 10, bottom: 25, left: 35};
    var pw = W - padding.left - padding.right;
    var ph = H - padding.top - padding.bottom;

    // Grid
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1;
    for (var i = 0; i <= 4; i++) {
        var y = padding.top + ph * i / 4;
        ctx.beginPath(); ctx.moveTo(padding.left, y); ctx.lineTo(W - padding.right, y); ctx.stroke();
        ctx.fillStyle = '#999'; ctx.font = '9px sans-serif';
        ctx.fillText(Math.round(maxV*(4-i)/4), 2, y+3);
    }
    // X labels
    ctx.fillStyle = '#999'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center';
    labels.forEach(function(l, i) {
        ctx.fillText(l, padding.left + pw*i/(labels.length-1), H-5);
    });
    // Lines
    series.forEach(function(s) {
        ctx.strokeStyle = s.color; ctx.lineWidth = 2;
        ctx.beginPath();
        s.data.forEach(function(v, i) {
            var x = padding.left + pw * i / (s.data.length - 1);
            var y = padding.top + ph * (1 - v / maxV);
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
    });
    // Legend
    ctx.textAlign = 'left';
    series.forEach(function(s, i) {
        ctx.fillStyle = s.color; ctx.font = '10px sans-serif';
        ctx.fillText('● ' + s.label, padding.left + 70*i, 12);
    });
}

// 备份恢复UI
function loadBackupUI() {
    document.getElementById('backup-status').textContent = '';
}

function doBackup() {
    var json = Bridge.exportFullBackup();
    if (!json) { showToast('备份失败'); return; }
    var blob = new Blob([json], {type:'application/json'});
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nutrition-backup-' + getToday() + '.json';
    a.click(); URL.revokeObjectURL(a.href);
    showToast('✅ 备份已导出');
}

function doRestore() {
    document.getElementById('restore-file').click();
}

function handleRestoreFile(input) {
    var file = input.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function(e) {
        if (!confirm('⚠️ 将覆盖当前所有数据，确定恢复？')) return;
        var result = Bridge.importFullBackup(e.target.result);
        if (result && result.success) {
            showToast('✅ 已恢复' + result.restored + '条记录');
            refreshDashboard();
        } else { showToast('❌ 恢复失败'); }
    };
    reader.readAsText(file);
}

function doIntegrityCheck() {
    var result = Bridge.checkDataIntegrity();
    if (!result) { showToast('检查失败'); return; }
    var st = document.getElementById('backup-status');
    if (result.healthy) {
        st.innerHTML = '<span style="color:#4CAF50">✅ 数据完整</span> · 食物' + (result.foods_count||0) + '种 · 记录' + (result.meal_records_count||0) + '条';
    } else {
        st.innerHTML = '<span style="color:#F44336">⚠️ ' + (result.issues ? result.issues.join('; ') : '发现问题') + '</span>';
    }
}

function init() {
    initFoods().then(function() {
        document.querySelectorAll('.nav-btn').forEach(function(b) {
            b.addEventListener('click', function() { navTo(b.dataset.page); });
        });
        initMealTypeSelector(); initMealModal(); initGoalsSave();
        initCustomFoodModal(); initFoodDetailModal(); initImportUI(); initRecipeModal();
        initAISettings();
        document.getElementById('btn-backup').addEventListener('click', doBackup);
        document.getElementById('btn-restore').addEventListener('click', doRestore);
        document.getElementById('btn-check').addEventListener('click', doIntegrityCheck);
        document.getElementById('restore-file').addEventListener('change', function() { handleRestoreFile(this); });
        document.getElementById('btn-trend').addEventListener('click', function() {
            document.getElementById('modal-trend').classList.add('show');
            setTimeout(function() { renderTrendChart(); }, 100);
        });
        document.getElementById('btn-close-trend').addEventListener('click', function() {
            document.getElementById('modal-trend').classList.remove('show');
        });
        refreshDashboard(); doIntegrityCheck();
    });
}

window.onBackPressed = onBack;
window.navTo = navTo;
window.doBackup = doBackup;
window.doRestore = doRestore;
window.doIntegrityCheck = doIntegrityCheck;
window.handleRestoreFile = handleRestoreFile;

document.addEventListener('DOMContentLoaded', init);
})();
