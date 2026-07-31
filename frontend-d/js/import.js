/**
 * import.js — CSV 批量导入 / 导出
 */

const IMPORT_FIELDS = [
    'name','category','data_source','edible','water',
    'energyKCal','energyKJ','protein','fat','CHO','dietaryFiber',
    'cholesterol','ash','vitaminA','carotene','retinol','thiamin',
    'riboflavin','niacin','vitaminC','vitaminE','calcium','phosphorus',
    'potassium','sodium','magnesium','iron','zinc','selenium','copper','manganese'
];

const REQUIRED_FIELDS = ['name','category','energyKCal','protein','fat','CHO'];

// ==================== CSV 解析 ====================

function parseCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length < 2) return { header: [], rows: [], error: '至少需要表头 + 1行数据' };

    const header = lines[0].split(',').map(h => h.trim());
    const required = ['name','category','energyKCal','protein','fat','CHO'].filter(
        r => !header.includes(r)
    );
    if (required.length > 0) {
        return { header, rows: [], error: '缺少必选列: ' + required.join(', ') };
    }

    const rows = [];
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        if (values.length < header.length) continue;
        const row = {};
        header.forEach((h, j) => { row[h] = values[j] || ''; });
        // Validate required fields
        const missing = REQUIRED_FIELDS.filter(f => !row[f]);
        if (missing.length > 0) { row._error = '缺少: ' + missing.join(','); }
        rows.push(row);
    }
    return { header, rows, error: null };
}

// ==================== 导入 UI ====================

function initImportUI() {
    // 文件选择
    document.getElementById('import-file').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(ev) {
            document.getElementById('import-textarea').value = ev.target.result;
        };
        reader.readAsText(file);
    });

    // 预览按钮
    document.getElementById('btn-preview-import').addEventListener('click', function() {
        const text = document.getElementById('import-textarea').value.trim();
        if (!text) { showToast('⚠️ 请粘贴CSV内容或选择文件'); return; }

        const result = parseCSV(text);
        if (result.error) { showToast('❌ ' + result.error); return; }

        // 预览前5行
        let preview = '<table class="import-table"><tr>';
        result.header.forEach(h => { preview += '<th>' + h + '</th>'; });
        preview += '<th>状态</th></tr>';
        result.rows.slice(0, 5).forEach(r => {
            preview += '<tr>';
            result.header.forEach(h => { preview += '<td>' + (r[h] || '').substring(0, 20) + '</td>'; });
            preview += '<td>' + (r._error ? '❌ ' + r._error : '✅') + '</td>';
            preview += '</tr>';
        });
        preview += '</table>';
        preview += '<p style="font-size:12px;color:var(--text-secondary);margin-top:8px">共 ' + result.rows.length + ' 条数据</p>';

        document.getElementById('import-preview').innerHTML = preview;
        document.getElementById('import-preview').dataset.parsedCount = result.rows.length;
        document.getElementById('import-preview').dataset.parsedData = JSON.stringify(result.rows);
        document.getElementById('btn-do-import').disabled = false;
    });

    // 执行导入
    document.getElementById('btn-do-import').addEventListener('click', async function() {
        const raw = document.getElementById('import-preview').dataset.parsedData;
        if (!raw) { showToast('⚠️ 请先预览数据'); return; }

        const rows = JSON.parse(raw);
        const overwrite = document.getElementById('import-overwrite').checked;

        // 转换为 foods 格式 JSON
        const foods = rows.filter(r => !r._error).map(r => {
            const food = { name: r.name, category: r.category, data_source: r.data_source || 'CUSTOM' };
            IMPORT_FIELDS.forEach(f => {
                if (r[f] !== undefined && r[f] !== '') food[f] = parseFloat(r[f]) || r[f];
            });
            return food;
        });

        if (foods.length === 0) { showToast('⚠️ 没有有效数据可导入'); return; }

        const result = Bridge.bulkImportFoods(JSON.stringify(foods), overwrite);
        if (result) {
            let msg = '✅ 导入完成: 成功' + result.success + '条';
            if (result.skipped > 0) msg += ', 跳过' + result.skipped + '条(重复)';
            if (result.failed > 0) msg += ', 失败' + result.failed + '条';
            showToast(msg);

            // 刷新食物列表
            if (typeof loadFoodsPage === 'function') loadFoodsPage();
            if (typeof loadAddPageFoods === 'function') loadAddPageFoods();
        }
    });
}

// ==================== 导出 ====================

function exportCSV() {
    const csv = Bridge.exportFoodsAsCSV();
    if (!csv) { showToast('❌ 导出失败'); return; }

    // 浏览器下载
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'foods-export.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('✅ 已导出');
}

function exportJSON() {
    const foods = Bridge.getAllFoods();
    if (!foods) { showToast('❌ 导出失败'); return; }
    const blob = new Blob([JSON.stringify(foods, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'foods-export.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('✅ 已导出');
}
