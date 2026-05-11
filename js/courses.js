// /js/courses.js
// 專責「課程維護」頁的腳本：維護大類/小類/簡介，匯入/匯出 perCourse.json，寫入 Chrome Storage。
// 不操作「課程操作」頁的 DOM（例如 #category/#subCategory/#description），避免和 popup.js 衝突。

(function () {
  document.addEventListener('DOMContentLoaded', function () {
    // 只在維護頁（或維護分頁）存在時執行
    const maintainTable = document.getElementById('maintainCourseList');
    if (!maintainTable) return; // 在非維護頁時直接退出，避免報錯

    const tbody = maintainTable.querySelector('tbody');
    const addNewCourseBtn = document.getElementById('addNewCourse');
    const saveToPerCourseBtn = document.getElementById('saveToPerCourse');
    const clearStorageBtn = document.getElementById('clearStorage');
    const loadPerCourseJsonBtn = document.getElementById('loadPerCourseJson');

    // 檔案輸入（維護分頁用 maintainFileInput；獨立頁面 maintain.html 用 fileInput）
    const fileInput = document.getElementById('maintainFileInput') || document.getElementById('fileInput');

    // 維護資料模型：只含大類/小類/簡介（無備註）
    let data = { categories: [] };

    // ---------- 初始化：Storage 優先，否則讀內建 /data/courses.json ----------
    function initializeCourses() {
      chrome.storage.local.get(['courseData'], (result) => {
        if (result.courseData) {
          data = result.courseData;
          if (!data || !Array.isArray(data.categories)) data = { categories: [] };
          renderCourses();
        } else {
          loadCoursesFromJson();
        }
      });
    }

    function loadCoursesFromJson() {
      fetch(chrome.runtime.getURL('/data/courses.json'))
        .then((res) => res.json())
        .then((json) => {
          data = (json && Array.isArray(json.categories)) ? json : { categories: [] };
          chrome.storage.local.set({ courseData: data }, () => {
            console.log('[maintain] 已從 /data/courses.json 載入並寫入 Storage');
            renderCourses();
          });
        })
        .catch((err) => console.error('[maintain] 無法讀取 /data/courses.json：', err));
    }

    // ---------- 渲染維護表格 ----------
    function renderCourses() {
      tbody.innerHTML = '';
      (data.categories || []).forEach((category, catIndex) => {
        (category.subCategories || []).forEach((sub, subIndex) => {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${category.name}</td>
            <td>${sub.name}</td>
            <td>${sub.description || ''}</td>
            <td>
              <button class="btn btn-warning btn-sm edit-btn" data-cat="${catIndex}" data-sub="${subIndex}">修改</button>
              <button class="btn btn-danger btn-sm delete-btn" data-cat="${catIndex}" data-sub="${subIndex}">刪除</button>
            </td>
          `;
          tbody.appendChild(tr);
        });
      });

      // 綁定修改/刪除
      tbody.querySelectorAll('.edit-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const catIndex = +btn.getAttribute('data-cat');
          const subIndex = +btn.getAttribute('data-sub');
          editCourse(catIndex, subIndex);
        });
      });

      tbody.querySelectorAll('.delete-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const catIndex = +btn.getAttribute('data-cat');
          const subIndex = +btn.getAttribute('data-sub');
          deleteCourse(catIndex, subIndex);
        });
      });
    }

    // ---------- 新增/修改/刪除 ----------
    addNewCourseBtn?.addEventListener('click', () => {
      const category = prompt('輸入大類名稱:');
      const subCategory = prompt('輸入小類名稱:');
      const description = prompt('輸入課程簡介:');
      if (!category || !subCategory || !description) return;

      if (!Array.isArray(data.categories)) data.categories = [];
      const idx = data.categories.findIndex((c) => c.name === category);
      if (idx === -1) {
        data.categories.push({
          name: category,
          subCategories: [{ name: subCategory, description }],
        });
      } else {
        data.categories[idx].subCategories = data.categories[idx].subCategories || [];
        data.categories[idx].subCategories.push({ name: subCategory, description });
      }
      updateStorage();
      renderCourses();
    });

    function editCourse(catIndex, subIndex) {
      const cat = data.categories[catIndex];
      const sub = cat.subCategories[subIndex];
      const newCategory = prompt('修改大類名稱:', cat.name);
      const newSubCategory = prompt('修改小類名稱:', sub.name);
      const newDescription = prompt('修改課程簡介:', sub.description || '');
      if (!newCategory || !newSubCategory || !newDescription) return;

      // 若改了大類名稱，直接覆蓋
      cat.name = newCategory;
      // 覆蓋子課程（名稱/簡介）
      cat.subCategories[subIndex] = { name: newSubCategory, description: newDescription };

      updateStorage();
      renderCourses();
    }

    function deleteCourse(catIndex, subIndex) {
      if (!confirm('確定要刪除此課程嗎？')) return;
      data.categories[catIndex].subCategories.splice(subIndex, 1);
      if (data.categories[catIndex].subCategories.length === 0) {
        data.categories.splice(catIndex, 1); // 刪除空的大類
      }
      updateStorage();
      renderCourses();
    }

    function updateStorage() {
      chrome.storage.local.set({ courseData: data }, () => {
        console.log('[maintain] 已更新到 Chrome Storage');
      });
    }

    // ---------- 匯入/匯出 perCourse.json ----------
    // 匯入（讀取檔案）
    if (fileInput) {
      fileInput.addEventListener('change', (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const jsonData = JSON.parse(e.target.result);
            if (!jsonData || !Array.isArray(jsonData.categories)) {
              alert('讀取的文件格式無效。請選擇正確的 JSON 文件。');
              return;
            }
            data = jsonData;
            chrome.storage.local.set({ courseData: data }, () => {
              console.log('[maintain] 已讀取 perCourse.json 並寫入 Storage');
              renderCourses();
            });
          } catch (err) {
            console.error('[maintain] 無法解析 perCourse.json：', err);
            alert('讀取的文件格式無效。請選擇正確的 JSON 文件。');
          }
        };
        reader.readAsText(file);
      });
    }

    // 觸發檔案選擇器
    loadPerCourseJsonBtn?.addEventListener('click', () => {
      if (fileInput) {
        fileInput.value = ''; // 重置，避免同檔不觸發 change
        fileInput.click();
      } else {
        alert('找不到檔案選擇器，請確認 HTML 是否有 maintainFileInput 或 fileInput');
      }
    });

    // 匯出（儲存為 perCourse.json）
    saveToPerCourseBtn?.addEventListener('click', () => {
      chrome.storage.local.get(['courseData'], (result) => {
        const payload = result.courseData && Array.isArray(result.courseData.categories)
          ? result.courseData
          : data;
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'perCourse.json';
        a.click();
        URL.revokeObjectURL(url);
        console.log('[maintain] 已匯出 perCourse.json');
      });
    });

    // 清空 Storage
    clearStorageBtn?.addEventListener('click', () => {
      chrome.storage.local.remove('courseData', () => {
        console.log('[maintain] 已清除 Storage');
        data = { categories: [] };
        renderCourses();
      });
    });

    // 啟動
    initializeCourses();
  });
})();
