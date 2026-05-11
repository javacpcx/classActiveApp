// ===== 課程操作（右側課程列表） =====

// 右側列表的資料結構（課表）：[{ id, period, category, subCategory, description, time, note }]
let courses = [];

// 與維護端同步的大類/小類資料（類別庫）
let courseData = { categories: [] };

document.addEventListener("DOMContentLoaded", () => {
  const btn = document.getElementById("toggle-bg");
  // 讀取上次狀態
  if (localStorage.getItem('dark-mode') === '1') {
    document.body.classList.add('dark-mode');
  }
  btn.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    // 記錄狀態
    localStorage.setItem('dark-mode', document.body.classList.contains('dark-mode') ? '1' : '0');
  });
});

// DOM
const categorySelect = document.getElementById('category');
const subCategorySelect = document.getElementById('subCategory');
const descriptionText = document.getElementById('description'); // 顯示用
const timeInput = document.getElementById('time');
const noteInput = document.getElementById('note');

const addCourseBtn = document.getElementById('addCourseBtn');
const loadJsonBtn = document.getElementById('loadJsonBtn');
const saveJsonBtn = document.getElementById('saveJsonBtn');
const printPdfBtn = document.getElementById('printPdfBtn');

const courseList = document.getElementById('courseList');

// --- 編輯模式狀態 ---
let editingIndex = -1; // -1 表示目前不是編輯中

// 在編輯模式下，讓「課程簡介」可編輯：動態插入 textarea
function ensureDescriptionEditor(show, initial) {
  let editor = document.getElementById('descriptionEdit');
  if (show) {
    if (!editor) {
      editor = document.createElement('textarea');
      editor.id = 'descriptionEdit';
      editor.className = 'form-control mt-2';
      editor.rows = 3;
      // 放在原本描述文字的後面
      descriptionText.insertAdjacentElement('afterend', editor);
    }
    descriptionText.style.display = 'none';
    editor.style.display = '';
    editor.value = initial ?? (descriptionText.textContent || '');
  } else {
    if (editor) {
      editor.style.display = 'none';
    }
    descriptionText.style.display = '';
  }
}

function setFormMode(isEditing) {
  if (isEditing) {
    addCourseBtn.textContent = '更新課程';
    addCourseBtn.classList.remove('btn-primary');
    addCourseBtn.classList.add('btn-success');
  } else {
    addCourseBtn.textContent = '新增課程';
    addCourseBtn.classList.remove('btn-success');
    addCourseBtn.classList.add('btn-primary');
    editingIndex = -1;
    ensureDescriptionEditor(false);
  }
}

// --- 讀取維護端類別庫（Storage 優先，失敗再讀內建 JSON） ---
function populateCategorySelectsFromData() {
  categorySelect.innerHTML = '<option value="">請選擇大類</option>';
  (courseData.categories || []).forEach((cat, idx) => {
    const op = document.createElement('option');
    op.value = String(idx);
    op.textContent = cat.name;
    categorySelect.appendChild(op);
  });
  subCategorySelect.innerHTML = '<option value="">請選擇小類</option>';
  subCategorySelect.disabled = true;
  descriptionText.textContent = '';
}

chrome.storage.local.get(['courseData'], (res) => {
  if (res.courseData && Array.isArray(res.courseData.categories)) {
    courseData = res.courseData;
    populateCategorySelectsFromData();
  } else {
    fetch(chrome.runtime.getURL('/data/courses.json'))
      .then(r => r.json())
      .then(j => { courseData = j || { categories: [] }; populateCategorySelectsFromData(); })
      .catch(() => { courseData = { categories: [] }; populateCategorySelectsFromData(); });
  }
});

// 維護端更新時自動刷新
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.courseData) {
    const val = changes.courseData.newValue;
    if (val && Array.isArray(val.categories)) {
      courseData = val;
      populateCategorySelectsFromData();
    }
  }
});

// --- 大類/小類選擇 ---
categorySelect.addEventListener('change', () => {
  const i = categorySelect.value;
  if (i === '') {
    subCategorySelect.innerHTML = '<option value="">請選擇小類</option>';
    subCategorySelect.disabled = true;
    descriptionText.textContent = '';
    ensureDescriptionEditor(editingIndex !== -1, '');
    return;
  }
  const cat = courseData.categories[i];
  subCategorySelect.innerHTML = '<option value="">請選擇小類</option>';
  (cat?.subCategories || []).forEach(s => {
    const op = document.createElement('option');
    op.value = s.name;
    op.textContent = s.name;
    subCategorySelect.appendChild(op);
  });
  subCategorySelect.disabled = false;

  // 若有第一個小類，顯示其簡介
  const firstSub = (cat?.subCategories || [])[0];
  const desc = firstSub?.description || '';
  descriptionText.textContent = desc;
  if (editingIndex !== -1) ensureDescriptionEditor(true, desc);
});

subCategorySelect.addEventListener('change', () => {
  const i = categorySelect.value;
  const cat = courseData.categories[i];
  const sub = (cat?.subCategories || []).find(s => s.name === subCategorySelect.value);
  const desc = sub?.description || '';
  descriptionText.textContent = desc;
  if (editingIndex !== -1) ensureDescriptionEditor(true, desc);
});

// --- 渲染課程列表（右側表格） ---
function renderCourseList() {
  courseList.innerHTML = '';
  courses.forEach((c, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${c.category}</td>
      <td>${c.subCategory}</td>
      <td>${c.time}</td>
      <td>${c.note || ''}</td>
      <td>
        <button class="btn btn-sm btn-warning edit-course" data-idx="${idx}">修改</button>
        <button class="btn btn-sm btn-danger delete-course" data-idx="${idx}">刪除</button>
      </td>`;
    courseList.appendChild(tr);
  });

  // 刪除
  courseList.querySelectorAll('.delete-course').forEach(btn => {
    btn.addEventListener('click', e => {
      const i = +e.currentTarget.dataset.idx;
      courses.splice(i, 1);
      renderCourseList();
      // 若刪到正在編輯的那一筆，復位表單
      if (editingIndex === i) {
        setFormMode(false);
        categorySelect.value = '';
        subCategorySelect.innerHTML = '<option value="">請選擇小類</option>';
        subCategorySelect.disabled = true;
        descriptionText.textContent = '';
        timeInput.value = '';
        noteInput.value = '';
      }
    });
  });

  // 修改：把該列載入到左側表單，進入編輯模式
  courseList.querySelectorAll('.edit-course').forEach(btn => {
    btn.addEventListener('click', e => {
      const i = +e.currentTarget.dataset.idx;
      const row = courses[i];
      editingIndex = i;
      setFormMode(true);

      // 設定大類（根據名稱找 index）
      const catIndex = (courseData.categories || []).findIndex(c => c.name === row.category);
      categorySelect.value = catIndex >= 0 ? String(catIndex) : '';
      categorySelect.dispatchEvent(new Event('change'));

      // 設定小類
      subCategorySelect.value = row.subCategory || '';
      subCategorySelect.dispatchEvent(new Event('change'));

      // 課程簡介（可直接覆寫）
      const desc = row.description || descriptionText.textContent || '';
      descriptionText.textContent = desc;
      ensureDescriptionEditor(true, desc);

      // 時間與備註
      timeInput.value = row.time || '';
      noteInput.value = row.note || '';
    });
  });
}

// --- 新增 / 更新 課程 ---
addCourseBtn?.addEventListener('click', () => {
  const catIdx = categorySelect.value;
  const sub = subCategorySelect.value;
  const time = timeInput.value;
  const note = (noteInput?.value ?? '').trim();
  const descEditor = document.getElementById('descriptionEdit');
  // 若有開編輯器就取其值，否則用顯示文字
  const descriptionVal = (descEditor && descEditor.style.display !== 'none')
    ? (descEditor.value || '')
    : (descriptionText.textContent || '');

  if (catIdx === '' || !sub || !time) {
    alert('⚠ 請選擇大類/小類並填時間');
    return;
  }
  const cat = courseData.categories[catIdx];
  const payload = {
    id: crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    category: cat.name,
    subCategory: sub,
    description: descriptionVal || '',
    time,
    note
  };

  if (editingIndex === -1) {
    // 新增
    courses.push(payload);
  } else {
    // 更新
    courses[editingIndex] = { ...courses[editingIndex], ...payload };
    setFormMode(false);
  }

  // 清理輸入（保留大類/小類選擇看你需求；這裡保留）
  // timeInput.value = '';
  // noteInput.value = '';

  renderCourseList();
});

// --- 讀取「課程列表 JSON」（含 description/note） ---
loadJsonBtn?.addEventListener('click', () => {
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.json,application/json';
  picker.style.display = 'none';
  document.body.appendChild(picker);

  picker.addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data)) throw new Error('format');
      courses = data.map((x, i) => ({
        id: x.id ?? `${Date.now()}-${i}`,
        category: x.category ?? '',
        subCategory: x.subCategory ?? '',
        description: x.description ?? '',
        time: x.time ?? '',
        note: x.note ?? ''
      }));
      setFormMode(false);
      renderCourseList();
    } catch (err) {
      console.error('讀取 JSON 失敗：', err);
      alert('讀取的文件格式無效。請選擇符合「課程列表」格式的 JSON 檔。');
    } finally {
      document.body.removeChild(picker);
    }
  });

  picker.click();
});

// --- 儲存「課程列表 JSON」（含 description/note） ---
saveJsonBtn?.addEventListener('click', () => {
  if (!courses.length) { alert('目前沒有課程可儲存'); return; }
  const out = courses.map((c, i) => ({
    period: i + 1,
    category: c.category,
    subCategory: c.subCategory,
    description: c.description || '',
    time: c.time,
    note: c.note || ''
  }));
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'courseList.json'; a.click();
  URL.revokeObjectURL(url);
});

// --- 列印（只列印右側 .print-area，樣式由 /css/print.css 控制） ---
printPdfBtn?.addEventListener('click', () => {
  const rows = document.querySelectorAll('#courseList tr');
  if (!rows.length) {
    alert('目前沒有課程可列印');
    return;
  }
  window.print();
});

// 初始化：確保預設為非編輯狀態 & 清空列表
setFormMode(false);
renderCourseList();
