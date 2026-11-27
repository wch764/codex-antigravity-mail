/**
 * Client-side Simplified Chinese (zh-CN) localization + Real Subproject Status / Title / Finish Controls
 * for MCP Agent Mail Web UI (/mail/*).
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'am_ui_lang';
  var HIDE_COMPLETED_KEY = 'am_hide_completed';
  var isTranslating = false;
  var activeObserver = null;
  var cachedSpaces = null;

  var EXACT_TEXT = {
    "Agent Mail": "Agent Mail 科研协作邮箱",
    "Multi-Agent Collaboration Platform": "多智能体科研协作平台",
    "Orchestrate, coordinate, and empower AI agents to collaborate seamlessly": "统筹、协同并赋能双端科研智能体无缝协作",
    "Unified Inbox": "统一收件箱",
    "Unified Inbox — Agent Mail": "统一收件箱 — Agent Mail",
    "Projects": "项目空间",
    "Projects — Agent Mail": "项目列表 — Agent Mail",
    "Your Projects": "你的项目空间",
    "all projects and related-project links": "查看全部项目与跨子课题关联",
    "All Projects": "全部项目",
    "Active Projects": "活跃项目",
    "Total Projects": "项目总数",
    "Total Messages": "消息总数",
    "Active Conversations": "活跃讨论线程",
    "Registered Agents": "已注册智能体",
    "Agents": "智能体",
    "Agent": "智能体",
    "Project": "项目",
    "Threads": "讨论线程",
    "Project Threads": "项目讨论线程",
    "Browse Threads": "浏览线程",
    "Browse all threads": "浏览全部线程",
    "Latest conversations": "最新讨论",
    "Recently active threads in this project.": "当前项目下最近活跃的多轮讨论线程。",
    "File Reservations": "文件租约锁",
    "Reservations": "租约锁",
    "Attachments": "附件",
    "Human Overseer": "人工督导插话",
    "Send Message as Human Overseer": "以人工督导身份发送指令",
    "Send Message — Human Overseer": "发送指令 — 人工督导",
    "Send high-priority instructions directly to your agents.": "直接向协作中的双端 Agent 下发最高优先级人工指令。",
    "The human's guidance supersedes all other priorities.": "人类研究者的指令优先级高于一切自动化流程。",
    "Inbox": "收件箱",
    "Inbox is empty": "收件箱为空",
    "Your unified inbox is empty": "统一收件箱暂无消息",
    "All": "全部",
    "All Messages": "全部消息",
    "All Senders": "全部发件方",
    "All Recipients": "全部收件方",
    "Across all projects": "跨全部项目",
    "Global": "全局",
    "Unread": "未读",
    "Urgent": "紧急",
    "Urgent & High": "紧急与高优",
    "High": "高优",
    "High Priority": "高优先级",
    "Normal": "普通",
    "Low": "低优",
    "Active": "活跃",
    "active": "活跃",
    "Released": "已释放",
    "Exclusive": "独占锁",
    "Open": "打开",
    "Open in Project": "在项目中打开",
    "View Thread": "查看线程",
    "View Full Thread": "查看完整线程",
    "View Full Message": "查看完整消息",
    "View details": "查看详情",
    "Back": "返回",
    "Back to Project": "返回项目概览",
    "Back to project": "返回项目概览",
    "Back to Threads": "返回线程列表",
    "Go to projects": "前往项目列表",
    "Visit Any Project": "进入任意项目",
    "Refresh": "刷新",
    "Auto-refresh": "自动刷新",
    "Split": "分栏视图",
    "Interactive": "交互式",
    "Mark Read": "标为已读",
    "Mark All Read": "全部标为已读",
    "Select": "选择",
    "Select All": "全选",
    "Deselect": "取消选择",
    "Clear": "清空",
    "Clear Filters": "清除筛选",
    "Clear All Filters": "清除全部筛选",
    "Clear search": "清空搜索",
    "Filter": "筛选",
    "Filters": "筛选条件",
    "Focus search": "聚焦搜索框",
    "Search": "搜索",
    "Search Messages": "搜索消息",
    "Search a Project": "项目内搜索",
    "Choose where to search": "选择搜索范围",
    "Sort": "排序",
    "Sort results": "结果排序",
    "Newest First": "最新优先",
    "Newest first": "最新优先",
    "Oldest First": "最早优先",
    "Best match first": "最佳匹配优先",
    "Longest First": "消息数最多优先",
    "Threaded Only": "仅看线程会话",
    "Non-threaded": "单条消息",
    "By Sender": "按发件方",
    "Subject": "主题",
    "Subject:": "主题：",
    "Subject + body (default)": "主题 + 正文（默认）",
    "Subject only": "仅匹配主题",
    "Body only": "仅匹配正文",
    "From": "发件方",
    "Sender": "发件方",
    "To": "收件方",
    "Recipient": "收件方",
    "Recipients": "收件方",
    "Recipients:": "收件方：",
    "Recipient names:": "收件方名称：",
    "Select Recipients": "选择收件智能体",
    "Select which agents should receive this message": "选择需要接收此人工指令的智能体",
    "Status": "状态",
    "Type": "类型",
    "Importance": "优先级",
    "Priority:": "优先级：",
    "Created": "创建时间",
    "Sent": "发送时间",
    "Started:": "开始时间：",
    "Latest activity:": "最近活跃：",
    "Expires": "过期时间",
    "Path Pattern": "文件路径模式",
    "Reason:": "原因：",
    "Actions": "操作",
    "ID": "编号",
    "Thread": "线程",
    "Thread ID": "线程 ID",
    "Thread Conversation": "线程对话详情",
    "Part of a Conversation Thread": "所属对话线程",
    "Other messages in this thread:": "同线程其他消息：",
    "End of conversation": "已到对话末尾",
    "Message Body": "消息正文",
    "Message Content": "消息内容",
    "Messages sent to": "发送给该智能体的消息：",
    "Write": "编辑",
    "Write Your Message": "撰写指令内容",
    "Preview": "预览",
    "Your message preview will appear here": "Markdown 实时预览将显示在此处",
    "Compose your message in GitHub-flavored Markdown": "使用 GitHub 风格 Markdown 编写消息内容",
    "Leave blank to start a new conversation": "留空将自动开启新对话线程",
    "(Optional)": "（可选）",
    "Send Message": "发送消息",
    "Confirm Send": "确认发送",
    "Confirm & Send": "确认并发送",
    "Review your message before sending": "发送前请核对指令内容",
    "Cancel": "取消",
    "Close": "关闭",
    "Close panel": "关闭面板",
    "Copy Link": "复制链接",
    "Copy to clipboard": "复制到剪贴板",
    "Reply": "回复",
    "Forward": "转发",
    "Soon": "即将支持",
    "Metrics coming soon": "指标统计即将上线",
    "Select a message to view": "在左侧选择一条消息以阅读全文",
    "Choose a message from the list to see its full contents and details": "从左侧列表中点击任意邮件，即可在此查看完整 Markdown 正文、YAML 协议头与线程上下文",
    "No matching messages": "没有匹配的消息",
    "No matching projects": "没有匹配的项目",
    "No projects found": "暂无项目",
    "No matching agents": "没有匹配的智能体",
    "No agent names match your search query": "没有匹配该搜索词的智能体名称",
    "No project names match your search query": "没有匹配该搜索词的项目名称",
    "No commands found. Try different keywords.": "未找到匹配命令，请尝试其他关键词。",
    "Command Palette": "命令面板",
    "Command palette": "命令面板",
    "Keyboard Shortcuts": "键盘快捷键",
    "Keyboard Help": "快捷键帮助",
    "Quick navigation": "快捷导航",
    "Navigation": "导航",
    "Navigate": "跳转",
    "Next message": "下一封消息",
    "Previous message": "上一封消息",
    "Next message (Unified Inbox)": "下一封消息（统一收件箱）",
    "Previous message (Unified Inbox)": "上一封消息（统一收件箱）",
    "This help panel": "打开/关闭本帮助面板",
    "See all shortcuts": "查看全部快捷键",
    "Toggle dark mode": "切换深色/浅色模式",
    "Take a Tour": "功能导览",
    "How It Works": "工作原理",
    "Git-Backed": "Git 审计归档",
    "Prevent Conflicts": "防并发写冲突",
    "Everything Tracked": "全流程可追溯",
    "Tracked in Git for transparency": "所有邮件与文件锁均在 Git 中持久归档",
    "Discover Related Projects": "发现关联子课题",
    "Active agents first; retired agents are listed separately below": "活跃智能体置顶显示；已退役智能体列于下方",
    "Registered": "已注册",
    "Currently active": "当前活跃",
    "Intervention Reason": "人工介入原因",
    "Course Correction": "方向纠偏",
    "Priority Change": "优先级调整",
    "Clarification": "需求澄清",
    "Urgent Issues": "紧急故障处理",
    "Automatic Preamble": "自动高优前缀",
    "This preamble will be automatically prepended to your message": "以下高优提示头将自动附加在你的消息顶部",
    "I confirm this intervention targets multiple explicit recipients.": "我确认本次人工指令同时发送给多个智能体。",
    "Hover for help": "悬停查看说明",
    "NEW FEATURE": "新功能",
    "Skip to main content": "跳至主内容"
  };

  var ATTR_MAP = {
    "Filter by subject or sender...": "按主题或发件方筛选...",
    "Filter projects...": "筛选项目名称或路径...",
    "Filter the newest messages across projects and agents...": "跨项目与智能体筛选最新消息...",
    "Search agents...": "搜索智能体...",
    "Search by subject, body, or use filters like subject:keyword...": "按主题、正文搜索，或使用 subject:关键词 过滤...",
    "Search commands, navigate, or type '?' for help...": "搜索命令、跳转页面，或输入 '?' 查看帮助...",
    "e.g., 42 or custom-thread-id": "例如：TOPIC-DEMO-01",
    "e.g., Urgent: Review security vulnerability": "例如：请优先复核指标计算方式",
    "e.g., Production incident, blocked release, security review": "例如：科研方向调整 / 补充实验约束 / 裁决分歧",
    "Refresh inbox": "刷新收件箱",
    "Toggle automatic refresh": "切换自动刷新",
    "Toggle dark mode": "切换深色模式",
    "Split view (Gmail style)": "分栏阅读视图",
    "List view": "列表视图",
    "List view only": "仅列表视图",
    "Grid view": "网格视图",
    "Mark All Read": "全部标为已读",
    "Mark selected messages as read": "将选中消息标为已读",
    "Select all messages": "全选消息",
    "Clear selection": "取消选择",
    "Clear search": "清空搜索",
    "Copy agent name": "复制智能体名称",
    "Show help": "显示帮助",
    "Notifications": "通知",
    "Breadcrumb": "面包屑导航",
    "Project conversations": "项目对话",
    "Search all messages": "搜索全部消息",
    "Search messages": "搜索消息",
    "Search project messages": "搜索项目内消息",
    "Command palette search": "命令面板搜索",
    "Browse all threads in this project": "浏览本项目全部讨论线程",
    "Browse project threads": "浏览项目线程",
    "File Reservations": "文件租约锁",
    "Attachments": "附件",
    "Send high-priority message as Human Overseer": "以人工督导身份发送高优指令",
    "Press / to search (⌘K opens the command palette)": "按 / 搜索（Ctrl+K / ⌘K 打开命令面板）",
    "Bold": "加粗",
    "Italic": "斜体",
    "Heading": "标题",
    "Code": "行内代码",
    "Code Block": "代码块",
    "Link": "链接",
    "List": "列表"
  };

  var REGEX_RULES = [
    [/^just now$/i, "刚刚"],
    [/^(\d+)s ago$/i, "$1 秒前"],
    [/^(\d+)m ago$/i, "$1 分钟前"],
    [/^(\d+)h ago$/i, "$1 小时前"],
    [/^(\d+)d ago$/i, "$1 天前"],
    [/^a few seconds ago$/i, "几秒前"],
    [/^a minute ago$/i, "1 分钟前"],
    [/^an hour ago$/i, "1 小时前"],
    [/^a day ago$/i, "1 天前"],
    [/^(\d+)\s+seconds?\s+ago$/i, "$1 秒前"],
    [/^(\d+)\s+minutes?\s+ago$/i, "$1 分钟前"],
    [/^(\d+)\s+hours?\s+ago$/i, "$1 小时前"],
    [/^(\d+)\s+days?\s+ago$/i, "$1 天前"],
    [/^(\d+)\s+messages?\s+in this thread$/i, "本线程共 $1 条消息"],
    [/^(\d+)\s+messages?$/i, "$1 条消息"],
    [/^(\d+)\s+agents?$/i, "$1 个智能体"],
    [/^(\d+)\s+active$/i, "$1 个活跃"],
    [/^(\d+)\s+projects?\s+in total$/i, "共 $1 个项目"],
    [/^(\d+)\s+projects?\s+with agents\s*·$/i, "$1 个含智能体的项目 ·"],
    [/^Message #(\d+)$/i, "消息 #$1"],
    [/^of\s+(\d+)\s+total$/i, "/ 共 $1 条"],
    [/^of\s+(\d+)\s+max\)$/i, "/ 上限 $1)"],
    [/^\/\s*([\d,]+)\s+characters\s*•\s*Supports Markdown formatting$/i, "/ $1 字符 • 支持 Markdown 格式"],
    [/^\/\s*([\d,]+)\s+characters$/i, "/ $1 字符"],
    [/^Reserved by\s+(.+)$/i, "由 $1 持有租约"],
    [/^Project Threads — (.+) — Agent Mail$/i, "项目线程 — $1 — Agent Mail"],
    [/^File Reservations — (.+)$/i, "文件租约锁 — $1"],
    [/^(.+) — Agent Mail$/i, "$1 — Agent Mail"],
    [/^(.+) — Inbox$/i, "$1 — 收件箱"],
    [/^([A-Za-z0-9_.-]+)\s+Inbox$/i, "$1 收件箱"],
    [/^(.+) — Thread$/i, "$1 — 讨论线程"]
  ];

  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, SVG: 1 };
  var ATTRS_TO_TRANSLATE = ['placeholder', 'title', 'aria-label', 'data-tippy-content'];

  function isProtectedNode(el) {
    if (!el) return true;
    if (SKIP_TAGS[el.tagName]) return true;
    if (el.closest && el.closest('pre, code, textarea, .prose, .markdown-body, [data-no-i18n], [data-am-enhanced]')) return true;
    return false;
  }

  function translateString(raw) {
    if (!raw) return null;
    var trimmed = raw.trim();
    if (!trimmed) return null;
    if (Object.prototype.hasOwnProperty.call(EXACT_TEXT, trimmed)) {
      var idx = raw.indexOf(trimmed);
      if (idx >= 0) {
        return raw.slice(0, idx) + EXACT_TEXT[trimmed] + raw.slice(idx + trimmed.length);
      }
    }
    for (var i = 0; i < REGEX_RULES.length; i++) {
      var re = REGEX_RULES[i][0];
      var rep = REGEX_RULES[i][1];
      if (re.test(trimmed)) {
        var replaced = trimmed.replace(re, rep);
        var pos = raw.indexOf(trimmed);
        if (pos >= 0) {
          return raw.slice(0, pos) + replaced + raw.slice(pos + trimmed.length);
        }
      }
    }
    return null;
  }

  function translateElementAttrs(el) {
    if (!el || el.nodeType !== 1 || SKIP_TAGS[el.tagName]) return;
    for (var i = 0; i < ATTRS_TO_TRANSLATE.length; i++) {
      var attr = ATTRS_TO_TRANSLATE[i];
      var val = el.getAttribute(attr);
      if (!val) continue;
      var t = val.trim();
      if (Object.prototype.hasOwnProperty.call(ATTR_MAP, t)) {
        el.setAttribute(attr, ATTR_MAP[t]);
      } else if (val.indexOf('Write your message here using Markdown') === 0) {
        el.setAttribute(attr, '请在此使用 Markdown 编写指令内容...\n\n示例：\n## 需要优先核查\n- 复核实验指标的计算方式\n- 跑一轮 5 分钟探针实验并汇报客观指标');
      } else {
        var dyn = translateString(t);
        if (dyn && dyn !== t) el.setAttribute(attr, dyn);
      }
    }
  }

  function translateSubtree(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (isProtectedNode(root.parentElement)) return;
      var next = translateString(root.nodeValue);
      if (next && next !== root.nodeValue) root.nodeValue = next;
      return;
    }
    if (root.nodeType !== 1 && root !== document) return;
    if (root.nodeType === 1) {
      if (SKIP_TAGS[root.tagName]) return;
      translateElementAttrs(root);
    }

    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    var node = walker.nextNode();
    while (node) {
      if (node.nodeType === 3) {
        if (!isProtectedNode(node.parentElement)) {
          var nextVal = translateString(node.nodeValue);
          if (nextVal && nextVal !== node.nodeValue) node.nodeValue = nextVal;
        }
      } else if (node.nodeType === 1 && !SKIP_TAGS[node.tagName]) {
        translateElementAttrs(node);
      }
      node = walker.nextNode();
    }
  }

  function applyTitleTranslation() {
    var nextTitle = translateString(document.title);
    if (nextTitle && nextTitle !== document.title) {
      document.title = nextTitle;
    }
  }

  function matchSpaceForSlug(rawSlug, spaces) {
    if (!rawSlug || !spaces) return null;
    var s = String(rawSlug).toLowerCase();
    for (var i = 0; i < spaces.length; i++) {
      var sp = spaces[i];
      if (s === sp.slug_full || s === sp.slug_key) return sp;
    }
    return null;
  }

  function triggerFinishProject(space, btnEl) {
    var label = space.master + ' / ' + space.subproject;
    if (!window.confirm('确定要结束并归档项目空间「' + label + '」吗？\n\n将会自动：\n1. 将状态更新为 COMPLETED 并更新主项目台账与 SUMMARY.md\n2. 释放文件锁并向双端发送结项通知，停止后台监听')) {
      return;
    }
    btnEl.disabled = true;
    btnEl.textContent = '结项中...';
    fetch('/mail/__collab/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        master: space.master,
        subproject: space.subproject,
        summaryNote: '由用户在 Agent Mail 网页端一键结束并归档。'
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.ok) {
          space.status = 'COMPLETED';
          enhanceProjectCards(cachedSpaces);
        } else {
          alert('结项失败：' + ((data && data.error) || '未知错误'));
          btnEl.disabled = false;
          btnEl.textContent = '结束项目';
        }
      })
      .catch(function (err) {
        alert('结项请求出错：' + err.message);
        btnEl.disabled = false;
        btnEl.textContent = '结束项目';
      });
  }

  function applyCompletedVisibility(completedCount) {
    var hide = localStorage.getItem(HIDE_COMPLETED_KEY) === 'true';
    var cards = document.querySelectorAll('[data-am-space-status="COMPLETED"]');
    for (var i = 0; i < cards.length; i++) {
      if (hide) {
        cards[i].classList.add('am-collab-card-hidden');
      } else {
        cards[i].classList.remove('am-collab-card-hidden');
      }
    }
    var toggleBtn = document.getElementById('am-hide-completed-btn');
    if (toggleBtn) {
      var cnt = typeof completedCount === 'number' ? completedCount : cards.length;
      if (hide) {
        toggleBtn.classList.add('active');
        toggleBtn.textContent = '显示已结项 (' + cnt + ')';
      } else {
        toggleBtn.classList.remove('active');
        toggleBtn.textContent = '隐藏已结项 (' + cnt + ')';
      }
    }
  }

  function mountHideCompletedButton(completedCount) {
    if (completedCount <= 0) return;
    var existing = document.getElementById('am-hide-completed-btn');
    if (existing) {
      applyCompletedVisibility(completedCount);
      return;
    }
    var searchInput = document.querySelector('input[aria-label="Filter projects"], input[aria-label="筛选项目名称或路径..."], input[x-model="searchQuery"]');
    if (!searchInput || !searchInput.parentElement || !searchInput.parentElement.parentElement) return;
    var parentRow = searchInput.parentElement.parentElement;
    var wrap = document.createElement('div');
    wrap.style.display = 'flex';
    wrap.style.alignItems = 'center';
    wrap.style.gap = '8px';
    wrap.setAttribute('data-am-enhanced', 'true');

    var btn = document.createElement('button');
    btn.id = 'am-hide-completed-btn';
    btn.type = 'button';
    btn.className = 'am-hide-toggle-btn';
    btn.addEventListener('click', function () {
      var cur = localStorage.getItem(HIDE_COMPLETED_KEY) === 'true';
      localStorage.setItem(HIDE_COMPLETED_KEY, cur ? 'false' : 'true');
      applyCompletedVisibility();
    });

    var searchWrapper = searchInput.parentElement;
    parentRow.insertBefore(wrap, searchWrapper);
    wrap.appendChild(btn);
    wrap.appendChild(searchWrapper);
    applyCompletedVisibility(completedCount);
  }

  function enhanceSingleCard(cardEl, slug, space) {
    if (!cardEl || !space) return;
    var isCompleted = space.status === 'COMPLETED';
    if (cardEl.getAttribute('data-am-space-status') !== space.status) {
      cardEl.setAttribute('data-am-space-status', space.status);
    }

    // 1. Replace truncated full path title with crisp subproject name
    var h3 = cardEl.querySelector('h3');
    if (h3) {
      var titleTarget = h3.querySelector('a') || h3;
      var fullTitle = space.master + ' / ' + space.subproject;
      if (titleTarget.textContent.trim() !== fullTitle) {
        titleTarget.setAttribute('title', space.sub_dir || space.project_key);
        titleTarget.setAttribute('data-am-enhanced', 'true');
        titleTarget.textContent = fullTitle;
      }
    }

    // 2. Update hardcoded green "Active" / "Registered" badge to truthful status (idempotent check!)
    var topRow = cardEl.querySelector('div.flex.items-start.justify-between');
    if (topRow) {
      var badge = topRow.querySelector('span');
      if (badge) {
        if (badge.getAttribute('data-am-enhanced') !== 'true') {
          badge.setAttribute('data-am-enhanced', 'true');
        }
        var targetBadgeText = isCompleted ? '已结项' : '进行中';
        if (isCompleted) {
          if (!badge.classList.contains('am-collab-badge-completed')) {
            badge.classList.add('am-collab-badge-completed');
          }
        } else {
          if (badge.classList.contains('am-collab-badge-completed')) {
            badge.classList.remove('am-collab-badge-completed');
          }
        }
        if (badge.textContent.trim() !== targetBadgeText) {
          badge.textContent = targetBadgeText;
        }
      }
    }

    // 3. Dim completed card + mount/remove 1-click "结束项目" button
    var oldBtn = cardEl.querySelector('.am-finish-btn');
    if (isCompleted) {
      if (!cardEl.classList.contains('am-collab-card-completed')) {
        cardEl.classList.add('am-collab-card-completed');
      }
      if (oldBtn) oldBtn.remove();
    } else {
      if (cardEl.classList.contains('am-collab-card-completed')) {
        cardEl.classList.remove('am-collab-card-completed');
      }
      if (!oldBtn) {
        var footer = cardEl.querySelector('div.border-t');
        if (footer) {
          var targetRow = footer.querySelector('div.flex.items-center.justify-between') || footer;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'am-finish-btn';
          btn.setAttribute('data-am-enhanced', 'true');
          btn.textContent = '结束项目';
          btn.title = '一键结项归档并停止双端后台监听';
          btn.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            triggerFinishProject(space, btn);
          });
          targetRow.appendChild(btn);
        }
      }
    }
  }

  function enhanceProjectDetailHeader(spaces) {
    var m = window.location.pathname.match(/^\/mail\/([^\/]+)(?:\/.*)?$/);
    if (!m) return;
    var slug = m[1];
    if (slug === 'projects' || slug === 'unified-inbox' || slug === 'archive') return;
    var space = matchSpaceForSlug(slug, spaces);
    if (!space) return;

    // Make long Windows path headings readable on the project overview page too
    var h1 = document.querySelector('main h1, h1');
    if (h1 && h1.textContent.indexOf('agent-research-hub') >= 0 && !h1.getAttribute('data-am-enhanced')) {
      h1.setAttribute('title', h1.textContent.trim());
      h1.setAttribute('data-am-enhanced', 'true');
      h1.textContent = space.master + ' / ' + space.subproject + (space.status === 'COMPLETED' ? '（已结项）' : '（进行中）');
    }

    // Add a 1-click "结束此项目空间" button next to Human Overseer / top header if ACTIVE
    if (space.status === 'ACTIVE' && !document.getElementById('am-detail-finish-btn')) {
      var overseerLink = document.querySelector('a[href*="/overseer/compose"]');
      if (overseerLink && overseerLink.parentElement) {
        var btn = document.createElement('button');
        btn.id = 'am-detail-finish-btn';
        btn.type = 'button';
        btn.className = 'am-finish-btn';
        btn.style.padding = '8px 14px';
        btn.style.fontSize = '13px';
        btn.setAttribute('data-am-enhanced', 'true');
        btn.textContent = '结束此项目空间';
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          triggerFinishProject(space, btn);
        });
        overseerLink.parentElement.appendChild(btn);
      }
    }
  }

  function enhanceProjectCards(spaces) {
    if (!spaces || !spaces.length) return;
    var completedCount = 0;

    // Case 1: /mail/projects (<article data-project-card="true">)
    var articles = document.querySelectorAll('article[data-project-card="true"]');
    for (var i = 0; i < articles.length; i++) {
      var art = articles[i];
      var link = art.querySelector('a[href^="/mail/"]');
      if (!link) continue;
      var slug = link.getAttribute('href').replace(/^\/mail\//, '').split('/')[0];
      var sp = matchSpaceForSlug(slug, spaces);
      if (sp) {
        enhanceSingleCard(art, slug, sp);
        if (sp.status === 'COMPLETED') completedCount++;
      }
    }

    // Case 2: /mail/ unified inbox ("Your Projects" grid of <a href="/mail/<slug>">)
    var gridLinks = document.querySelectorAll('div.grid > a[href^="/mail/"]');
    for (var j = 0; j < gridLinks.length; j++) {
      var a = gridLinks[j];
      var slug2 = a.getAttribute('href').replace(/^\/mail\//, '').split('/')[0];
      var sp2 = matchSpaceForSlug(slug2, spaces);
      if (sp2) {
        enhanceSingleCard(a, slug2, sp2);
        if (sp2.status === 'COMPLETED') completedCount++;
      }
    }

    mountHideCompletedButton(completedCount);
    enhanceProjectDetailHeader(spaces);
  }

  function loadHubSpacesAndEnhance() {
    if (typeof fetch === 'undefined') return;
    fetch('/mail/__collab/spaces', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && Array.isArray(data.spaces)) {
          cachedSpaces = data.spaces;
          isTranslating = true;
          try {
            enhanceProjectCards(cachedSpaces);
          } finally {
            if (activeObserver) activeObserver.takeRecords();
            isTranslating = false;
          }
        }
      })
      .catch(function () {});
  }

  function mountToggle() {
    if (document.getElementById('am-lang-toggle')) return;
    var btn = document.createElement('button');
    btn.id = 'am-lang-toggle';
    btn.type = 'button';
    btn.setAttribute('data-am-enhanced', 'true');
    var lang = localStorage.getItem(STORAGE_KEY) || 'zh';
    btn.textContent = lang === 'en' ? '🌐 切换简体中文' : '🌐 简中 / EN';
    btn.title = '切换 Agent Mail 界面语言（简体中文 / English）';
    btn.addEventListener('click', function () {
      var cur = localStorage.getItem(STORAGE_KEY) || 'zh';
      localStorage.setItem(STORAGE_KEY, cur === 'en' ? 'zh' : 'en');
      window.location.reload();
    });
    document.body.appendChild(btn);
  }

  function runFullPass() {
    if (isTranslating) return;
    isTranslating = true;
    try {
      applyTitleTranslation();
      if (document.body) translateSubtree(document.body);
      if (cachedSpaces) enhanceProjectCards(cachedSpaces);
    } finally {
      if (activeObserver) activeObserver.takeRecords();
      isTranslating = false;
    }
  }

  function start() {
    if (!document.body) return;
    mountToggle();
    loadHubSpacesAndEnhance();

    var currentLang = localStorage.getItem(STORAGE_KEY) || 'zh';
    if (currentLang === 'en') return;

    runFullPass();
    setTimeout(runFullPass, 180);
    setTimeout(runFullPass, 700);

    var obs = new MutationObserver(function (mutations) {
      if (isTranslating) return;
      isTranslating = true;
      try {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.type === 'characterData' && m.target) {
            translateSubtree(m.target);
          } else if (m.addedNodes && m.addedNodes.length > 0) {
            for (var j = 0; j < m.addedNodes.length; j++) {
              translateSubtree(m.addedNodes[j]);
            }
          }
        }
        applyTitleTranslation();
        if (cachedSpaces) enhanceProjectCards(cachedSpaces);
      } finally {
        obs.takeRecords();
        isTranslating = false;
      }
    });
    activeObserver = obs;
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', start);
    } else {
      start();
    }
  }
})();
