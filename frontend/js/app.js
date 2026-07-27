/**
 * app.js — SPA 路由 & 初始化 v2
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
        case 'goals': initGoalsPage(); break;
        case 'history':
            document.getElementById('history-date').value = getToday();
            refreshHistoryPage(getToday()); break;
    }
}

function onBackPressed() {
    if (document.getElementById('modal-add-meal').classList.contains('show')) {
        document.getElementById('modal-add-meal').classList.remove('show'); return true;
    }
    if (document.getElementById('modal-custom-food').classList.contains('show')) {
        document.getElementById('modal-custom-food').classList.remove('show'); return true;
    }
    if (document.getElementById('modal-food-detail').classList.contains('show')) {
        document.getElementById('modal-food-detail').classList.remove('show'); return true;
    }
    if (pageStack.length > 0) { navigateToSilent(pageStack.pop()); return true; }
    return false;
}

function navigateToSilent(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    currentPage = page;
    onPageEnter(page);
}

async function init() {
    await initFoods();
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => navigateTo(btn.dataset.page));
    });
    initMealTypeSelector();
    initMealModal();
    initGoalsSave();
    initCustomFoodModal();
    initFoodDetailModal();
    initAddPageSearch();
    initFoodsPageSearch();
    initHistoryPage();
    refreshDashboard();
}

// ==================== 食物详情弹窗 ====================

function initFoodDetailModal() {
    document.getElementById('btn-close-detail-modal').addEventListener('click', () => {
        document.getElementById('modal-food-detail').classList.remove('show');
    });
    document.getElementById('modal-food-detail').addEventListener('click', (e) => {
        if (e.target.id === 'modal-food-detail') e.target.classList.remove('show');
    });
}

// ==================== 自定义食物弹窗 ====================

function initCustomFoodModal() {
    document.getElementById('btn-add-food').addEventListener('click', () => {
        ['cf-name','cf-calories','cf-protein','cf-fat','cf-carbs','cf-fiber','cf-category'].forEach(id => {
            const el = document.getElementById(id);
            if (el && el.tagName === 'INPUT') el.value = '';
        });
        document.getElementById('modal-custom-food').classList.add('show');
    });
    document.getElementById('btn-close-modal').addEventListener('click', () => {
        document.getElementById('modal-custom-food').classList.remove('show');
    });
    document.getElementById('modal-custom-food').addEventListener('click', (e) => {
        if (e.target.id === 'modal-custom-food') e.target.classList.remove('show');
    });

    document.getElementById('btn-save-custom-food').addEventListener('click', async () => {
        const name = document.getElementById('cf-name').value.trim();
        if (!name) { showToast('请输入食物名称'); return; }

        const food = {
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

        const result = Bridge.addCustomFood(food);
        if (result && result.success) {
            document.getElementById('modal-custom-food').classList.remove('show');
            showToast('✅ 食物已添加');
            if (currentPage === 'foods') loadFoodsPage(
                document.querySelector('#foods-category-filter .cat-btn.active')?.dataset?.cat || 'all',
                document.getElementById('foods-search').value
            );
        } else { showToast('❌ 添加失败'); }
    });
}

// ==================== 搜索 ====================

function initAddPageSearch() {
    const si = document.getElementById('food-search');
    let t;
    si.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
            loadAddPageFoods(
                document.querySelector('#category-filter .cat-btn.active')?.dataset?.cat || 'all',
                si.value
            );
        }, 300);
    });
    renderCategoryFilters('category-filter', 'all', (cat) => {
        loadAddPageFoods(cat, si.value);
    });
    loadAddPageFoods('all', '');
}

function initFoodsPageSearch() {
    const si = document.getElementById('foods-search');
    let t;
    si.addEventListener('input', () => {
        clearTimeout(t);
        t = setTimeout(() => {
            loadFoodsPage(
                document.querySelector('#foods-category-filter .cat-btn.active')?.dataset?.cat || 'all',
                si.value
            );
        }, 300);
    });
    renderCategoryFilters('foods-category-filter', 'all', (cat) => {
        loadFoodsPage(cat, si.value);
    });
}

// ==================== 历史 ====================

function initHistoryPage() {
    document.getElementById('btn-prev-day').addEventListener('click', () => {
        const input = document.getElementById('history-date');
        const d = new Date(input.value);
        d.setDate(d.getDate() - 1);
        input.value = fmtDate(d);
        refreshHistoryPage(input.value);
    });
    document.getElementById('btn-next-day').addEventListener('click', () => {
        const input = document.getElementById('history-date');
        const d = new Date(input.value);
        d.setDate(d.getDate() + 1);
        input.value = fmtDate(d);
        refreshHistoryPage(input.value);
    });
    document.getElementById('history-date').addEventListener('change', (e) => {
        refreshHistoryPage(e.target.value);
    });
}

function fmtDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

document.addEventListener('DOMContentLoaded', init);
