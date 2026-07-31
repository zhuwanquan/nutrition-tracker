/**
 * bridge.js — Android-JS 桥接封装 v2
 * 支持完整 31 营养素字段
 */
const Bridge = (() => {
    const isAndroid = typeof AndroidBridge !== 'undefined';

    const ls = {
        get(key) { try { return JSON.parse(localStorage.getItem('nt2_' + key)); } catch { return null; } },
        set(key, val) { localStorage.setItem('nt2_' + key, JSON.stringify(val)); }
    };

    let mockId = Date.now();

    class MockDB {
        foods = [];
        meals = [];
        goals = {};

        constructor() {
            this.foods = ls.get('foods') || [];
            this.meals = ls.get('meals') || [];
            this.goals = ls.get('goals') || {};
        }
        _saveF() { ls.set('foods', this.foods); }
        _saveM() { ls.set('meals', this.meals); }
        _saveG() { ls.set('goals', this.goals); }

        isFoodsEmpty() { return this.foods.length === 0; }

        seedFoods(jsonData) {
            const data = JSON.parse(jsonData);
            this.foods = data.map((f, i) => ({ id: i + 1, ...f, is_custom: 0 }));
            this._saveF();
        }

        searchFoods(keyword) {
            const kw = keyword.toLowerCase();
            return this.foods.filter(f => f.name.toLowerCase().includes(kw)).slice(0, 50);
        }
        getFoodsByCategory(cat) {
            return this.foods.filter(f => f.category === cat);
        }
        getAllFoods() { return [...this.foods]; }

        addCustomFood(jsonData) {
            const data = JSON.parse(jsonData);
            const food = { id: ++mockId, ...data, is_custom: 1 };
            this.foods.push(food);
            this._saveF();
            return { id: food.id, success: true };
        }
        updateFood(id, jsonData) {
            const data = JSON.parse(jsonData);
            const idx = this.foods.findIndex(f => f.id === id && f.is_custom);
            if (idx >= 0) { Object.assign(this.foods[idx], data); this._saveF(); return true; }
            return false;
        }
        deleteFood(id) {
            const idx = this.foods.findIndex(f => f.id === id && f.is_custom);
            if (idx >= 0) { this.foods.splice(idx, 1); this._saveF(); return true; }
            return false;
        }

        addMealRecord(jsonData) {
            const data = JSON.parse(jsonData);
            const record = { id: ++mockId, ...data };
            this.meals.push(record);
            this._saveM();
            return { id: record.id, success: true };
        }
        getMealsByDate(date) {
            return this.meals.filter(m => m.date === date);
        }
        getDailyStats(date) {
            const meals = this.getMealsByDate(date);
            return {
                totalCalories: meals.reduce((s, m) => s + (m.calories || 0), 0),
                totalProtein: meals.reduce((s, m) => s + (m.protein || 0), 0),
                totalFat: meals.reduce((s, m) => s + (m.fat || 0), 0),
                totalCarbs: meals.reduce((s, m) => s + (m.carbs || 0), 0),
                totalFiber: meals.reduce((s, m) => s + (m.dietaryFiber || 0), 0),
                meals: meals
            };
        }
        deleteMealRecord(id) {
            const idx = this.meals.findIndex(m => m.id === id);
            if (idx >= 0) { this.meals.splice(idx, 1); this._saveM(); return true; }
            return false;
        }

        getDailyGoal(date) {
            return this.goals[date] || null;
        }
        setDailyGoal(jsonData) {
            const data = JSON.parse(jsonData);
            this.goals[data.date] = data;
            this._saveG();
            return true;
        }
        getRecordedDates() {
            const dates = [...new Set(this.meals.map(m => m.date))];
            dates.sort((a, b) => b.localeCompare(a));
            return dates.slice(0, 90);
        }

        // --- v3: Profile, Chat, Settings ---
        getProfile() {
            return ls.get('profile') || { age: 25, gender: '男', height: 170, weight: 65, activity_level: '久坐', goal: '维持体重', allergies: '', taboos: '' };
        }
        saveProfile(jsonData) {
            const data = JSON.parse(jsonData);
            ls.set('profile', data);
            return true;
        }
        addChatMessage(role, content) {
            const msgs = ls.get('chat') || [];
            const msg = { id: ++mockId, role, content };
            msgs.push(msg);
            if (msgs.length > 200) msgs.shift();
            ls.set('chat', msgs);
            return { id: msg.id, success: true };
        }
        getChatHistory() {
            return ls.get('chat') || [];
        }
        clearChatHistory() {
            ls.set('chat', []);
            return true;
        }
        getSetting(key) {
            const s = ls.get('settings') || {};
            return s[key] || '';
        }
        setSetting(key, value) {
            const s = ls.get('settings') || {};
            s[key] = value;
            ls.set('settings', s);
            return true;
        }

        // --- v4: Recipes, Portions, Import/Export ---
        saveRecipe(jsonData) {
            const data = JSON.parse(jsonData);
            ls.set('recipe_' + data.compositeFoodId, data);
            return { success: true };
        }
        getRecipe(foodId) {
            return ls.get('recipe_' + foodId) || { ingredients: [] };
        }
        getPortionEstimates() { return PORTION_DATA; }
        bulkImportFoods(jsonData, overwrite) {
            const foods = JSON.parse(jsonData);
            let success = 0, skipped = 0, failed = 0;
            foods.forEach(f => {
                if (!f.name) { failed++; return; }
                const idx = this.foods.findIndex(x => x.name === f.name && !x.is_custom);
                if (idx >= 0) {
                    if (!overwrite) { skipped++; return; }
                    Object.assign(this.foods[idx], f);
                } else {
                    this.foods.push({ id: ++mockId, ...f, is_custom: 0 });
                }
                success++;
            });
            this._saveF();
            return { success, skipped, failed };
        }
        exportFoodsAsCSV() {
            const header = 'name,category,data_source,energyKCal,protein,fat,CHO,dietaryFiber\n';
            return header + this.foods.map(f =>
                [f.name, f.category, f.data_source || 'CFCT', f.energyKCal, f.protein, f.fat, f.CHO, f.dietaryFiber].join(',')
            ).join('\n');
        }
    }

    const PORTION_DATA = [
        {description:'一碗米饭(熟)',grams:150,category:'主食'},{description:'一小碗粥',grams:250,category:'主食'},
        {description:'一个馒头(标准)',grams:100,category:'主食'},{description:'一片全麦面包',grams:40,category:'主食'},
        {description:'一盘炒青菜',grams:200,category:'蔬菜'},{description:'一小碟凉拌菜',grams:80,category:'蔬菜'},
        {description:'一汤勺食用油',grams:10,category:'油脂'},{description:'一茶匙盐',grams:5,category:'调味'},
        {description:'一茶匙白糖',grams:5,category:'调味'},{description:'一个鸡蛋(去壳)',grams:50,category:'蛋奶'},
        {description:'一杯牛奶',grams:250,category:'蛋奶'},{description:'一根香蕉(去皮)',grams:100,category:'水果'},
        {description:'一个苹果(中等)',grams:200,category:'水果'},{description:'一把花生(带壳)',grams:50,category:'坚果'},
        {description:'一份手掌大肉',grams:100,category:'肉类'},{description:'一筷子菜',grams:15,category:'通用'},
        {description:'少许/适量',grams:5,category:'通用'},{description:'一小把',grams:30,category:'通用'},
        {description:'一汤勺酱油',grams:15,category:'调味'},{description:'一火锅漏勺',grams:80,category:'通用'}
    ];

    const mock = new MockDB();

    function call(method, ...args) {
        if (isAndroid) {
            try {
                const raw = AndroidBridge[method](...args);
                const result = JSON.parse(raw);
                if (result && result.error) { console.error('Bridge error:', result.message); return null; }
                return result;
            } catch (e) { console.error('Bridge call failed:', method, e); return null; }
        } else {
            try { return mock[method](...args); }
            catch (e) { console.error('Mock error:', method, e); return null; }
        }
    }

    return {
        isAndroid,
        isFoodsEmpty()        { return call('isFoodsEmpty'); },
        seedFoods(jsonData)   { return call('seedFoods', jsonData); },
        searchFoods(kw)       { return call('searchFoods', kw); },
        getFoodsByCategory(c) { return call('getFoodsByCategory', c); },
        getAllFoods()         { return call('getAllFoods'); },
        addCustomFood(obj)    { return call('addCustomFood', JSON.stringify(obj)); },
        updateFood(id, obj)   { return call('updateFood', id, JSON.stringify(obj)); },
        deleteFood(id)        { return call('deleteFood', id); },
        addMealRecord(obj)    { return call('addMealRecord', JSON.stringify(obj)); },
        getMealsByDate(date)  { return call('getMealsByDate', date); },
        getDailyStats(date)   { return call('getDailyStats', date); },
        deleteMealRecord(id)  { return call('deleteMealRecord', id); },
        getDailyGoal(date)    { return call('getDailyGoal', date); },
        setDailyGoal(obj)     { return call('setDailyGoal', JSON.stringify(obj)); },
        getRecordedDates()    { return call('getRecordedDates'); },
        getProfile()          { return call('getProfile'); },
        saveProfile(obj)      { return call('saveProfile', JSON.stringify(obj)); },
        addChatMessage(r, c)  { return call('addChatMessage', r, c); },
        getChatHistory()      { return call('getChatHistory'); },
        clearChatHistory()    { return call('clearChatHistory'); },
        getSetting(key)       { return call('getSetting', key); },
        setSetting(k, v)      { return call('setSetting', k, v); },
        saveRecipe(obj)       { return call('saveRecipe', JSON.stringify(obj)); },
        getRecipe(foodId)     { return call('getRecipe', foodId); },
        getPortionEstimates() { return call('getPortionEstimates'); },
        bulkImportFoods(json, overwrite) { return call('bulkImportFoods', json, overwrite); },
        exportFoodsAsCSV()    { return call('exportFoodsAsCSV'); },
    };
})();
