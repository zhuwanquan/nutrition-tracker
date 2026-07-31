/**
 * foods.js — 食物库管理 v2 (16 大类 + 营养详情面板)
 */

const CATEGORIES = [
    '全部', '谷类及制品', '薯类及制品', '干豆类及制品',
    '蔬菜类及制品', '水果类及制品', '坚果种子类',
    '畜肉类及制品', '禽肉类及制品', '乳类及制品', '蛋类及制品',
    '水产类', '零食速食', '饮品', '油脂类', '调味品类', '其他'
];

async function initFoods() {
    const emptyCheck = Bridge.isFoodsEmpty();
    if (emptyCheck && emptyCheck.isEmpty !== false) {
        try {
            const resp = await fetch('assets/foods-default.json');
            const data = await resp.json();
            Bridge.seedFoods(JSON.stringify(data));
            console.log('食物库已初始化 (' + data.length + ' 种食物)');
        } catch (e) { console.error('种子数据加载失败:', e); }
    }
}

function renderCategoryFilters(containerId, activeCat, onSelect) {
    const container = document.getElementById(containerId);
    container.innerHTML = CATEGORIES.map(cat => {
        const dataCat = cat === '全部' ? 'all' : cat;
        const cls = dataCat === activeCat ? 'cat-btn active' : 'cat-btn';
        return `<button class="${cls}" data-cat="${dataCat}">${cat}</button>`;
    }).join('');

    container.querySelectorAll('.cat-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            container.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            onSelect(btn.dataset.cat);
        });
    });
}

function renderFoodList(containerId, foods, onSelect) {
    const container = document.getElementById(containerId);
    if (!foods || foods.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>没有找到食物</p></div>';
        return;
    }
    container.innerHTML = foods.map(f => {
        const cal = f.energyKCal || f.calories || 0;
        const pro = f.protein || 0;
        return `
            <div class="food-card" data-id="${f.id}">
                <div>
                    <div class="food-name">${f.name}${f.is_custom ? ' ✏️' : ''}</div>
                    <div class="food-sub">${f.category} · 每100g</div>
                </div>
                <div style="text-align:right">
                    <div class="food-kcal">${cal} kcal</div>
                    <div class="food-unit">蛋白质${pro}g</div>
                </div>
            </div>`;
    }).join('');

    container.querySelectorAll('.food-card').forEach(card => {
        card.addEventListener('click', () => {
            const id = parseInt(card.dataset.id);
            const food = foods.find(f => f.id === id);
            if (food && onSelect) onSelect(food);
        });
    });
}

async function loadAddPageFoods(category = 'all', keyword = '') {
    let foods;
    if (keyword) foods = Bridge.searchFoods(keyword);
    else if (category === 'all') foods = Bridge.getAllFoods();
    else foods = Bridge.getFoodsByCategory(category);

    if (Array.isArray(foods)) {
        // 在添加记录页：点击打开餐食弹窗；长按/详情按钮查看营养素
        renderFoodList('food-list', foods, (food) => {
            // 展示食物详情面板
            showFoodDetail(food);
        });
    }
}

async function loadFoodsPage(category = 'all', keyword = '') {
    let foods;
    if (keyword) foods = Bridge.searchFoods(keyword);
    else if (category === 'all') foods = Bridge.getAllFoods();
    else foods = Bridge.getFoodsByCategory(category);

    if (Array.isArray(foods)) {
        renderFoodList('foods-list', foods, (food) => {
            showFoodDetail(food);
        });
    }
}

// ==================== 食物详情面板 ====================

function showFoodDetail(food) {
    const cal = food.energyKCal || food.calories || 0;
    const cho = food.CHO || food.carbs || 0;

    document.getElementById('fd-name').textContent = food.name;
    document.getElementById('fd-category').textContent = food.category;
    document.getElementById('fd-edible').textContent = (food.edible || 100) + '%';
    document.getElementById('fd-water').textContent = (food.water || 0) + 'g';

    // 宏量营养素
    document.getElementById('fd-energy').textContent = cal + ' kcal / ' + (food.energyKJ || 0) + ' kJ';
    document.getElementById('fd-protein').textContent = (food.protein || 0) + ' g';
    document.getElementById('fd-fat').textContent = (food.fat || 0) + ' g';
    document.getElementById('fd-cho').textContent = cho + ' g';
    document.getElementById('fd-fiber').textContent = (food.dietaryFiber || 0) + ' g';
    document.getElementById('fd-cholesterol').textContent = (food.cholesterol || 0) + ' mg';

    // 维生素
    document.getElementById('fd-va').textContent = (food.vitaminA || 0) + ' μgRE';
    document.getElementById('fd-carotene').textContent = (food.carotene || 0) + ' μg';
    document.getElementById('fd-vb1').textContent = (food.thiamin || 0) + ' mg';
    document.getElementById('fd-vb2').textContent = (food.riboflavin || 0) + ' mg';
    document.getElementById('fd-niacin').textContent = (food.niacin || 0) + ' mg';
    document.getElementById('fd-vc').textContent = (food.vitaminC || 0) + ' mg';
    document.getElementById('fd-ve').textContent = (food.vitaminE || 0) + ' mg';

    // 矿物质
    document.getElementById('fd-ca').textContent = (food.calcium || 0) + ' mg';
    document.getElementById('fd-p').textContent = (food.phosphorus || 0) + ' mg';
    document.getElementById('fd-k').textContent = (food.potassium || 0) + ' mg';
    document.getElementById('fd-na').textContent = (food.sodium || 0) + ' mg';
    document.getElementById('fd-mg').textContent = (food.magnesium || 0) + ' mg';
    document.getElementById('fd-fe').textContent = (food.iron || 0) + ' mg';
    document.getElementById('fd-zn').textContent = (food.zinc || 0) + ' mg';
    document.getElementById('fd-se').textContent = (food.selenium || 0) + ' μg';
    document.getElementById('fd-cu').textContent = (food.copper || 0) + ' mg';
    document.getElementById('fd-mn').textContent = (food.manganese || 0) + ' mg';

    // 快速添加按钮
    document.getElementById('btn-add-from-detail').onclick = () => {
        document.getElementById('modal-food-detail').classList.remove('show');
        onFoodSelectedForMeal(food);
    };

    document.getElementById('modal-food-detail').classList.add('show');
}
