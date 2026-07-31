/**
 * recipe.js — 复合菜品系统
 * 菜品营养 = Σ(原料营养 × 用量) ÷ 成品总重
 */

let recipeIngredients = [];
let recipeFoodId = null;

// ==================== 复合菜品创建弹窗 ====================

function openRecipeModal() {
    recipeIngredients = [];
    recipeFoodId = null;
    document.getElementById('recipe-name').value = '';
    document.getElementById('recipe-category').value = '家常菜';
    document.getElementById('recipe-cooked-weight').value = '';
    document.getElementById('recipe-method').value = '炒';
    document.getElementById('recipe-ing-list').innerHTML = '';
    document.getElementById('recipe-preview').innerHTML = '';
    document.getElementById('modal-recipe').classList.add('show');
}

function initRecipeModal() {
    document.getElementById('btn-create-recipe').addEventListener('click', openRecipeModal);
    document.getElementById('btn-close-recipe-modal').addEventListener('click', () => {
        document.getElementById('modal-recipe').classList.remove('show');
    });
    document.getElementById('modal-recipe').addEventListener('click', e => {
        if (e.target.id === 'modal-recipe') e.target.classList.remove('show');
    });

    // 添加原料
    document.getElementById('btn-add-ingredient').addEventListener('click', () => {
        const searchVal = document.getElementById('recipe-ing-search').value.trim();
        if (!searchVal) { showToast('请输入原料名称搜索'); return; }

        const foods = Bridge.searchFoods(searchVal);
        if (!foods || foods.length === 0) { showToast('未找到匹配食物'); return; }

        // 取第一个匹配
        const food = foods[0];
        const amount = parseFloat(document.getElementById('recipe-ing-amount').value) || 100;
        recipeIngredients.push({ food: food, amount: amount });
        renderRecipeIngredients();
        updateRecipePreview();
        document.getElementById('recipe-ing-search').value = '';
        document.getElementById('recipe-ing-amount').value = '100';
    });

    // 成品总重变化时更新预览
    document.getElementById('recipe-cooked-weight').addEventListener('input', updateRecipePreview);
    document.getElementById('recipe-method').addEventListener('change', updateRecipePreview);

    // 保存
    document.getElementById('btn-save-recipe').addEventListener('click', async () => {
        const name = document.getElementById('recipe-name').value.trim();
        if (!name) { showToast('请输入菜品名称'); return; }
        if (recipeIngredients.length === 0) { showToast('请至少添加一种原料'); return; }

        const rawTotalWeight = recipeIngredients.reduce((s, i) => s + i.amount, 0);
        const cookedWeight = parseFloat(document.getElementById('recipe-cooked-weight').value) || rawTotalWeight * 0.8;
        const category = document.getElementById('recipe-category').value;
        const method = document.getElementById('recipe-method').value;

        // 计算复合菜品每100g营养
        const nutrients = calculateRecipeNutrients(recipeIngredients, cookedWeight);

        // 创建或更新 foods 记录
        const foodObj = {
            name: name,
            category: category,
            energyKCal: nutrients.energyKCal,
            energyKJ: nutrients.energyKJ,
            protein: nutrients.protein,
            fat: nutrients.fat,
            CHO: nutrients.CHO,
            dietaryFiber: nutrients.dietaryFiber,
            cholesterol: nutrients.cholesterol,
            vitaminA: nutrients.vitaminA, carotene: nutrients.carotene,
            retinol: nutrients.retinol, thiamin: nutrients.thiamin,
            riboflavin: nutrients.riboflavin, niacin: nutrients.niacin,
            vitaminC: nutrients.vitaminC, vitaminE: nutrients.vitaminE,
            calcium: nutrients.calcium, phosphorus: nutrients.phosphorus,
            potassium: nutrients.potassium, sodium: nutrients.sodium,
            magnesium: nutrients.magnesium, iron: nutrients.iron,
            zinc: nutrients.zinc, selenium: nutrients.selenium,
            copper: nutrients.copper, manganese: nutrients.manganese,
            edible: 100, water: 0, ash: 0,
            data_source: 'COMPOSITE', is_composite: 1
        };
        foodObj.energyKJ = Math.round(foodObj.energyKCal * 4.184);

        // 先保存食物
        const result = Bridge.addCustomFood(foodObj);
        if (result && result.success) {
            // 再保存配方
            Bridge.saveRecipe({
                compositeFoodId: result.id,
                cookedTotalWeight: cookedWeight,
                cookingMethod: method,
                ingredients: recipeIngredients.map(ing => ({
                    ingredientFoodId: ing.food.id,
                    ingredientName: ing.food.name,
                    amount: ing.amount
                }))
            });
            document.getElementById('modal-recipe').classList.remove('show');
            showToast('✅ 菜品「' + name + '」已创建');
            if (typeof loadFoodsPage === 'function') loadFoodsPage();
        }
    });

    // 份量参考按钮
    document.getElementById('btn-portion-ref').addEventListener('click', showPortionRef);
}

// ==================== 营养计算 ====================

function calculateRecipeNutrients(ingredients, cookedTotalWeight) {
    const totals = {};
    let rawTotalWeight = 0;

    ingredients.forEach(ing => {
        const factor = ing.amount / 100; // per 100g → actual amount
        rawTotalWeight += ing.amount;

        ['energyKCal','energyKJ','protein','fat','CHO','dietaryFiber','cholesterol',
         'vitaminA','carotene','retinol','thiamin','riboflavin','niacin','vitaminC',
         'vitaminE','calcium','phosphorus','potassium','sodium','magnesium','iron',
         'zinc','selenium','copper','manganese'].forEach(nut => {
            const val = (ing.food[nut] || 0) * factor;
            totals[nut] = (totals[nut] || 0) + val;
        });
    });

    // 换算回每100g
    const ratio = cookedTotalWeight > 0 ? 100 / cookedTotalWeight : 100 / rawTotalWeight;
    const result = {};
    Object.keys(totals).forEach(nut => {
        result[nut] = parseFloat((totals[nut] * ratio).toFixed(2));
    });
    return result;
}

function updateRecipePreview() {
    if (recipeIngredients.length === 0) return;

    const rawTotal = recipeIngredients.reduce((s, i) => s + i.amount, 0);
    const cookedWeight = parseFloat(document.getElementById('recipe-cooked-weight').value) || rawTotal * 0.8;
    const nutrients = calculateRecipeNutrients(recipeIngredients, cookedWeight);

    document.getElementById('recipe-preview').innerHTML = `
        <div style="font-size:13px;line-height:1.8">
            <div style="font-weight:600;margin-bottom:4px">📊 每100g 营养预估</div>
            <div>🔥 热量: <strong>${nutrients.energyKCal.toFixed(1)}</strong> kcal</div>
            <div>🥩 蛋白质: <strong>${nutrients.protein.toFixed(1)}</strong>g | 🧈 脂肪: ${nutrients.fat.toFixed(1)}g</div>
            <div>🍚 碳水: ${nutrients.CHO.toFixed(1)}g | 🌾 纤维: ${nutrients.dietaryFiber.toFixed(1)}g</div>
            <div style="font-size:11px;color:var(--text-secondary);margin-top:4px">
                原料总重: ${rawTotal}g → 成品约: ${cookedWeight.toFixed(0)}g (${Math.round(cookedWeight/rawTotal*100)}%)
            </div>
        </div>`;
}

function renderRecipeIngredients() {
    const container = document.getElementById('recipe-ing-list');
    container.innerHTML = recipeIngredients.map((ing, i) => `
        <div class="recipe-ing-row">
            <span>${ing.food.name}</span>
            <span>${ing.amount}g</span>
            <button onclick="removeRecipeIngredient(${i})" style="border:none;background:none;cursor:pointer;color:var(--danger)">✕</button>
        </div>
    `).join('');
}

function removeRecipeIngredient(idx) {
    recipeIngredients.splice(idx, 1);
    renderRecipeIngredients();
    updateRecipePreview();
}

// ==================== 份量参考 ====================

function showPortionRef() {
    const portions = Bridge.getPortionEstimates() || [];
    if (!portions.length) { showToast('份量表加载失败'); return; }

    const container = document.getElementById('portion-ref-list');
    container.innerHTML = portions.map(p => `
        <button class="portion-item" onclick="selectPortion(${p.grams})">
            ${p.description} ≈ <strong>${p.grams}g</strong>
        </button>
    `).join('');
    document.getElementById('modal-portion').classList.add('show');

    // Also add close listener
    document.getElementById('btn-close-portion').onclick = () => {
        document.getElementById('modal-portion').classList.remove('show');
    };
}

function selectPortion(grams) {
    document.getElementById('recipe-ing-amount').value = grams;
    document.getElementById('modal-portion').classList.remove('show');
}
