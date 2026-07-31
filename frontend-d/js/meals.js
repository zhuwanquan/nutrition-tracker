/**
 * meals.js — 餐食记录管理 v2
 */

let currentMealType = 'breakfast';
let pendingFood = null;
let pendingAmount = 100;

const MEAL_TYPE_LABELS = {
    breakfast: '🌅 早餐', lunch: '☀️ 午餐', dinner: '🌙 晚餐', snack: '🍪 加餐'
};

function initMealTypeSelector() {
    document.querySelectorAll('.meal-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.meal-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMealType = btn.dataset.type;
        });
    });
}

function onFoodSelectedForMeal(food) {
    pendingFood = food;
    pendingAmount = 100;

    document.getElementById('mp-name').textContent = food.name;
    document.getElementById('mp-nutri').textContent =
        `每100g: ${food.energyKCal || food.calories || 0}kcal · 蛋白质${food.protein || 0}g · 脂肪${food.fat || 0}g · 碳水${food.CHO || food.carbs || 0}g`;
    document.getElementById('mp-amount').value = 100;

    document.querySelectorAll('.qty-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector('.qty-btn[data-amount="100"]');
    if (activeBtn) activeBtn.classList.add('active');

    updateMealCalc();
    document.getElementById('modal-add-meal').classList.add('show');
}

function updateMealCalc() {
    if (!pendingFood) return;
    const factor = pendingAmount / 100;
    const cal = (pendingFood.energyKCal || pendingFood.calories || 0) * factor;
    const pro = (pendingFood.protein || 0) * factor;
    const fat = (pendingFood.fat || 0) * factor;
    const carb = (pendingFood.CHO || pendingFood.carbs || 0) * factor;
    const fiber = (pendingFood.dietaryFiber || 0) * factor;

    document.getElementById('mp-cal').textContent = cal.toFixed(1);
    document.getElementById('mp-pro').textContent = pro.toFixed(1);
    document.getElementById('mp-fat').textContent = fat.toFixed(1);
    document.getElementById('mp-carb').textContent = carb.toFixed(1);
    document.getElementById('mp-fiber').textContent = fiber.toFixed(1);
}

function initMealModal() {
    document.getElementById('btn-close-meal-modal').addEventListener('click', () => {
        document.getElementById('modal-add-meal').classList.remove('show');
    });
    document.getElementById('modal-add-meal').addEventListener('click', (e) => {
        if (e.target.id === 'modal-add-meal') e.target.classList.remove('show');
    });

    const amountInput = document.getElementById('mp-amount');
    amountInput.addEventListener('input', () => {
        pendingAmount = parseFloat(amountInput.value) || 0;
        updateMealCalc();
        document.querySelectorAll('.qty-btn').forEach(b => {
            b.classList.toggle('active', parseInt(b.dataset.amount) === pendingAmount);
        });
    });

    document.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.qty-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            pendingAmount = parseInt(btn.dataset.amount);
            document.getElementById('mp-amount').value = pendingAmount;
            updateMealCalc();
        });
    });

    document.getElementById('btn-confirm-meal').addEventListener('click', async () => {
        if (!pendingFood || pendingAmount <= 0) return;
        const today = getToday();
        const factor = pendingAmount / 100;

        const result = Bridge.addMealRecord({
            date: today,
            mealType: currentMealType,
            foodId: pendingFood.id,
            foodName: pendingFood.name,
            amount: pendingAmount,
            calories: parseFloat(((pendingFood.energyKCal || pendingFood.calories || 0) * factor).toFixed(1)),
            protein: parseFloat(((pendingFood.protein || 0) * factor).toFixed(1)),
            fat: parseFloat(((pendingFood.fat || 0) * factor).toFixed(1)),
            carbs: parseFloat(((pendingFood.CHO || pendingFood.carbs || 0) * factor).toFixed(1)),
            dietaryFiber: parseFloat(((pendingFood.dietaryFiber || 0) * factor).toFixed(1))
        });

        if (result && result.success) {
            document.getElementById('modal-add-meal').classList.remove('show');
            showToast('✅ 已记录');
            refreshDashboard();
        } else {
            showToast('❌ 记录失败，请重试');
        }
    });
}

function getToday() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function renderTodayMeals(meals) {
    const container = document.getElementById('today-meals');
    if (!meals || meals.length === 0) {
        container.innerHTML = '<div class="empty-state"><span class="empty-icon">📝</span><p>还没有记录，点击下方 ＋ 开始记录</p></div>';
        return;
    }
    const groups = { breakfast: [], lunch: [], dinner: [], snack: [] };
    meals.forEach(m => {
        const t = m.meal_type || m.mealType;
        if (groups[t]) groups[t].push(m);
    });

    let html = '';
    for (const [type, items] of Object.entries(groups)) {
        if (items.length === 0) continue;
        html += `<div class="section-title" style="margin-top:4px">${MEAL_TYPE_LABELS[type]}</div>`;
        items.forEach(m => {
            const fiber = (m.dietaryFiber || 0) > 0 ? ` · 纤维${m.dietaryFiber}g` : '';
            html += `
                <div class="meal-card">
                    <span class="meal-icon">${MEAL_TYPE_LABELS[type].charAt(0)}</span>
                    <div class="meal-info">
                        <div class="meal-name">${m.food_name || m.foodName}</div>
                        <div class="meal-meta">${m.amount || m.amount}g</div>
                    </div>
                    <div class="meal-nutri">
                        <div class="meal-cal">${m.calories} kcal</div>
                        <div class="meal-macros">P${m.protein}·F${m.fat}·C${m.carbs}${fiber}</div>
                    </div>
                    <button class="meal-del" data-id="${m.id}" title="删除">🗑</button>
                </div>`;
        });
    }
    container.innerHTML = html;

    container.querySelectorAll('.meal-del').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            if (confirm('确定要删除这条记录吗？')) {
                await Bridge.deleteMealRecord(id);
                showToast('已删除');
                refreshDashboard();
            }
        });
    });
}

function renderHistoryMeals(meals) {
    const container = document.getElementById('history-meals');
    if (!meals || meals.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>该日无记录</p></div>';
        return;
    }
    const groups = { breakfast: [], lunch: [], dinner: [], snack: [] };
    meals.forEach(m => {
        const t = m.meal_type || m.mealType;
        if (groups[t]) groups[t].push(m);
    });

    let html = '';
    for (const [type, items] of Object.entries(groups)) {
        if (items.length === 0) continue;
        html += `<div class="section-title" style="margin-top:4px">${MEAL_TYPE_LABELS[type]}</div>`;
        items.forEach(m => {
            const fiber = (m.dietaryFiber || 0) > 0 ? ` · 纤维${m.dietaryFiber}g` : '';
            html += `
                <div class="meal-card">
                    <span class="meal-icon">${MEAL_TYPE_LABELS[type].charAt(0)}</span>
                    <div class="meal-info">
                        <div class="meal-name">${m.food_name || m.foodName}</div>
                        <div class="meal-meta">${m.amount || m.amount}g</div>
                    </div>
                    <div class="meal-nutri">
                        <div class="meal-cal">${m.calories} kcal</div>
                        <div class="meal-macros">P${m.protein}·F${m.fat}·C${m.carbs}${fiber}</div>
                    </div>
                </div>`;
        });
    }
    container.innerHTML = html;
}

function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('show'), 1500);
}
