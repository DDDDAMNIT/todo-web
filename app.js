/**
 * 待办事项应用 - 主逻辑文件
 * 遵循测试先行原则，包含自动化测试功能
 */

// ==================== 数据存储 ====================
const STORAGE_KEY = 'todo_app_data';

// 应用状态
let appState = {
    tasks: [],
    currentFilter: 'all'
};

// 编辑状态
let editingTaskId = null;

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    renderTasks();
    updateStats();
    renderFilterTags();
    setupEventListeners();
    console.log('✅ 应用初始化完成');
});

// ==================== 核心功能函数 ====================

/**
 * 添加新任务
 * @param {string} text - 任务内容
 * @param {string} tag - 标签
 * @returns {object|null} 创建的任务对象或null
 */
function addTask(text, tag = '') {
    if (!text || text.trim() === '') {
        return null;
    }

    const task = {
        id: Date.now(),
        text: text.trim(),
        completed: false,
        tags: tag ? [tag.trim()] : [],
        createdAt: new Date().toISOString()
    };

    appState.tasks.unshift(task);
    saveToStorage();
    renderTasks();
    updateStats();
    renderFilterTags();

    return task;
}

/**
 * 切换任务完成状态
 * @param {number} taskId - 任务ID
 * @returns {boolean} 操作是否成功
 */
function toggleTaskComplete(taskId) {
    const task = appState.tasks.find(t => t.id === taskId);
    if (!task) return false;

    task.completed = !task.completed;
    saveToStorage();
    renderTasks();
    updateStats();

    return true;
}

/**
 * 删除任务
 * @param {number} taskId - 任务ID
 * @returns {boolean} 操作是否成功
 */
function deleteTask(taskId) {
    const index = appState.tasks.findIndex(t => t.id === taskId);
    if (index === -1) return false;

    appState.tasks.splice(index, 1);
    saveToStorage();
    renderTasks();
    updateStats();
    renderFilterTags();

    return true;
}

/**
 * 清空所有已完成的任务
 * @returns {number} 被删除的任务数量
 */
function clearCompletedTasks() {
    const completedTasks = appState.tasks.filter(t => t.completed);
    const count = completedTasks.length;
    
    if (count === 0) {
        return 0;
    }
    
    appState.tasks = appState.tasks.filter(t => !t.completed);
    saveToStorage();
    renderTasks();
    updateStats();
    renderFilterTags();
    
    return count;
}

/**
 * 编辑任务
 * @param {number} taskId - 任务ID
 * @param {string} newText - 新内容
 * @param {string} newTag - 新标签
 * @returns {boolean} 操作是否成功
 */
function editTask(taskId, newText, newTag = '') {
    const task = appState.tasks.find(t => t.id === taskId);
    if (!task) return false;

    if (!newText || newText.trim() === '') {
        return false;
    }

    task.text = newText.trim();
    if (newTag && newTag.trim() !== '') {
        task.tags = [newTag.trim()];
    } else {
        task.tags = [];
    }

    saveToStorage();
    renderTasks();

    return true;
}

/**
 * 筛选任务
 * @param {string} tag - 标签名称，'all'表示全部
 */
function filterTasks(tag) {
    appState.currentFilter = tag;
    renderTasks();
    updateFilterButtons();
}

/**
 * 获取筛选后的任务列表
 * @returns {array} 筛选后的任务数组
 */
function getFilteredTasks() {
    if (appState.currentFilter === 'all') {
        return appState.tasks;
    }
    return appState.tasks.filter(task => 
        task.tags && task.tags.includes(appState.currentFilter)
    );
}

// ==================== 渲染函数 ====================

/**
 * 渲染任务列表
 */
function renderTasks() {
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const filteredTasks = getFilteredTasks();

    taskList.innerHTML = '';

    if (filteredTasks.length === 0) {
        emptyState.classList.add('show');
    } else {
        emptyState.classList.remove('show');

        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;

            const tagsHtml = task.tags && task.tags.length > 0 
                ? task.tags.map(tag => `<span class="task-tag">${escapeHtml(tag)}</span>`).join('')
                : '';

            li.innerHTML = `
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                    onchange="handleToggleComplete(${task.id})"
                >
                <div class="task-content">
                    <span class="task-text">${escapeHtml(task.text)}</span>
                    <div class="task-tags">${tagsHtml}</div>
                </div>
                <div class="task-actions">
                    <button class="btn btn-edit" onclick="openEditModal(${task.id})">编辑</button>
                    <button class="btn btn-danger" onclick="handleDeleteTask(${task.id})">删除</button>
                </div>
            `;

            taskList.appendChild(li);
        });
    }
}

/**
 * 更新统计数据
 */
function updateStats() {
    const pendingCount = appState.tasks.filter(t => !t.completed).length;
    const completedCount = appState.tasks.filter(t => t.completed).length;

    document.getElementById('pending-count').textContent = pendingCount;
    document.getElementById('completed-count').textContent = completedCount;
    
    // 控制清空按钮的显示
    const clearBtn = document.getElementById('clear-completed-btn');
    if (clearBtn) {
        if (completedCount > 0) {
            clearBtn.classList.add('show');
        } else {
            clearBtn.classList.remove('show');
        }
    }

}

/**
 * 渲染筛选标签
 */
function renderFilterTags() {
    const allTags = new Set();
    appState.tasks.forEach(task => {
        if (task.tags) {
            task.tags.forEach(tag => allTags.add(tag));
        }
    });

    const filterContainer = document.getElementById('filter-tags');
    let html = `<button class="filter-tag ${appState.currentFilter === 'all' ? 'active' : ''}" data-tag="all">全部</button>`;
    
    allTags.forEach(tag => {
        html += `<button class="filter-tag ${appState.currentFilter === tag ? 'active' : ''}" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
    });

    filterContainer.innerHTML = html;

    // 重新绑定点击事件
    filterContainer.querySelectorAll('.filter-tag').forEach(btn => {
        btn.addEventListener('click', () => {
            filterTasks(btn.dataset.tag);
        });
    });
}

/**
 * 更新筛选按钮状态
 */
function updateFilterButtons() {
    document.querySelectorAll('.filter-tag').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tag === appState.currentFilter);
    });
}

// ==================== 事件处理函数 ====================

function handleToggleComplete(taskId) {
    toggleTaskComplete(taskId);
}

function handleDeleteTask(taskId) {
    if (confirm('确定要删除这个任务吗？')) {
        deleteTask(taskId);
    }
}

function openEditModal(taskId) {
    const task = appState.tasks.find(t => t.id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    document.getElementById('edit-task-input').value = task.text;
    document.getElementById('edit-tag-input').value = task.tags && task.tags[0] ? task.tags[0] : '';
    document.getElementById('edit-modal').classList.add('show');
    document.getElementById('edit-task-input').focus();
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.remove('show');
    editingTaskId = null;
}

function saveEdit() {
    if (!editingTaskId) return;

    const newText = document.getElementById('edit-task-input').value;
    const newTag = document.getElementById('edit-tag-input').value;

    if (editTask(editingTaskId, newText, newTag)) {
        closeEditModal();
        updateStats();
        renderFilterTags();
    } else {
        alert('任务内容不能为空！');
    }
}

// ==================== 事件监听器设置 ====================

function setupEventListeners() {
    // 添加任务
    const addBtn = document.getElementById('add-btn');
    const taskInput = document.getElementById('task-input');
    const tagInput = document.getElementById('tag-input');

    addBtn.addEventListener('click', () => {
        const text = taskInput.value;
        const tag = tagInput.value;
        if (addTask(text, tag)) {
            taskInput.value = '';
            tagInput.value = '';
            taskInput.focus();
        } else {
            alert('请输入任务内容！');
            taskInput.focus();
        }
    });

    // 回车添加任务
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addBtn.click();
        }
    });

    tagInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addBtn.click();
        }
    });

    // 编辑模态框
    document.getElementById('cancel-edit').addEventListener('click', closeEditModal);
    document.getElementById('save-edit').addEventListener('click', saveEdit);

    document.getElementById('edit-modal').addEventListener('click', (e) => {
        if (e.target.id === 'edit-modal') {
            closeEditModal();
        }
    });

    // ESC 取消编辑
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editingTaskId) {
            closeEditModal();
        }
    });

    // 编辑输入框回车保存
    document.getElementById('edit-task-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveEdit();
        }
    });

    // 清空已完成任务按钮
    const clearBtn = document.getElementById('clear-completed-btn');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            const count = clearCompletedTasks();
            if (count > 0) {
                console.log(`✅ 已清空 ${count} 个已完成任务`);
            } else {
                alert('没有已完成的任务可以清空！');
            }
        });
    }
}

// ==================== 本地存储 ====================

function saveToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.tasks));
    } catch (e) {
        console.error('保存数据失败:', e);
    }
}

function loadFromStorage() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        if (data) {
            appState.tasks = JSON.parse(data);
        }
    } catch (e) {
        console.error('加载数据失败:', e);
        appState.tasks = [];
    }
}

// ==================== 工具函数 ====================

/**
 * HTML 转义，防止 XSS
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== 自动化测试功能 ====================

const testResults = [];

function logTestResult(name, passed, message = '') {
    const result = { name, passed, message };
    testResults.push(result);
    console.log(`[${passed ? '✅ PASS' : '❌ FAIL'}] ${name}${message ? ' - ' + message : ''}`);
    return passed;
}

/**
 * 测试：添加任务
 */
function testAddTask() {
    const initialCount = appState.tasks.length;
    const testText = '测试任务-' + Date.now();  // 先保存文本
    const testTag = '测试标签';
    const testTask = addTask(testText, testTag);
    const newCount = appState.tasks.length;

    let passed = true;
    let message = '';

    if (newCount !== initialCount + 1) {
        passed = false;
        message = '任务数量未增加';
    } else if (!testTask) {
        passed = false;
        message = '返回值为 null';
    } else if (testTask.text !== testText) {  // 使用保存的文本比较
        passed = false;
        message = `任务内容不匹配：期望"${testText}"，实际"${testTask.text}"`;
    } else if (!testTask.tags || !testTask.tags.includes(testTag)) {
        passed = false;
        message = '标签未正确保存';
    }

    // 清理测试数据
    if (testTask) {
        deleteTask(testTask.id);
    }

    return logTestResult('testAddTask', passed, message);
}

/**
 * 测试：切换完成状态
 */
function testToggleComplete() {
    const testTask = addTask('测试切换任务-' + Date.now());
    if (!testTask) {
        return logTestResult('testToggleComplete', false, '创建任务失败');
    }

    const initialStatus = testTask.completed;
    toggleTaskComplete(testTask.id);
    const task = appState.tasks.find(t => t.id === testTask.id);
    const newStatus = task ? task.completed : null;

    let passed = true;
    let message = '';

    if (newStatus === initialStatus) {
        passed = false;
        message = '完成状态未改变';
    }

    // 再次切换回来
    toggleTaskComplete(testTask.id);

    // 清理
    deleteTask(testTask.id);

    return logTestResult('testToggleComplete', passed, message);
}

/**
 * 测试：删除任务
 */
function testDeleteTask() {
    const testTask = addTask('测试删除任务-' + Date.now());
    if (!testTask) {
        return logTestResult('testDeleteTask', false, '创建任务失败');
    }

    const initialCount = appState.tasks.length;
    const result = deleteTask(testTask.id);
    const newCount = appState.tasks.length;
    const taskExists = appState.tasks.find(t => t.id === testTask.id);

    let passed = true;
    let message = '';

    if (!result) {
        passed = false;
        message = '删除返回false';
    } else if (newCount !== initialCount - 1) {
        passed = false;
        message = '任务数量未减少';
    } else if (taskExists) {
        passed = false;
        message = '任务仍然存在';
    }

    return logTestResult('testDeleteTask', passed, message);
}

/**
 * 测试：编辑任务
 */
function testEditTask() {
    const testTask = addTask('原始任务-' + Date.now(), '原始标签');
    if (!testTask) {
        return logTestResult('testEditTask', false, '创建任务失败');
    }

    const newText = '编辑后的任务';
    const newTag = '新标签';
    const result = editTask(testTask.id, newText, newTag);
    const task = appState.tasks.find(t => t.id === testTask.id);

    let passed = true;
    let message = '';

    if (!result) {
        passed = false;
        message = '编辑返回false';
    } else if (task.text !== newText) {
        passed = false;
        message = '任务内容未更新';
    } else if (!task.tags || !task.tags.includes(newTag)) {
        passed = false;
        message = '标签未更新';
    }

    // 清理
    deleteTask(testTask.id);

    return logTestResult('testEditTask', passed, message);
}

/**
 * 测试：本地存储
 */
function testLocalStorage() {
    const testTask = addTask('存储测试任务-' + Date.now());
    if (!testTask) {
        return logTestResult('testLocalStorage', false, '创建任务失败');
    }

    // 模拟刷新：重新加载
    const storedData = localStorage.getItem(STORAGE_KEY);
    let passed = true;
    let message = '';

    if (!storedData) {
        passed = false;
        message = '本地存储为空';
    } else {
        try {
            const parsed = JSON.parse(storedData);
            const found = parsed.find(t => t.id === testTask.id);
            if (!found) {
                passed = false;
                message = '存储中找不到任务';
            }
        } catch (e) {
            passed = false;
            message = 'JSON解析失败';
        }
    }

    // 清理
    deleteTask(testTask.id);

    return logTestResult('testLocalStorage', passed, message);
}

/**
 * 测试：标签筛选
 */
function testTagFilter() {
    const testTask1 = addTask('任务 1-' + Date.now(), '标签 A');
    const testTask2 = addTask('任务 2-' + Date.now(), '标签 B');
    const testTask3 = addTask('任务 3-' + Date.now(), '');

    if (!testTask1 || !testTask2 || !testTask3) {
        return logTestResult('testTagFilter', false, '创建任务失败');
    }

    // 筛选标签 A
    filterTasks('标签 A');
    const filteredA = getFilteredTasks();
    const passedA = filteredA.length === 1 && filteredA[0].id === testTask1.id;

    // 筛选全部
    filterTasks('all');
    const filteredAll = getFilteredTasks();
    const passedAll = filteredAll.length === 3;

    let passed = passedA && passedAll;
    let message = '';

    if (!passedA) {
        message = '标签筛选不正确';
    } else if (!passedAll) {
        message = '全部筛选不正确';
    }

    // 清理
    deleteTask(testTask1.id);
    deleteTask(testTask2.id);
    deleteTask(testTask3.id);
    filterTasks('all');

    return logTestResult('testTagFilter', passed, message);
}

/**
 * 测试：空任务添加
 */
function testEmptyTask() {
    const initialCount = appState.tasks.length;
    const result1 = addTask('');
    const result2 = addTask('   ');
    const newCount = appState.tasks.length;

    const passed = result1 === null && result2 === null && newCount === initialCount;
    return logTestResult('testEmptyTask', passed, result1 !== null ? '空字符串未拒绝' : '');
}

/**
 * 测试：清空已完成任务
 */
function testClearCompleted() {
    const task1 = addTask('任务1-' + Date.now());
    const task2 = addTask('任务2-' + Date.now());
    
    if (!task1 || !task2) {
        return logTestResult('testClearCompleted', false, '创建任务失败');
    }
    
    // 标记第一个任务为完成
    toggleTaskComplete(task1.id);
    
    const initialCount = appState.tasks.length;
    const clearedCount = clearCompletedTasks();
    const newCount = appState.tasks.length;
    
    let passed = true;
    let message = '';
    
    if (clearedCount !== 1) {
        passed = false;
        message = '清空数量不正确';
    } else if (newCount !== initialCount - 1) {
        passed = false;
        message = '任务数量未减少';
    } else if (appState.tasks.find(t => t.id === task1.id)) {
        passed = false;
        message = '已完成任务未被删除';
    }
    
    // 清理
    if (appState.tasks.find(t => t.id === task2.id)) {
        deleteTask(task2.id);
    }
    
    return logTestResult('testClearCompleted', passed, message);
}

/**
 * 运行全部测试
 */
function runAllTests() {
    testResults.length = 0;
    console.log('\n🧪 开始运行自动化测试...\n');

    const tests = [
        testAddTask,
        testToggleComplete,
        testDeleteTask,
        testEditTask,
        testLocalStorage,
        testTagFilter,
        testEmptyTask,
        testClearCompleted
    ];

    let passedCount = 0;
    tests.forEach(test => {
        if (test()) passedCount++;
    });

    console.log(`\n📊 测试结果：${passedCount}/${tests.length} 通过\n`);

    // 显示在页面上
    displayTestResults();

    return { total: tests.length, passed: passedCount };
}

/**
 * 显示测试结果到页面
 */
function displayTestResults() {
    const resultsContainer = document.getElementById('test-results');
    resultsContainer.innerHTML = '';

    testResults.forEach(result => {
        const div = document.createElement('div');
        div.className = `test-result ${result.passed ? 'pass' : 'fail'}`;
        div.textContent = `${result.passed ? '✅' : '❌'} ${result.name}${result.message ? ' - ' + result.message : ''}`;
        resultsContainer.appendChild(div);
    });
}

// 暴露给全局作用域供HTML调用
window.runAllTests = runAllTests;
window.handleToggleComplete = handleToggleComplete;
window.handleDeleteTask = handleDeleteTask;
window.openEditModal = openEditModal;