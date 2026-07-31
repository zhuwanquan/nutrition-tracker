/**
 * bmr.js — BMR / TDEE / 营养目标计算器
 * 参考: Mifflin-St Jeor 公式 + 中国居民膳食营养素参考摄入量(DRIs)
 */

const ACTIVITY_LEVELS = {
    '久坐': 1.2,
    '轻度': 1.375,
    '中度': 1.55,
    '活跃': 1.725,
    '高强度': 1.9
};

const GOAL_FACTORS = {
    '减重': 0.8,
    '塑形': 0.9,
    '维持体重': 1.0,
    '增肌': 1.15
};

function calcBMR(gender, weight, height, age) {
    if (gender === '男') {
        return 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        return 10 * weight + 6.25 * height - 5 * age - 161;
    }
}

function calcTDEE(bmr, activityLevel) {
    const factor = ACTIVITY_LEVELS[activityLevel] || 1.2;
    return bmr * factor;
}

function calcRecommendedGoals(profile) {
    const bmr = calcBMR(profile.gender || '男', profile.weight || 65, profile.height || 170, profile.age || 25);
    const tdee = calcTDEE(bmr, profile.activity_level || '久坐');
    const goalFactor = GOAL_FACTORS[profile.goal] || 1.0;
    const targetCal = Math.round(tdee * goalFactor / 50) * 50; // 四舍五入到50

    // 蛋白质: 体重×1.6g (减重/塑形) ~ ×2.2g (增肌)
    let proteinFactor = 1.6;
    if (profile.goal === '增肌') proteinFactor = 2.2;
    else if (profile.goal === '减重') proteinFactor = 2.0;
    const targetProtein = Math.round(profile.weight * proteinFactor);

    // 脂肪: 25% 热量
    const targetFat = Math.round(targetCal * 0.25 / 9);

    // 碳水: 剩余热量
    const targetCarbs = Math.round((targetCal - targetProtein * 4 - targetFat * 9) / 4);

    // 膳食纤维: 25-30g
    const targetFiber = 25;

    // 钠: <2000mg (减重/维持), <2400mg (增肌)
    const targetSodium = profile.goal === '增肌' ? 2400 : 2000;

    return {
        bmr: Math.round(bmr),
        tdee: Math.round(tdee),
        bmi: (profile.weight / ((profile.height / 100) ** 2)).toFixed(1),
        calories: targetCal,
        protein: targetProtein,
        fat: targetFat,
        carbs: targetCarbs,
        dietaryFiber: targetFiber,
        sodium: targetSodium
    };
}

function getBMICategory(bmi) {
    if (bmi < 18.5) return { label: '偏瘦', color: '#FF9800' };
    if (bmi < 24) return { label: '正常', color: '#4CAF50' };
    if (bmi < 28) return { label: '偏胖', color: '#FF9800' };
    return { label: '肥胖', color: '#F44336' };
}
