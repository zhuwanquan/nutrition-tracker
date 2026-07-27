/**
 * stats.js — 仪表盘渲染 v2 (5 环: +膳食纤维)
 */
const RING_CIRCUMFERENCE = 2 * Math.PI * 42;

function setRingProgress(id, value, goal) {
    const circle = document.getElementById(id);
    if (!circle) return;
    const pct = goal > 0 ? Math.min(value / goal, 1) : 0;
    const offset = RING_CIRCUMFERENCE * (1 - pct);
    circle.style.strokeDasharray = RING_CIRCUMFERENCE;
    circle.style.strokeDashoffset = offset;
}

async function refreshDashboard() {
    const today = getToday();
    const stats = Bridge.getDailyStats(today);
    const goal = Bridge.getDailyGoal(today);

    let totalCal = 0, totalPro = 0, totalFat = 0, totalCarbs = 0, totalFiber = 0;
    let meals = [];

    if (stats) {
        totalCal = stats.totalCalories || 0;
        totalPro = stats.totalProtein || 0;
        totalFat = stats.totalFat || 0;
        totalCarbs = stats.totalCarbs || 0;
        totalFiber = stats.totalFiber || 0;
        meals = stats.meals || [];
    }

    const gCal = (goal && goal.calories) ? goal.calories : 2000;
    const gPro = (goal && goal.protein) ? goal.protein : 60;
    const gFat = (goal && goal.fat) ? goal.fat : 60;
    const gCarbs = (goal && goal.carbs) ? goal.carbs : 250;
    const gFiber = (goal && goal.dietaryFiber) ? goal.dietaryFiber : 25;

    document.getElementById('val-calories').textContent = Math.round(totalCal);
    document.getElementById('val-protein').textContent = Math.round(totalPro * 10) / 10;
    document.getElementById('val-fat').textContent = Math.round(totalFat * 10) / 10;
    document.getElementById('val-carbs').textContent = Math.round(totalCarbs * 10) / 10;
    document.getElementById('val-fiber').textContent = Math.round(totalFiber * 10) / 10;

    document.getElementById('goal-calories').textContent = gCal;
    document.getElementById('goal-protein').textContent = gPro;
    document.getElementById('goal-fat').textContent = gFat;
    document.getElementById('goal-carbs').textContent = gCarbs;
    document.getElementById('goal-fiber').textContent = gFiber;

    setRingProgress('ring-calories', totalCal, gCal);
    setRingProgress('ring-protein', totalPro, gPro);
    setRingProgress('ring-fat', totalFat, gFat);
    setRingProgress('ring-carbs', totalCarbs, gCarbs);
    setRingProgress('ring-fiber', totalFiber, gFiber);

    renderTodayMeals(meals);

    const now = new Date();
    document.getElementById('dash-date').textContent =
        `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
}

async function refreshHistoryPage(dateStr) {
    const stats = Bridge.getDailyStats(dateStr);
    let tc = 0, tp = 0, tf = 0, tcb = 0, tfi = 0;
    let meals = [];

    if (stats) {
        tc = stats.totalCalories || 0; tp = stats.totalProtein || 0;
        tf = stats.totalFat || 0; tcb = stats.totalCarbs || 0;
        tfi = stats.totalFiber || 0; meals = stats.meals || [];
    }

    document.getElementById('h-cal').textContent = Math.round(tc) + ' kcal';
    document.getElementById('h-pro').textContent = Math.round(tp * 10) / 10 + ' g';
    document.getElementById('h-fat').textContent = Math.round(tf * 10) / 10 + ' g';
    document.getElementById('h-carb').textContent = Math.round(tcb * 10) / 10 + ' g';
    document.getElementById('h-fiber').textContent = Math.round(tfi * 10) / 10 + ' g';

    renderHistoryMeals(meals);
}
