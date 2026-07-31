/**
 * goals.js — 营养目标设置 v2 (+膳食纤维 +钠)
 */
async function initGoalsPage() {
    const today = getToday();
    const goal = Bridge.getDailyGoal(today);
    if (goal) {
        document.getElementById('goal-input-calories').value = goal.calories || 2000;
        document.getElementById('goal-input-protein').value = goal.protein || 60;
        document.getElementById('goal-input-fat').value = goal.fat || 60;
        document.getElementById('goal-input-carbs').value = goal.carbs || 250;
        document.getElementById('goal-input-fiber').value = goal.dietaryFiber || 25;
        document.getElementById('goal-input-sodium').value = goal.sodium || 2000;
    }
}

function initGoalsSave() {
    document.getElementById('btn-save-goals').addEventListener('click', async () => {
        const today = getToday();
        const result = Bridge.setDailyGoal({
            date: today,
            calories: parseFloat(document.getElementById('goal-input-calories').value) || 2000,
            protein: parseFloat(document.getElementById('goal-input-protein').value) || 60,
            fat: parseFloat(document.getElementById('goal-input-fat').value) || 60,
            carbs: parseFloat(document.getElementById('goal-input-carbs').value) || 250,
            dietaryFiber: parseFloat(document.getElementById('goal-input-fiber').value) || 25,
            sodium: parseFloat(document.getElementById('goal-input-sodium').value) || 2000
        });
        const hint = document.getElementById('save-hint');
        hint.textContent = (result && result.success) ? '✅ 目标已保存' : '❌ 保存失败';
        setTimeout(() => { hint.textContent = ''; }, 2000);
        refreshDashboard();
    });
}
