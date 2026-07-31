/**
 * validate.js — 全局输入验证（医院级标准）
 * 所有用户输入必须经过校验后才写入数据库
 */

const V = {
    // 非空字符串
    notEmpty(val, fieldName) {
        if (!val || (typeof val === 'string' && !val.trim())) {
            return fieldName + '不能为空';
        }
        return null;
    },

    // 数字范围
    range(val, fieldName, min, max) {
        const n = parseFloat(val);
        if (isNaN(n)) return fieldName + '必须是数字';
        if (n < min) return fieldName + '不能小于' + min;
        if (n > max) return fieldName + '不能大于' + max;
        return null;
    },

    // 正整数
    positiveInt(val, fieldName) {
        const n = parseInt(val);
        if (isNaN(n) || n < 0) return fieldName + '必须是正整数';
        return null;
    },

    // 日期格式 YYYY-MM-DD
    dateFormat(val, fieldName) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) {
            return fieldName + '格式错误(应为YYYY-MM-DD)';
        }
        const d = new Date(val);
        if (isNaN(d.getTime())) return fieldName + '不是有效日期';
        return null;
    },

    // 食物名称（不包含特殊字符）
    foodName(val) {
        if (!val || !val.trim()) return '食物名称不能为空';
        if (val.length > 100) return '名称不能超过100字';
        if (/[<>\"\'\\]/.test(val)) return '名称包含非法字符';
        return null;
    },

    // 营养素值（>=0）
    nutrient(val, fieldName) {
        const n = parseFloat(val);
        if (isNaN(n)) return fieldName + '必须是数字';
        if (n < 0) return fieldName + '不能为负数';
        if (n > 99999) return fieldName + '数值过大';
        return null;
    },

    // 批量验证
    check(rules) {
        for (const r of rules) {
            const err = r.fn(r.val, r.name);
            if (err) return err;
        }
        return null;
    },

    // 显示错误
    show(err) {
        if (err && typeof showToast === 'function') showToast('⚠️ ' + err);
    }
};

// 常用验证规则集
V.RULES = {
    foodRecord: function(data) {
        return V.check([
            {fn: V.notEmpty, val: data.foodName, name: '食物名称'},
            {fn: V.range, val: data.amount, name: '食用量', min: 1, max: 5000},
            {fn: V.notEmpty, val: data.mealType, name: '餐次'},
            {fn: V.dateFormat, val: data.date, name: '日期'},
        ]);
    },
    profile: function(data) {
        return V.check([
            {fn: V.range, val: data.age, name: '年龄', min: 1, max: 120},
            {fn: V.range, val: data.height, name: '身高', min: 50, max: 300},
            {fn: V.range, val: data.weight, name: '体重', min: 20, max: 300},
        ]);
    },
    importFood: function(data) {
        return V.check([
            {fn: V.foodName, val: data.name, name: '名称'},
            {fn: V.nutrient, val: data.energyKCal, name: '热量'},
            {fn: V.nutrient, val: data.protein, name: '蛋白质'},
            {fn: V.nutrient, val: data.fat, name: '脂肪'},
            {fn: V.nutrient, val: data.CHO, name: '碳水'},
        ]);
    }
};
