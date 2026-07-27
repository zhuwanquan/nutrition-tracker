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
    }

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
    };
})();
