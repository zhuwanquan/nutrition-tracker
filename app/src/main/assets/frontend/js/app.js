/**
 * app.js — SPA 路由 & 初始化 v3 (+AI对话 +用户画像)
 */
let currentPage = 'dashboard';
const pageStack = [];

function navigateTo(page) {
    if (page === currentPage) return;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    pageStack.push(currentPage);
    currentPage = page;
    onPageEnter(page);
}

function onPageEnter(page) {
    switch (page) {
        case 'dashboard': refreshDashboard(); break;
        case 'add':
            loadAddPageFoods(
                document.querySelector('#category-filter .cat-btn.active')?.dataset?.cat || 'all',
                document.getElementById('food-search').value
            ); break;
        case 'foods':
            loadFoodsPage(
                document.querySelector('#foods-category-filter .cat-btn.active')?.dataset?.cat || 'all',
                document.getElementById('foods-search').value
            ); break;
        case 'profile':
            initProfilePage();
            initGoalsPage();
            loadAISettings();
            break;
        case 'chat':
            initChatPage();
            initChatEvents();
            break;
    }
}

function onBackPressed() {
    var modals = [
        'modal-add-meal', 'modal-custom-food', 'modal-food-detail',
        'modal-import', 'modal-recipe', 'modal-portion'
    ];
    for (var i = 0; i < modals.length; i++) {
        var m = document.getElementById(modals[i]);
        if (m && m.classList.contains('show')) {
            m.classList.remove('show');
            return true;
        }
    }
    if (pageStack.length > 0) { navigateToSilent(pageStack.pop()); return true; }
    return false;
}

function navigateToSilent(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    var target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    currentPage = page;
    onPageEnter(page);
}

async function init() {
    await initFoods();
    document.querySelectorAll('.nav-btn').forEach(function(btn) {
        btn.addEventListener('click', function() { navigateTo(btn.dataset.page); });
    });
    initMealTypeSelector();
    initMealModal();
    initGoalsSave();
    initCustomFoodModal();
    initFoodDetailModal();
    initAddPageSearch();
    initFoodsPageSearch();
    initAISettings();
    initImportUI();
    initRecipeModal();
    refreshDashboard();
}

// ==================== 食物详情弹窗 ====================

function initFoodDetailModal() {
    document.getElementById('btn-close-detail-modal').addEventListener('click', function() {
        document.getElementById('modal-food-detail').classList.remove('show');
    });
    document.getElementById('modal-food-detail').addEventListener('click', function(e) {
        if (e.target.id === 'modal-food-detail') e.target.classList.remove('show');
    });
}

// ==================== 自定义食物弹窗 ====================

function initCustomFoodModal() {
    document.getElementById('btn-add-food').addEventListener('click', function() {
        ['cf-name','cf-calories','cf-protein','cf-fat','cf-carbs','cf-fiber','cf-category'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el && el.tagName === 'INPUT') el.value = '';
        });
        document.getElementById('modal-custom-food').classList.add('show');
    });
    document.getElementById('btn-close-modal').addEventListener('click', function() {
        document.getElementById('modal-custom-food').classList.remove('show');
    });
    document.getElementById('modal-custom-food').addEventListener('click', function(e) {
        if (e.target.id === 'modal-custom-food') e.target.classList.remove('show');
    });

    document.getElementById('btn-save-custom-food').addEventListener('click', async function() {
        var name = document.getElementById('cf-name').value.trim();
        if (!name) { showToast('请输入食物名称'); return; }

        var food = {
            name: name,
            category: document.getElementById('cf-category').value,
            energyKCal: parseFloat(document.getElementById('cf-calories').value) || 0,
            protein: parseFloat(document.getElementById('cf-protein').value) || 0,
            fat: parseFloat(document.getElementById('cf-fat').value) || 0,
            CHO: parseFloat(document.getElementById('cf-carbs').value) || 0,
            dietaryFiber: parseFloat(document.getElementById('cf-fiber').value) || 0,
            energyKJ: 0, water: 0, edible: 100, cholesterol: 0, ash: 0,
            vitaminA: 0, carotene: 0, retinol: 0, thiamin: 0, riboflavin: 0,
            niacin: 0, vitaminC: 0, vitaminE: 0,
            calcium: 0, phosphorus: 0, potassium: 0, sodium: 0, magnesium: 0,
            iron: 0, zinc: 0, selenium: 0, copper: 0, manganese: 0
        };

        var result = Bridge.addCustomFood(food);
        if (result && result.success) {
            document.getElementById('modal-custom-food').classList.remove('show');
            showToast('✅ 食物已添加');
            if (currentPage === 'foods') loadFoodsPage(
                (document.querySelector('#foods-category-filter .cat-btn.active') || {}).dataset?.cat || 'all',
                document.getElementById('foods-search').value
            );
        } else { showToast('❌ 添加失败'); }
    });
}

// ==================== 搜索 ====================

function initAddPageSearch() {
    var si = document.getElementById('food-search');
    var t;
    si.addEventListener('input', function() {
        clearTimeout(t);
        t = setTimeout(function() {
            loadAddPageFoods(
                (document.querySelector('#category-filter .cat-btn.active') || {}).dataset?.cat || 'all',
                si.value
            );
        }, 300);
    });
    renderCategoryFilters('category-filter', 'all', function(cat) {
        loadAddPageFoods(cat, si.value);
    });
    loadAddPageFoods('all', '');
}

// ==================== 导入弹窗 ====================

document.getElementById('btn-open-import').addEventListener('click', function() {
    document.getElementById('modal-import').classList.add('show');
});
document.getElementById('btn-close-import').addEventListener('click', function() {
    document.getElementById('modal-import').classList.remove('show');
});
document.getElementById('modal-import').addEventListener('click', function(e) {
    if (e.target.id === 'modal-import') e.target.classList.remove('show');
});

function initFoodsPageSearch() {
    var si = document.getElementById('foods-search');
    var t;
    si.addEventListener('input', function() {
        clearTimeout(t);
        t = setTimeout(function() {
            loadFoodsPage(
                (document.querySelector('#foods-category-filter .cat-btn.active') || {}).dataset?.cat || 'all',
                si.value
            );
        }, 300);
    });
    renderCategoryFilters('foods-category-filter', 'all', function(cat) {
        loadFoodsPage(cat, si.value);
    });
}

document.addEventListener('DOMContentLoaded', init);
