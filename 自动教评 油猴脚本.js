// ==UserScript==
// @name         学习通自动评教（南华大学）
// @version      2.1
// @description  自动填写并提交评教问卷
// @author       Neeco
// @match        https://newes.chaoxing.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // ========== 配置区域 ==========
    const CONFIG = {
        buttonId: 'pj-assistant-btn',
        buttonPosition: {
            right: '20px',
            bottom: '100px'  // 距离底部 100px
        }
    };

    // ========== 核心函数：你的自动化逻 ==========
    async function main() {
        console.log('%c[评教助手] 自定义函数被触发！', 'color: #ff6b6b; font-weight: bold; font-size: 14px;');

        // 🔥 在这里写你的自动化逻辑 🔥
        // 例如：
        // 1. 查找评教表单
        // 2. 自动选择选项
        // 3. 提交表单

        // 示例代码（占位）：
        if (!intoSonPage()) {
            answerAndSubmit();
        }
        
    }

    function intoSonPage() {
        console.log('%c[评教助手] 开始查找未评课程...', 'color: #667eea; font-weight: bold;');

        // 1. 定位 tbody (使用你提供的选择器)
        // ⚠️ 注意：is-scrolling-none 可能会变，如果找不到试试去掉这个类
        const tbodySelector = "#realApp > div.d_details_layout > main > div.d_details_content > div.d_elTable_box > div > div.el-table__body-wrapper.is-scrolling-none > table > tbody";
        const tbody = document.querySelector(tbodySelector);

        // 2. 容错处理：如果带动态类的选择器失效，尝试更通用的选择器
        if (!tbody) {
            console.warn('[评教助手] 精确选择器失效，尝试备用选择器...');
            const fallbackTbody = document.querySelector("#realApp tbody");
            if (!fallbackTbody) {
                console.error('[评教助手] 错误：完全找不到表格主体！');
                return false;
            }
            // 使用备用 tbody
            return scanRows(fallbackTbody);
        }

        // 3. 使用找到的 tbody 扫描行
        return scanRows(tbody);
    }

    function scanRows(tbodyElement) {
    // ========== 辅助函数：扫描行逻辑 ==========
        // 获取所有数据行
        const rows = tbodyElement.querySelectorAll('tr.el-table__row');
        
        if (rows.length === 0) {
            console.warn('[评教助手] 表格行为空');
            return false;
        }

        // 遍历每一行
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            
            // 查找状态标签 (i.d_submit_tag)
            const statusTag = row.querySelector('i.d_submit_tag');
            
            // 判断是否为"未评"
            if (statusTag && statusTag.textContent.trim() === '未评') {
                console.log(`[评教助手] ✅ 找到第 ${i + 1} 行是未评状态`);
                
                // 查找该行的评价按钮
                // 未评行通常只有一个按钮，就是"评价"
                const evalBtn = row.querySelector('a.d_button_text');
                
                if (evalBtn && evalBtn.textContent.trim() === '评价') {
                    console.log('%c[评教助手] 点击评价按钮！', 'color: green; font-weight: bold;');
                    evalBtn.click();
                    return true; // 成功点击
                } else {
                    console.warn('[评教助手] 按钮异常，跳过此行');
                }
            }
        }

        console.log('[评教助手] 未找到未评课程');
        return false; // 没找到
    }
    
    async function answerAndSubmit(fillTextParam) { // 每个教评页面答题的核心逻辑
        // 1. 定位根节点
        const rootSelector = "#formId > div.wrap950";
        await waitForElement(rootSelector,5000).catch(err => {
        });
        const root = document.querySelector(rootSelector);

        if (!root) {
            console.error('%c[评教助手] 错误：未找到表单根节点', 'color: red;');
            return false;
        }

        // 2. 处理文本参数
        const fillText = (fillTextParam === 'None' || !fillTextParam) ? '无' : fillTextParam;

        // 3. 获取所有题目模块
        const questions = root.querySelectorAll('.testBox.groupTarget');
        console.log(`[评教助手] 检测到 ${questions.length} 道题目，开始极速填写...`);

        // 4. 遍历处理（同步执行，无延时）
        questions.forEach((q, index) => {
            const qIndex = index + 1;
            
            // --- 处理单选题 ---
            const radios = q.querySelectorAll('input[type="radio"]');
            if (radios.length > 0) {
                // 寻找"优"选项
                let targetRadio = null;
                for (let radio of radios) {
                    // 优先匹配 score="10.0"，其次匹配 value 以 "1_" 开头
                    if (radio.getAttribute('score') === '10.0' || radio.value.startsWith('1_')) {
                        targetRadio = radio;
                        break;
                    }
                }

                if (targetRadio && !targetRadio.checked) {
                    // 直接点击，触发 onclick 事件
                    targetRadio.click(); 
                    // console.log(`[第 ${qIndex} 题] 已选优`);
                }
            }

            // --- 处理填空题 ---
            const textInput = q.querySelector('input[type="text"]');
            if (textInput) {
                if (textInput.value !== fillText) {
                    // 设置值
                    textInput.value = fillText;
                    
                    // 触发事件链（确保页面监听到变化）
                    const events = ['input', 'keyup', 'change'];
                    events.forEach(evtType => {
                        textInput.dispatchEvent(new Event(evtType, { bubbles: true }));
                    });
                    // console.log(`[第 ${qIndex} 题] 已填写`);
                }
            }
        });

        // 5. 提交表单
        const submitBtn = root.querySelector('div.botBtnBox > a.save');
        if (submitBtn) {
            submitBtn.click();
        } else {
            console.error('%c[评教助手] 错误：未找到提交按钮', 'color: red;');
        }

        // 6. 如果有二次确认，直接确认
        setTimeout(() => {
            const _2ndConfirm = document.querySelector("#layui-layer100001 > div.layui-layer-btn.layui-layer-btn- > a.layui-layer-btn0")
            if (_2ndConfirm) {
                _2ndConfirm.click();
                console.log('%c[评教助手] 已自动点击二次确认', 'color: #4ecdc4;');
            }else console.log("没发现二次确认");
        }, 1000); // 等待可能的弹窗出现

        return true;

    }

    function waitForElement(selector, timeout = 5000) {
        return new Promise((resolve, reject) => {
            // 1. 先检查是否已存在
            const el = document.querySelector(selector);
            if (el) {
                resolve(el);
                return;
            }

            // 2. 创建观察者
            const observer = new MutationObserver((mutations, obs) => {
                const target = document.querySelector(selector);
                if (target) {
                    obs.disconnect();
                    resolve(target);
                }
            });

            // 3. 开始观察
            observer.observe(document.body, {
                childList: true,
                subtree: true
            });

            // 4. 超时处理
            setTimeout(() => {
                observer.disconnect();
                reject(new Error(`等待 ${selector} 超时`));
            }, timeout);
        });
    }

    // ========== 创建浮动按钮 ==========
    function createFloatingButton() {
        // 检查是否已存在
        if (document.getElementById(CONFIG.buttonId)) {
            console.log('[评教助手] 按钮已存在，跳过创建');
            return;
        }

        // 创建按钮元素
        const btn = document.createElement('div');
        btn.id = CONFIG.buttonId;
        btn.className = 'pj-assistant-button';

        // 按钮图标（使用 SVG）
        btn.innerHTML = `
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" 
                      fill="white" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span class="pj-btn-tooltip">评教助手</span>
        `;

        // 添加点击事件
        btn.addEventListener('click', (e) => {
            e.stopPropagation();  // 阻止事件冒泡
            console.log('[评教助手] 按钮被点击');
            main();  // 调用你的函数
        });

        // 注入样式
        injectStyles();

        // 添加到页面
        document.body.appendChild(btn);

        console.log('%c[评教助手] 浮动按钮已创建', 'color: #4ecdc4; font-weight: bold;');
    }

    // ========== 注入 CSS 样式 ==========
    function injectStyles() {
        // 避免重复注入
        if (document.getElementById('pj-assistant-styles')) {
            return;
        }

        const style = document.createElement('style');
        style.id = 'pj-assistant-styles';
        style.textContent = `
            /* 浮动按钮主体 */
            .pj-assistant-button {
                position: fixed;
                right: ${CONFIG.buttonPosition.right};
                bottom: ${CONFIG.buttonPosition.bottom};
                width: 60px;
                height: 60px;
                border-radius: 50%;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                box-shadow: 0 8px 20px rgba(102, 126, 234, 0.4);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                z-index: 999999;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                user-select: none;
                -webkit-tap-highlight-color: transparent;
            }

            /* 悬停效果 */
            .pj-assistant-button:hover {
                transform: translateY(-5px) scale(1.05);
                box-shadow: 0 12px 30px rgba(102, 126, 234, 0.6);
            }

            /* 点击效果 */
            .pj-assistant-button:active {
                transform: translateY(-2px) scale(0.98);
                box-shadow: 0 6px 15px rgba(102, 126, 234, 0.4);
            }

            /* SVG 图标 */
            .pj-assistant-button svg {
                width: 28px;
                height: 28px;
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
                transition: transform 0.3s ease;
            }

            .pj-assistant-button:hover svg {
                transform: rotate(15deg) scale(1.1);
            }

            /* 工具提示 */
            .pj-btn-tooltip {
                position: absolute;
                right: 70px;
                background: rgba(0, 0, 0, 0.8);
                color: white;
                padding: 6px 12px;
                border-radius: 6px;
                font-size: 13px;
                font-weight: 500;
                white-space: nowrap;
                opacity: 0;
                visibility: hidden;
                transition: all 0.3s ease;
                transform: translateX(10px);
                pointer-events: none;
            }

            /* 工具提示箭头 */
            .pj-btn-tooltip::after {
                content: '';
                position: absolute;
                right: -6px;
                top: 50%;
                transform: translateY(-50%);
                border: 6px solid transparent;
                border-left-color: rgba(0, 0, 0, 0.8);
            }

            .pj-assistant-button:hover .pj-btn-tooltip {
                opacity: 1;
                visibility: visible;
                transform: translateX(0);
            }

            /* 脉冲动画（吸引注意力） */
            @keyframes pj-pulse {
                0% {
                    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0.7);
                }
                50% {
                    box-shadow: 0 0 0 15px rgba(102, 126, 234, 0);
                }
                100% {
                    box-shadow: 0 0 0 0 rgba(102, 126, 234, 0);
                }
            }

            /* 初次显示时的脉冲效果 */
            .pj-assistant-button.pj-pulse {
                animation: pj-pulse 2s infinite;
            }

            /* 响应式：小屏幕调整位置 */
            @media (max-width: 768px) {
                .pj-assistant-button {
                    right: 15px;
                    bottom: 80px;
                    width: 50px;
                    height: 50px;
                }

                .pj-assistant-button svg {
                    width: 24px;
                    height: 24px;
                }

                .pj-btn-tooltip {
                    display: none;  /* 小屏幕隐藏提示 */
                }
            }
        `;

        document.head.appendChild(style);
    }

    // ========== 初始化 ==========
    function init() {
        console.log('%c[评教助手] 脚本启动', 'color: #667eea; font-weight: bold; font-size: 14px;');

        // 等待 body 存在
        if (document.body) {
            createFloatingButton();

            // 添加脉冲效果（3秒后移除）
            const btn = document.getElementById(CONFIG.buttonId);
            if (btn) {
                btn.classList.add('pj-pulse');
                setTimeout(() => {
                    btn.classList.remove('pj-pulse');
                }, 3000);
            }
        } else {
            // 如果 body 还不存在，等待 DOM 加载
            document.addEventListener('DOMContentLoaded', () => {
                createFloatingButton();
            });
        }
        answerAndSubmit();
    }

    // 执行初始化
    init();

})();