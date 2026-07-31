/**
 * Project C: 餐厅菜单营养分析 — Restaurant Menu Analyzer
 * 配方管理 + 批量缩放 + 成本核算 + 过敏原 + 营养标签打印
 */
(function() {
var currentRecipe = { name: '', ingredients: [], cookedWeight: 0, method: '炒', servings: 1, laborCost: 0 };
var ALLERGENS = ['麸质(小麦)', '甲壳类(虾蟹)', '鸡蛋', '鱼类', '花生', '大豆', '乳制品', '坚果', '芹菜', '芥末', '芝麻', '二氧化硫', '羽扇豆', '软体动物'];

// ============ Recipe Management ============

function addIngredient() {
    var kw = document.getElementById('rcp-search').value.trim();
    if (!kw) { showToast('请输入原料名称'); return; }
    var foods = Bridge.searchFoods(kw);
    if (!foods || !foods.length) { showToast('未找到'); return; }
    var food = foods[0];
    var amount = parseFloat(document.getElementById('rcp-amount').value) || 100;
    var price = parseFloat(document.getElementById('rcp-price').value) || 0; // 每公斤价格
    currentRecipe.ingredients.push({ food: food, amount: amount, pricePerKg: price });
    renderIngredients();
    updateRecipeCalc();
    document.getElementById('rcp-search').value = '';
    document.getElementById('rcp-price').value = '';
}

function removeIngredient(idx) {
    currentRecipe.ingredients.splice(idx, 1);
    renderIngredients();
    updateRecipeCalc();
}

function renderIngredients() {
    var html = '';
    var totalCost = 0;
    currentRecipe.ingredients.forEach(function(ing, i) {
        var cost = ing.pricePerKg * ing.amount / 1000;
        totalCost += cost;
        html += '<div class="recipe-ing-row">' +
            '<span>' + ing.food.name + '</span><span>' + ing.amount + 'g</span>' +
            '<span style="font-size:11px;color:var(--text-secondary)">¥' + cost.toFixed(2) + '</span>' +
            '<button onclick="removeIngredient(' + i + ')" style="border:none;background:none;cursor:pointer;color:var(--danger)">✕</button>' +
            '</div>';
    });
    document.getElementById('rcp-ingredients').innerHTML = html || '<div style="color:var(--text-secondary);font-size:13px">尚未添加原料</div>';
    document.getElementById('rcp-total-cost').textContent = '¥' + totalCost.toFixed(2);
}

function updateRecipeCalc() {
    if (currentRecipe.ingredients.length === 0) return;
    var rawW = currentRecipe.ingredients.reduce(function(s, i) { return s + i.amount; }, 0);
    var cookedW = parseFloat(document.getElementById('rcp-cooked').value) || rawW * 0.8;
    currentRecipe.cookedWeight = cookedW;
    var servings = parseInt(document.getElementById('rcp-servings').value) || 1;
    currentRecipe.servings = servings;

    // Calculate per 100g
    var totals = {};
    currentRecipe.ingredients.forEach(function(ing) {
        var factor = ing.amount / 100;
        ['energyKCal','protein','fat','CHO','dietaryFiber'].forEach(function(n) {
            totals[n] = (totals[n] || 0) + (ing.food[n] || 0) * factor;
        });
    });
    var ratio = 100 / cookedW;
    var per100g = {};
    Object.keys(totals).forEach(function(n) { per100g[n] = (totals[n] * ratio).toFixed(1); });

    // Per serving
    var perServing = cookedW / servings;
    document.getElementById('rcp-preview').innerHTML =
        '<div style="font-size:13px;line-height:1.8">' +
        '<div style="font-weight:600">📊 每100g</div>' +
        '🔥' + per100g.energyKCal + 'kcal | 🥩' + per100g.protein + 'g | 🧈' + per100g.fat + 'g | 🍚' + per100g.CHO + 'g | 🌾' + per100g.dietaryFiber + 'g' +
        '<div style="font-weight:600;margin-top:4px">🍽️ 每份 ≈' + perServing.toFixed(0) + 'g</div>' +
        '</div>';

    // Allergen check
    var foundAllergens = [];
    currentRecipe.ingredients.forEach(function(ing) {
        var name = ing.food.name;
        if (/小麦|面|面包|饼干|麸/.test(name) && foundAllergens.indexOf('麸质(小麦)') < 0) foundAllergens.push('麸质(小麦)');
        if (/虾|蟹|龙虾/.test(name) && foundAllergens.indexOf('甲壳类(虾蟹)') < 0) foundAllergens.push('甲壳类(虾蟹)');
        if (/鸡蛋|蛋/.test(name) && foundAllergens.indexOf('鸡蛋') < 0) foundAllergens.push('鸡蛋');
        if (/鱼|三文|带鱼|鲫|鲤/.test(name) && foundAllergens.indexOf('鱼类') < 0) foundAllergens.push('鱼类');
        if (/花生/.test(name) && foundAllergens.indexOf('花生') < 0) foundAllergens.push('花生');
        if (/大豆|豆腐|豆浆|腐竹|豆干/.test(name) && foundAllergens.indexOf('大豆') < 0) foundAllergens.push('大豆');
        if (/牛奶|奶|奶酪|酸奶|黄油/.test(name) && foundAllergens.indexOf('乳制品') < 0) foundAllergens.push('乳制品');
        if (/核桃|杏仁|腰果|松子|芝麻/.test(name) && foundAllergens.indexOf('坚果') < 0) foundAllergens.push('坚果');
    });
    var allergenHtml = foundAllergens.length > 0
        ? foundAllergens.map(function(a) { return '<span class="allergen-tag">⚠️' + a + '</span>'; }).join(' ')
        : '<span style="color:#4CAF50">✅ 未检出常见过敏原</span>';
    document.getElementById('rcp-allergens').innerHTML = allergenHtml;
}

function saveRecipe() {
    var name = document.getElementById('rcp-name').value.trim();
    if (!name) { showToast('请输入菜品名称'); return; }
    if (currentRecipe.ingredients.length === 0) { showToast('请添加原料'); return; }

    var food = {
        name: name, category: '家常菜', energyKCal: 0, protein: 0, fat: 0, CHO: 0,
        dietaryFiber: 0, data_source: 'COMPOSITE', is_composite: 1,
        energyKJ: 0, water: 0, edible: 100, cholesterol: 0, ash: 0,
        vitaminA: 0, carotene: 0, retinol: 0, thiamin: 0, riboflavin: 0, niacin: 0,
        vitaminC: 0, vitaminE: 0, calcium: 0, phosphorus: 0, potassium: 0,
        sodium: 0, magnesium: 0, iron: 0, zinc: 0, selenium: 0, copper: 0, manganese: 0
    };

    // Calc nutrients per 100g
    var totals = {};
    currentRecipe.ingredients.forEach(function(ing) {
        var factor = ing.amount / 100;
        ['energyKCal','protein','fat','CHO','dietaryFiber','cholesterol',
         'vitaminA','vitaminC','calcium','iron','zinc','sodium'].forEach(function(n) {
            totals[n] = (totals[n] || 0) + (ing.food[n] || 0) * factor;
        });
    });
    var ratio = 100 / currentRecipe.cookedWeight;
    Object.keys(totals).forEach(function(n) { food[n] = parseFloat((totals[n] * ratio).toFixed(2)); });
    food.energyKJ = Math.round(food.energyKCal * 4.184);

    var result = Bridge.addCustomFood(food);
    if (result && result.success) {
        Bridge.saveRecipe({
            compositeFoodId: result.id,
            cookedTotalWeight: currentRecipe.cookedWeight,
            cookingMethod: currentRecipe.method,
            ingredients: currentRecipe.ingredients.map(function(ing) {
                return { ingredientFoodId: ing.food.id, ingredientName: ing.food.name, amount: ing.amount };
            })
        });
        showToast('✅ 菜品已保存');
        loadRecipeList();
    }
}

function loadRecipeList() {
    var foods = Bridge.getAllFoods();
    if (!foods) return;
    var composites = foods.filter(function(f) { return f.is_composite; });
    var list = document.getElementById('recipe-list');
    if (composites.length === 0) {
        list.innerHTML = '<div class="empty-state"><p>暂无菜品，创建你的第一个菜品</p></div>';
        return;
    }
    list.innerHTML = composites.map(function(f) {
        return '<div class="food-card" onclick="loadRecipeForEdit(' + f.id + ')">' +
            '<div><div class="food-name">' + f.name + '</div><div class="food-sub">' +
            (f.energyKCal||0) + 'kcal/100g</div></div>' +
            '<button class="btn-sm" onclick="event.stopPropagation();printLabel(' + f.id + ')">🖨️</button>' +
            '</div>';
    }).join('');
}

function printLabel(foodId) {
    var foods = Bridge.getAllFoods();
    var food = foods.find(function(f) { return f.id === foodId; });
    if (!food) return;

    var nrv = { energyKCal: 2000, protein: 60, fat: 60, CHO: 300, dietaryFiber: 25, sodium: 2000 };
    var html = '<html><head><meta charset="UTF-8"><style>' +
        'body{font-family:sans-serif;padding:20px;max-width:300px;margin:0 auto}' +
        'h2{text-align:center;margin:0 0 4px}' +
        '.sub{text-align:center;font-size:11px;color:#666;margin-bottom:12px}' +
        'table{width:100%;border-collapse:collapse}' +
        'th,td{border:1px solid #333;padding:4px 8px;font-size:12px}' +
        'th{background:#eee}' +
        'td:last-child{text-align:right}' +
        '.source{font-size:9px;color:#999;text-align:center;margin-top:12px}' +
        '</style></head><body>' +
        '<h2>' + food.name + '</h2>' +
        '<div class="sub">营养成分表 | 每100g</div>' +
        '<table><tr><th>项目</th><th>每100g</th><th>NRV%</th></tr>' +
        '<tr><td>能量</td><td>' + (food.energyKCal||0) + 'kcal</td><td>' + Math.round((food.energyKCal||0)/nrv.energyKCal*100) + '%</td></tr>' +
        '<tr><td>蛋白质</td><td>' + (food.protein||0) + 'g</td><td>' + Math.round((food.protein||0)/nrv.protein*100) + '%</td></tr>' +
        '<tr><td>脂肪</td><td>' + (food.fat||0) + 'g</td><td>' + Math.round((food.fat||0)/nrv.fat*100) + '%</td></tr>' +
        '<tr><td>碳水</td><td>' + (food.CHO||food.carbs||0) + 'g</td><td>' + Math.round((food.CHO||food.carbs||0)/nrv.CHO*100) + '%</td></tr>' +
        '<tr><td>膳食纤维</td><td>' + (food.dietaryFiber||0) + 'g</td><td>' + Math.round((food.dietaryFiber||0)/nrv.dietaryFiber*100) + '%</td></tr>' +
        '<tr><td>钠</td><td>' + (food.sodium||0) + 'mg</td><td>' + Math.round((food.sodium||0)/nrv.sodium*100) + '%</td></tr>' +
        '</table>' +
        '<div class="source">数据来源：中国食物成分表（第6版）| 营养记录Menu Analyzer生成</div>' +
        '<script>window.onload=function(){window.print()}<\/script>' +
        '</body></html>';
    var w = window.open('', '_blank', 'width=400,height=600');
    w.document.write(html); w.document.close();
}

function init() {
    initFoods().then(function() {
        document.getElementById('btn-add-ing').addEventListener('click', addIngredient);
        document.getElementById('btn-save-rcp').addEventListener('click', saveRecipe);
        document.getElementById('rcp-cooked').addEventListener('input', updateRecipeCalc);
        document.getElementById('rcp-servings').addEventListener('input', updateRecipeCalc);
        document.getElementById('rcp-method').addEventListener('change', function() {
            currentRecipe.method = this.value;
        });
        loadRecipeList();
    });
}

window.removeIngredient = removeIngredient;
window.loadRecipeForEdit = function(id) { showToast('编辑功能：待实现'); };
window.printLabel = printLabel;

document.addEventListener('DOMContentLoaded', init);
})();
