/**
 * profile.js — 用户画像管理
 */

async function loadProfile() {
    const profile = Bridge.getProfile();
    if (!profile) return;

    document.getElementById('pf-age').value = profile.age || 25;
    document.getElementById('pf-gender').value = profile.gender || '男';
    document.getElementById('pf-height').value = profile.height || 170;
    document.getElementById('pf-weight').value = profile.weight || 65;
    document.getElementById('pf-activity').value = profile.activity_level || '久坐';
    document.getElementById('pf-goal').value = profile.goal || '维持体重';
    document.getElementById('pf-allergies').value = profile.allergies || '';
    document.getElementById('pf-taboos').value = profile.taboos || '';

    updateBMRDisplay(profile);
}

function updateBMRDisplay(profile) {
    const goals = calcRecommendedGoals(profile || {
        age: parseInt(document.getElementById('pf-age').value) || 25,
        gender: document.getElementById('pf-gender').value || '男',
        height: parseFloat(document.getElementById('pf-height').value) || 170,
        weight: parseFloat(document.getElementById('pf-weight').value) || 65,
        activity_level: document.getElementById('pf-activity').value || '久坐',
        goal: document.getElementById('pf-goal').value || '维持体重'
    });

    const bmiCat = getBMICategory(parseFloat(goals.bmi));

    document.getElementById('bmr-value').textContent = goals.bmr + ' kcal';
    document.getElementById('tdee-value').textContent = goals.tdee + ' kcal';
    document.getElementById('bmi-value').textContent = goals.bmi;
    document.getElementById('bmi-cat').textContent = bmiCat.label;
    document.getElementById('bmi-cat').style.color = bmiCat.color;

    // 存储推荐目标，供目标页使用
    document.getElementById('rec-calories').textContent = goals.calories;
    document.getElementById('rec-protein').textContent = goals.protein;
    document.getElementById('rec-fat').textContent = goals.fat;
    document.getElementById('rec-carbs').textContent = goals.carbs;
    document.getElementById('rec-fiber').textContent = goals.dietaryFiber;
}

function initProfilePage() {
    loadProfile();

    // 实时联动计算
    ['pf-age','pf-gender','pf-height','pf-weight','pf-activity','pf-goal'].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('input', () => updateBMRDisplay());
        el.addEventListener('change', () => updateBMRDisplay());
    });

    document.getElementById('btn-save-profile').addEventListener('click', async () => {
        const profile = {
            age: parseInt(document.getElementById('pf-age').value) || 25,
            gender: document.getElementById('pf-gender').value,
            height: parseFloat(document.getElementById('pf-height').value) || 170,
            weight: parseFloat(document.getElementById('pf-weight').value) || 65,
            activity_level: document.getElementById('pf-activity').value,
            goal: document.getElementById('pf-goal').value,
            allergies: document.getElementById('pf-allergies').value.trim(),
            taboos: document.getElementById('pf-taboos').value.trim()
        };

        const result = Bridge.saveProfile(profile);
        if (result && result.success) {
            showToast('✅ 画像已保存');
            // 同步更新营养目标
            syncGoalsFromProfile(profile);
        } else {
            showToast('❌ 保存失败');
        }
    });
}

function syncGoalsFromProfile(profile) {
    const goals = calcRecommendedGoals(profile);
    const today = getToday();

    Bridge.setDailyGoal({
        date: today,
        calories: goals.calories,
        protein: goals.protein,
        fat: goals.fat,
        carbs: goals.carbs,
        dietaryFiber: goals.dietaryFiber,
        sodium: goals.sodium
    });

    // 刷新仪表盘
    if (typeof refreshDashboard === 'function') refreshDashboard();
}
