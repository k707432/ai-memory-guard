window.__ModuleLoader__.load({
  id: 'memory-guard-dsh',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const NS = 'memoryGuard'
    const MAX_IMPORT_FILE = 2 * 1024 * 1024

    const COPY = {
      zh: {
        panelLabel: '记忆',
        pageTitle: 'Memory Guard',
        pageSubtitle: '电脑版记忆面板',
        refresh: '刷新',
        refreshing: '刷新中…',
        loading: '正在读取记忆…',
        loadError: '读取记忆失败。',
        authExpired: '登录已过期，请刷新页面后重试。',
        retry: '重试',
        autoInject: '自动注入',
        autoInjectHint: '每轮在模型开始前，把相关的记忆包放进上下文。',
        autoExtract: '自动整理',
        autoExtractHint: '每隔几轮从对话里提炼新的长期要点。',
        everyTurnsPrefix: '每 ',
        everyTurnsSuffix: ' 轮触发',
        memoryStat: '记忆条目',
        taskStat: '进行中任务',
        injectionStat: '最近注入',
        tokenStat: '最近注入 Token',
        charUnit: '字',
        tokenUnit: 'tokens',
        noInjectionShort: '暂无',
        notInitializedTitle: '还没有记忆',
        missingFilesTitle: '有记忆文件缺失或为空',
        notInitializedHint: '先初始化记忆文件，之后就可以查看和整理。',
        initMemory: '初始化记忆',
        tabMemory: '当前记忆',
        tabInjection: '注入记录',
        tabSnapshots: '快照与恢复',
        tabData: '导入导出',
        importSectionTitle: '导入记忆包',
        importHint: '选择 Memory Guard 导出的 JSON 文件。导入会覆盖当前的 MEMORY.md、tasks.yaml 和 tools.md；导入前先保存快照。',
        chooseFile: '选择导出文件…',
        exportSectionTitle: '导出备份',
        exportHint: '导出当前记忆、任务和工具索引，用于备份或搬到另一台电脑。',
        exportButton: '导出 JSON',
        importConfirmTitle: '导入记忆包？',
        importConfirmBody: '会先保存当前记忆的快照，再替换为：',
        confirmImport: '导入',
        noticeImport: '记忆已导入，快照已保存',
        noticeExport: '导出文件已生成',
        importTooLarge: '文件太大，最大 2MB。',
        importInvalidJson: '文件不是有效的 JSON。',
        importInvalidShape: '这不是 Memory Guard 导出包。',
        dataPrivacy: '数据只保存在本机；导出的文件由你自己保管。',
        exportFailed: '导出失败。',
        memoryTitle: '当前记忆',
        memoryEmpty: '还没有可显示的记忆条目。',
        groupGoal: '目标',
        groupConstraint: '必须遵守的约束',
        groupPreference: '偏好与习惯',
        groupFact: '稳定事实',
        groupDecision: '关键决策',
        groupLesson: '经验与教训',
        groupQuestion: '未解问题',
        tasksTitle: '任务',
        noTasks: '还没有任务。',
        toolsTitle: '工具索引',
        noTools: '还没有工具索引。',
        archivedPrefix: '已归档 ',
        archivedSuffix: ' 条（不参与自动注入）',
        statusTodo: '待办',
        statusDoing: '进行中',
        statusBlocked: '阻塞',
        statusDone: '完成',
        statusDropped: '放弃',
        nextPrefix: '下一步：',
        blockersPrefix: '卡点：',
        injectionTitle: '最近一次注入',
        noInjection: '还没有自动注入记录。',
        injectionAt: '时间',
        injectionTurn: '轮次',
        injectionQuery: '本轮问题',
        injectionChars: '长度',
        injectionTokens: 'Token',
        injectionTruncated: '已截断',
        packetText: '记忆包全文',
        includedTitle: '包含内容',
        includedGoals: '目标',
        includedConstraints: '约束',
        includedTasks: '任务',
        includedRecalled: '相关记忆',
        includedQuestions: '未解问题',
        extractionTitle: '最近一次自动整理',
        noExtraction: '还没有自动整理记录。',
        extractionStatus: '状态',
        extractionReason: '说明',
        extractionAt: '时间',
        extractionTurn: '轮次',
        extractionSource: '来源',
        extractionAdded: '新增',
        extractionUpdated: '更新任务',
        extractionSkipped: '跳过',
        statusSuccess: '成功',
        statusNochange: '无变化',
        statusConflict: '冲突',
        statusSkipped: '跳过',
        statusError: '失败',
        statusDryrun: '试运行',
        statusUnknown: '未知状态',
        snapshotsHint: '写记忆前会自动保存快照。回滚会先备份当前文件。',
        noSnapshots: '还没有快照。',
        snapshotRecentTitle: '最近快照',
        snapshotLatest: '最近',
        snapshotFiles: '文件',
        rollbackLatest: '回滚最近快照',
        clearMemory: '清空记忆',
        clearMemoryHint: '会清空 MEMORY.md、tasks.yaml、tools.md，先保存快照；raw 原文不会删除。',
        rollbackConfirmTitle: '回滚最近快照？',
        rollbackConfirmBody: '将先备份当前文件，再恢复快照：',
        clearConfirmTitle: '清空记忆？',
        clearConfirmBody: '将先保存一份快照，然后清空 MEMORY.md、tasks.yaml 和 tools.md。原始对话档案 raw/ 不会删除。',
        cancel: '取消',
        close: '关闭',
        confirmRollback: '回滚',
        confirmClear: '确认清空',
        working: '处理中…',
        noticeInjectOn: '自动注入已开启',
        noticeInjectOff: '自动注入已关闭',
        noticeExtractOn: '自动整理已开启',
        noticeExtractOff: '自动整理已关闭',
        noticeInit: '记忆已初始化',
        noticeClear: '记忆已清空，快照已保存',
        noticeRollback: '已恢复最近快照',
        actionFailed: '操作失败。',
        errorNoSnapshot: '还没有可回滚的快照。',
        errorSnapshotChanged: '快照已变化，请刷新面板后再试。',
        errorConfirmRequired: '需要确认后才能执行。',
        errorInvalidAction: '不支持的操作。',
        errorSnapshotRequired: '缺少要回滚的快照名称。',
        errorMethod: '请求方式不正确。',
        errorTooLarge: '请求内容过大。',
        errorInvalidJson: '请求格式不正确。',
        errorInternal: '服务器处理失败。',
        authForbidden: '没有权限访问 Memory Guard 面板。',
        errorAborted: '请求已取消。',
        missingFilesHint: '有记忆文件缺失；初始化只会补齐缺失或空白的文件。',
        initMissingFiles: '补齐缺失文件',
        memoryPath: '记忆目录：',
        reasonClear: '清空',
        reasonAuto: '自动整理',
        reasonImport: '导入',
        reasonOther: '其他',
      },
      en: {
        panelLabel: 'Memory',
        pageTitle: 'Memory Guard',
        pageSubtitle: 'Desktop memory panel',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading memory…',
        loadError: 'Could not load memory.',
        authExpired: 'Your session has expired. Refresh the page and try again.',
        retry: 'Retry',
        autoInject: 'Auto-inject',
        autoInjectHint: 'Adds the relevant memory packet to each turn before the model runs.',
        autoExtract: 'Auto-extract',
        autoExtractHint: 'Extracts new long-term notes from the conversation every few turns.',
        everyTurnsPrefix: 'Every ',
        everyTurnsSuffix: ' turns',
        memoryStat: 'Memory entries',
        taskStat: 'Active tasks',
        injectionStat: 'Last injection',
        tokenStat: 'Last injection tokens',
        charUnit: 'chars',
        tokenUnit: 'tokens',
        noInjectionShort: 'None',
        notInitializedTitle: 'No memory yet',
        missingFilesTitle: 'Some memory files are missing or empty',
        notInitializedHint: 'Initialize the memory files before viewing or organizing them.',
        initMemory: 'Initialize memory',
        tabMemory: 'Memory',
        tabInjection: 'Injections',
        tabSnapshots: 'Snapshots',
        tabData: 'Import / Export',
        importSectionTitle: 'Import memory',
        importHint: 'Choose a JSON file exported by Memory Guard. Import replaces MEMORY.md, tasks.yaml and tools.md; a snapshot is saved first.',
        chooseFile: 'Choose export file…',
        exportSectionTitle: 'Export backup',
        exportHint: 'Export the current memory, tasks and tool index for a backup or another computer.',
        exportButton: 'Export JSON',
        importConfirmTitle: 'Import memory?',
        importConfirmBody: 'A snapshot of the current memory is saved first, then the files are replaced with:',
        confirmImport: 'Import',
        noticeImport: 'Memory imported; snapshot saved',
        noticeExport: 'Export file generated',
        importTooLarge: 'That file is too large (maximum 2MB).',
        importInvalidJson: 'That file is not valid JSON.',
        importInvalidShape: 'That is not a Memory Guard export.',
        dataPrivacy: 'Data stays on this computer; keep exported files safe yourself.',
        exportFailed: 'The export failed.',
        memoryTitle: 'Current memory',
        memoryEmpty: 'No memory entries to show.',
        groupGoal: 'Goal',
        groupConstraint: 'Must follow',
        groupPreference: 'Preferences',
        groupFact: 'Stable facts',
        groupDecision: 'Decisions',
        groupLesson: 'Lessons',
        groupQuestion: 'Open questions',
        tasksTitle: 'Tasks',
        noTasks: 'No tasks yet.',
        toolsTitle: 'Tool index',
        noTools: 'No tool index yet.',
        archivedPrefix: 'Archived: ',
        archivedSuffix: ' entries (not auto-injected)',
        statusTodo: 'To do',
        statusDoing: 'Doing',
        statusBlocked: 'Blocked',
        statusDone: 'Done',
        statusDropped: 'Dropped',
        nextPrefix: 'Next: ',
        blockersPrefix: 'Blockers: ',
        injectionTitle: 'Last injection',
        noInjection: 'No automatic injection recorded yet.',
        injectionAt: 'Time',
        injectionTurn: 'Turn',
        injectionQuery: 'User prompt',
        injectionChars: 'Length',
        injectionTokens: 'Tokens',
        injectionTruncated: 'Truncated',
        packetText: 'Memory packet',
        includedTitle: 'Included',
        includedGoals: 'Goals',
        includedConstraints: 'Constraints',
        includedTasks: 'Tasks',
        includedRecalled: 'Related memories',
        includedQuestions: 'Open questions',
        extractionTitle: 'Last auto-extraction',
        noExtraction: 'No auto-extraction recorded yet.',
        extractionStatus: 'Status',
        extractionReason: 'Reason',
        extractionAt: 'Time',
        extractionTurn: 'Turn',
        extractionSource: 'Source',
        extractionAdded: 'Added',
        extractionUpdated: 'Updated tasks',
        extractionSkipped: 'Skipped',
        statusSuccess: 'Success',
        statusNochange: 'No change',
        statusConflict: 'Conflict',
        statusSkipped: 'Skipped',
        statusError: 'Failed',
        statusDryrun: 'Dry run',
        statusUnknown: 'Unknown status',
        snapshotsHint: 'A snapshot is saved before memory is written. Rollback backs up the current files first.',
        noSnapshots: 'No snapshots yet.',
        snapshotRecentTitle: 'Recent snapshots',
        snapshotLatest: 'Latest',
        snapshotFiles: 'Files',
        rollbackLatest: 'Roll back latest snapshot',
        clearMemory: 'Clear memory',
        clearMemoryHint: 'Clears MEMORY.md, tasks.yaml and tools.md after taking a snapshot. raw/ archives are kept.',
        rollbackConfirmTitle: 'Roll back the latest snapshot?',
        rollbackConfirmBody: 'Current files are backed up first, then this snapshot is restored:',
        clearConfirmTitle: 'Clear memory?',
        clearConfirmBody: 'A snapshot is saved first, then MEMORY.md, tasks.yaml and tools.md are cleared. The raw/ conversation archive is kept.',
        cancel: 'Cancel',
        close: 'Close',
        confirmRollback: 'Roll back',
        confirmClear: 'Clear memory',
        working: 'Working…',
        noticeInjectOn: 'Auto-inject enabled',
        noticeInjectOff: 'Auto-inject disabled',
        noticeExtractOn: 'Auto-extract enabled',
        noticeExtractOff: 'Auto-extract disabled',
        noticeInit: 'Memory initialized',
        noticeClear: 'Memory cleared; snapshot saved',
        noticeRollback: 'Latest snapshot restored',
        actionFailed: 'The operation failed.',
        errorNoSnapshot: 'There is no snapshot to roll back.',
        errorSnapshotChanged: 'The snapshot list changed. Refresh the panel and try again.',
        errorConfirmRequired: 'Confirmation is required.',
        errorInvalidAction: 'That operation is not supported.',
        errorSnapshotRequired: 'The snapshot name to restore is missing.',
        errorMethod: 'The request method is not allowed.',
        errorTooLarge: 'The request is too large.',
        errorInvalidJson: 'The request is not valid JSON.',
        errorInternal: 'The server could not complete the operation.',
        authForbidden: 'Access to the Memory Guard panel was denied.',
        errorAborted: 'The request was cancelled.',
        missingFilesHint: 'Some memory files are missing. Initialization only fills missing or empty files.',
        initMissingFiles: 'Fill missing files',
        memoryPath: 'Memory directory: ',
        reasonClear: 'Clear',
        reasonAuto: 'Auto-extraction',
        reasonImport: 'Import',
        reasonOther: 'Other',
      },
    }

    const CSS = `
      .mg-page{box-sizing:border-box;height:100%;overflow-y:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);}
      .mg-inner{max-width:1040px;margin:0 auto;padding:calc(28px + var(--dsh-frame-top-clearance,0px)) 28px 48px;}
      .mg-header{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;}
      .mg-heading{min-width:0;}
      .mg-title{display:flex;align-items:center;gap:10px;margin:0;font-size:24px;line-height:32px;font-weight:600;letter-spacing:-.01em;}
      .mg-subtitle{margin:6px 0 0;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;}
      .mg-header-actions{display:flex;align-items:center;gap:8px;flex:none;}
      .mg-card{border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);}
      .mg-controls{margin-top:22px;overflow:hidden;}
      .mg-setting{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:14px 16px;}
      .mg-setting+.mg-setting{border-top:.5px solid var(--dsw-alias-border-l2);}
      .mg-setting-copy{min-width:0;}
      .mg-setting-title{font-size:13.5px;line-height:20px;font-weight:500;}
      .mg-setting-hint{margin-top:2px;color:var(--dsw-alias-label-tertiary);font-size:12.5px;line-height:19px;}
      .mg-setting-side{display:flex;align-items:center;gap:10px;flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;}
      .mg-switch{position:relative;box-sizing:border-box;width:38px;height:22px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l2);cursor:pointer;flex:none;transition:background .15s;}
      .mg-switch .mg-switch-knob{display:block;width:18px;height:18px;border-radius:50%;background:var(--dsw-alias-label-on-color);transform:translateX(0);transition:transform .15s;}
      .mg-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary);}
      .mg-switch[aria-checked="true"] .mg-switch-knob{transform:translateX(16px);}
      .mg-switch:disabled{cursor:default;opacity:.55;}
      .mg-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;padding:0 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}
      .mg-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);}
      .mg-btn:disabled{cursor:default;opacity:.5;}
      .mg-btn-primary{border-color:transparent;background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-on-color);}
      .mg-btn-primary:hover:not(:disabled){background:var(--dsw-alias-state-business-primary);filter:brightness(1.06);}
      .mg-btn-danger{border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);color:var(--dsw-alias-state-error-primary);}
      .mg-btn-danger:hover:not(:disabled){background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);}
      .mg-btn-ghost{border-color:transparent;}
      .mg-btn:focus-visible,.mg-switch:focus-visible,.mg-tab:focus-visible,.mg-dialog-close:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px;}
      .mg-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:14px;}
      .mg-stat{min-width:0;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);}
      .mg-stat-label{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;}
      .mg-stat-value{margin-top:4px;font-size:19px;line-height:26px;font-weight:600;letter-spacing:-.01em;}
      .mg-stat-caption{margin-top:2px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:17px;}
      .mg-tabs{display:flex;gap:24px;margin-top:18px;border-bottom:.5px solid var(--dsw-alias-border-l2);}
      .mg-tab{box-sizing:border-box;margin:0 0 -1px;padding:9px 0 10px;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}
      .mg-tab:hover{color:var(--dsw-alias-label-primary);}
      .mg-tab[aria-selected="true"]{border-bottom-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);font-weight:500;}
      .mg-content{padding-top:16px;}
      .mg-stack{display:flex;flex-direction:column;gap:12px;}
      .mg-card-head{display:flex;align-items:baseline;justify-content:space-between;gap:14px;padding:14px 16px 10px;}
      .mg-card-title{margin:0;font-size:13.5px;line-height:20px;font-weight:600;}
      .mg-card-count{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;flex:none;}
      .mg-card-body{padding:0 16px 14px;}
      .mg-entry{display:grid;grid-template-columns:56px minmax(0,1fr);gap:10px;padding:10px 0;}
      .mg-entry+.mg-entry{border-top:.5px solid var(--dsw-alias-border-l2);}
      .mg-entry-id{color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11.5px;line-height:19px;overflow-wrap:anywhere;}
      .mg-entry-text{min-width:0;font-size:13px;line-height:20px;white-space:pre-wrap;overflow-wrap:anywhere;}
      .mg-empty{padding:34px 16px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;}
      .mg-muted{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;}
      .mg-archived{padding:0 16px 10px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;}
      .mg-pill{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:18px;white-space:nowrap;}
      .mg-pill[data-tone="good"]{background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent);color:var(--dsw-alias-state-success-primary);}
      .mg-pill[data-tone="warn"]{background:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);color:var(--dsw-alias-state-warn-primary);}
      .mg-pill[data-tone="bad"]{background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, transparent);color:var(--dsw-alias-state-error-primary);}
      .mg-task-row{display:flex;align-items:flex-start;gap:10px;padding:10px 0;}
      .mg-task-row+.mg-task-row{border-top:.5px solid var(--dsw-alias-border-l2);}
      .mg-task-id{flex:none;min-width:38px;color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11.5px;line-height:20px;}
      .mg-task-main{min-width:0;flex:1;}
      .mg-task-title{font-size:13px;line-height:20px;overflow-wrap:anywhere;}
      .mg-task-meta{margin-top:3px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;overflow-wrap:anywhere;}
      .mg-meta-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 16px;padding:0 16px 14px;}
      .mg-meta-item{min-width:0;}
      .mg-meta-label{color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:17px;}
      .mg-meta-value{margin-top:2px;font-size:12.5px;line-height:19px;overflow-wrap:anywhere;}
      .mg-pre{box-sizing:border-box;margin:0;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:19px;max-height:420px;overflow-y:auto;}
      .mg-subblock{padding:0 16px 14px;}
      .mg-subblock-title{margin:0 0 6px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:19px;font-weight:500;}
      .mg-chip-list{display:flex;flex-wrap:wrap;gap:6px;}
      .mg-chip{display:inline-flex;align-items:center;padding:2px 8px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11.5px;line-height:18px;}
      .mg-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px;padding:10px 12px;border:.5px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);border-radius:var(--dsw-radius-md);background:color-mix(in srgb, var(--dsw-alias-state-error-primary) 9%, transparent);color:var(--dsw-alias-state-error-primary);font-size:12.5px;line-height:19px;}
      .mg-banner-copy{min-width:0;overflow-wrap:anywhere;}
      .mg-snap-list{display:flex;flex-direction:column;margin:0;padding:0 16px 6px;list-style:none;}
      .mg-snap-row{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:11px 0;}
      .mg-snap-row+.mg-snap-row{border-top:.5px solid var(--dsw-alias-border-l2);}
      .mg-snap-main{min-width:0;}
      .mg-snap-name{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;line-height:19px;overflow-wrap:anywhere;}
      .mg-snap-meta{margin-top:2px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;}
      .mg-snap-side{flex:none;padding-top:1px;}
      .mg-snap-actions{display:flex;flex-wrap:wrap;gap:8px;padding:0 16px 16px;}
      .mg-loading{display:flex;align-items:center;justify-content:center;min-height:220px;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;}
      .mg-footer{margin-top:16px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:18px;overflow-wrap:anywhere;}
      .mg-details summary{cursor:pointer;list-style:none;padding:14px 16px;font-size:13.5px;line-height:20px;font-weight:600;}
      .mg-details summary::-webkit-details-marker{display:none;}
      .mg-details summary::before{content:"▸";display:inline-block;margin-right:8px;color:var(--dsw-alias-label-tertiary);}
      .mg-details[open] summary::before{content:"▾";}
      .mg-details-body{padding:0 16px 14px;}
      .mg-modal-backdrop{box-sizing:border-box;position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:16px;background:color-mix(in srgb, var(--dsw-alias-bg-base) 55%, transparent);backdrop-filter:blur(2px);}
      .mg-modal{box-sizing:border-box;width:min(460px,100%);max-height:calc(100dvh - 32px);overflow-y:auto;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-bg-overlay);box-shadow:var(--dsw-elevation-prominent);padding:20px;}
      .mg-modal-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;}
      .mg-modal-title{margin:0;font-size:16px;line-height:23px;font-weight:600;}
      .mg-dialog-close{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;flex:none;padding:0;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;}
      .mg-dialog-close:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}
      .mg-dialog-close:disabled{cursor:default;opacity:.5;}
      .mg-modal-body{padding-top:12px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:21px;white-space:pre-wrap;overflow-wrap:anywhere;}
      .mg-modal-actions{display:flex;justify-content:flex-end;gap:8px;padding-top:20px;}
      .mg-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:1300;max-width:min(520px,calc(100vw - 24px));box-sizing:border-box;padding:10px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-overlay);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;overflow-wrap:anywhere;}
      .mg-toast[data-tone="good"]{border-color:color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, transparent);}
      .mg-toast[data-tone="bad"]{border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);color:var(--dsw-alias-state-error-primary);}
      @media (max-width:820px){
        .mg-inner{padding:22px 16px 34px;}
        .mg-header{flex-direction:column;align-items:stretch;gap:14px;}
        .mg-header-actions{justify-content:flex-start;}
        .mg-stats{grid-template-columns:repeat(2,minmax(0,1fr));}
        .mg-meta-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
      }
      @media (max-width:520px){
        .mg-stats{grid-template-columns:1fr;}
        .mg-meta-grid{grid-template-columns:1fr;}
        .mg-tabs{gap:18px;overflow-x:auto;}
        .mg-tab{white-space:nowrap;}
        .mg-title{font-size:21px;line-height:29px;}
        .mg-setting{padding:13px 14px;}
        .mg-card-head{padding:13px 14px 9px;}
        .mg-card-body{padding:0 14px 13px;}
        .mg-entry{grid-template-columns:48px minmax(0,1fr);}
        .mg-snap-actions{padding:0 14px 14px;}
      }
    `

    const MEMORY_SECTIONS = [
      ['goal', 'groupGoal'],
      ['constraint', 'groupConstraint'],
      ['preference', 'groupPreference'],
      ['fact', 'groupFact'],
      ['decision', 'groupDecision'],
      ['lesson', 'groupLesson'],
      ['question', 'groupQuestion'],
    ]

    const STATUS_TONES = {
      todo: 'idle',
      doing: 'info',
      blocked: 'warn',
      done: 'good',
      dropped: 'bad',
    }

    const EXTRACTION_STATUS = {
      success: 'statusSuccess',
      nochange: 'statusNochange',
      conflict: 'statusConflict',
      skipped: 'statusSkipped',
      error: 'statusError',
      'dry-run': 'statusDryrun',
    }

    function activeMemoryEntries (memory) {
      const entries = []
      for (const [key] of MEMORY_SECTIONS) {
        const list = Array.isArray(memory?.[key]) ? memory[key] : []
        entries.push(...list.filter((entry) => entry?.status === 'active'))
      }
      return entries
    }

    function archivedMemoryCount (memory) {
      const seen = new Set()
      let count = 0
      for (const value of Object.values(memory || {})) {
        if (!Array.isArray(value)) continue
        for (const entry of value) {
          if (!entry || entry.status === 'active' || seen.has(entry)) continue
          seen.add(entry)
          count += 1
        }
      }
      return count
    }

    function GuardIcon ({ size = 18 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
      h('path', { d: 'M12 3 20 6v5.5c0 4.8-3.2 8-8 9.8-4.8-1.8-8-5-8-9.8V6l8-3Z' }),
      h('path', { d: 'M8 10.5h8M8 13.5h5' }))
    }

    function MemorySidebarIcon ({ size = 18 }) {
      return h(GuardIcon, { size })
    }

    function formatTime (value) {
      if (!value) return '—'
      const date = new Date(value)
      return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString()
    }

    function endpoint (path) {
      try {
        return new URL(path, document.baseURI).href
      } catch {
        return '/' + path
      }
    }

    function errorCode (res, data) {
      if (res.status === 401) return 'authExpired'
      if (res.status === 403 && data?.code === 'expired-token') return 'expired'
      if (res.status === 403) return 'forbidden'
      return data?.code || ''
    }

    async function requestJson (path, options) {
      const res = await fetch(endpoint(path), Object.assign({
        cache: 'no-store',
        credentials: 'same-origin',
      }, options || {}))
      let data = null
      try { data = await res.json() } catch {}
      if (!res.ok || !data || data.ok === false) {
        const error = new Error(data?.error || `${res.status}`)
        error.code = errorCode(res, data)
        throw error
      }
      return data
    }

    function errorText (error, tr, fallbackKey = 'actionFailed') {
      if (!error) return tr(fallbackKey)
      if (error.code === 'authExpired') return tr('authExpired')
      if (error.code === 'expired') return tr('authExpired')
      if (error.code === 'expired-token') return tr('authExpired')
      const byCode = {
        'no-snapshot': 'errorNoSnapshot',
        'snapshot-changed': 'errorSnapshotChanged',
        'confirm-required': 'errorConfirmRequired',
        'invalid-action': 'errorInvalidAction',
        'snapshot-required': 'errorSnapshotRequired',
        'method-not-allowed': 'errorMethod',
        'payload-too-large': 'errorTooLarge',
        'invalid-json': 'errorInvalidJson',
        'internal-error': 'errorInternal',
        'request-aborted': 'errorAborted',
        forbidden: 'authForbidden',
      }
      if (error.code && byCode[error.code]) return tr(byCode[error.code])
      if (!error.message || error.message === 'Failed to fetch') return tr(fallbackKey)
      return error.message
    }

    function reasonLabel (reason, tr) {
      if (reason === 'clear' || reason === 'clear-web') return tr('reasonClear')
      if (reason === 'auto-extract') return tr('reasonAuto')
      if (reason === 'import') return tr('reasonImport')
      return reason || tr('reasonOther')
    }

    function CountPill ({ children, tone }) {
      return h('span', { className: 'mg-pill', 'data-tone': tone }, children)
    }

    function Switch ({ checked, disabled, label, onChange }) {
      return h('button', {
        type: 'button',
        className: 'mg-switch',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-label': label,
        disabled: Boolean(disabled),
        onClick: onChange,
      }, h('span', { className: 'mg-switch-knob' }))
    }

    function Stat ({ label, value, caption }) {
      return h('div', { className: 'mg-stat' },
        h('div', { className: 'mg-stat-label' }, label),
        h('div', { className: 'mg-stat-value' }, value),
        caption ? h('div', { className: 'mg-stat-caption' }, caption) : null)
    }

    function MemoryGroups ({ memory, tr }) {
      const blocks = MEMORY_SECTIONS.map(([key, titleKey]) => {
        const entries = (Array.isArray(memory?.[key]) ? memory[key] : [])
          .filter((entry) => entry?.status === 'active')
        return entries.length ? { key, title: tr(titleKey), entries } : null
      }).filter(Boolean)

      if (!blocks.length) {
        return h('div', { className: 'mg-card mg-empty' }, tr('memoryEmpty'))
      }

      return h('div', { className: 'mg-stack' }, blocks.map((block) =>
        h('section', { className: 'mg-card', key: block.key },
          h('div', { className: 'mg-card-head' },
            h('h3', { className: 'mg-card-title' }, block.title),
            h('span', { className: 'mg-card-count' }, String(block.entries.length))),
          h('div', { className: 'mg-card-body' }, block.entries.map((entry) =>
            h('div', { className: 'mg-entry', key: entry.id },
              h('span', { className: 'mg-entry-id' }, entry.id),
              h('div', { className: 'mg-entry-text' }, entry.text)))))))
    }

    function TasksCard ({ tasks, tr }) {
      if (!Array.isArray(tasks) || tasks.length === 0) {
        return h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' }, h('h3', { className: 'mg-card-title' }, tr('tasksTitle'))),
          h('div', { className: 'mg-empty' }, tr('noTasks')))
      }

      return h('section', { className: 'mg-card' },
        h('div', { className: 'mg-card-head' },
          h('h3', { className: 'mg-card-title' }, tr('tasksTitle')),
          h('span', { className: 'mg-card-count' }, String(tasks.length))),
        h('div', { className: 'mg-card-body' }, tasks.map((task) =>
          h('div', { className: 'mg-task-row', key: task.id },
            h('span', { className: 'mg-task-id' }, task.id),
            h('div', { className: 'mg-task-main' },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                h('span', { className: 'mg-task-title' }, task.title || task.id),
                h(CountPill, { tone: STATUS_TONES[task.status] || 'idle' }, tr('status' + task.status.charAt(0).toUpperCase() + task.status.slice(1)))),
              task.next ? h('div', { className: 'mg-task-meta' }, tr('nextPrefix') + task.next) : null,
              Array.isArray(task.blockers) && task.blockers.length
                ? h('div', { className: 'mg-task-meta' }, tr('blockersPrefix') + task.blockers.join('；'))
                : null)))))
    }

    function ToolsCard ({ tools, tr }) {
      if (!Array.isArray(tools) || tools.length === 0) {
        return h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' }, h('h3', { className: 'mg-card-title' }, tr('toolsTitle'))),
          h('div', { className: 'mg-empty' }, tr('noTools')))
      }
      return h('details', { className: 'mg-card mg-details' },
        h('summary', null, tr('toolsTitle') + ' · ' + tools.length),
        h('div', { className: 'mg-details-body' }, tools.map((tool, index) =>
          h('div', { className: 'mg-entry', key: tool.name + '-' + index },
            h('span', { className: 'mg-entry-id' }, String(index + 1)),
            h('div', { className: 'mg-entry-text' },
              h('div', { style: { fontWeight: 500 } }, tool.name),
              tool.location ? h('div', { className: 'mg-muted' }, tool.location) : null,
              tool.purpose ? h('div', null, tool.purpose) : null)))))
    }

    function MemoryTab ({ state, tr }) {
      const project = state.project
      const archived = archivedMemoryCount(project.memory)
      return h('div', { className: 'mg-stack' },
        h(MemoryGroups, { memory: project.memory, tr }),
        archived > 0 ? h('div', { className: 'mg-archived' }, tr('archivedPrefix') + archived + tr('archivedSuffix')) : null,
        h(TasksCard, { tasks: project.tasks, tr }),
        h(ToolsCard, { tools: project.tools, tr }))
    }

    function Meta ({ label, children }) {
      return h('div', { className: 'mg-meta-item' },
        h('div', { className: 'mg-meta-label' }, label),
        h('div', { className: 'mg-meta-value' }, children))
    }

    function includedChips (included, tr) {
      const items = [
        [tr('includedGoals'), included?.goals || 0],
        [tr('includedConstraints'), included?.constraints || 0],
        [tr('includedTasks'), included?.tasks || 0],
        [tr('includedRecalled'), Array.isArray(included?.recalled) ? included.recalled.length : 0],
        [tr('includedQuestions'), Array.isArray(included?.questions) ? included.questions.length : 0],
      ]
      return items.map(([label, value]) =>
        h(CountPill, { key: label, tone: 'idle' }, label + ' ' + value))
    }

    function idsOf (items) {
      if (!Array.isArray(items)) return ''
      return items.map((item) => {
        if (typeof item === 'string') return item
        if (item && typeof item === 'object') return item.id || item.title || ''
        return ''
      }).filter(Boolean).join(', ')
    }

    function InjectionTab ({ state, tr }) {
      const injection = state.injection
      const extraction = state.extraction
      return h('div', { className: 'mg-stack' },
        h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' }, h('h3', { className: 'mg-card-title' }, tr('injectionTitle'))),
          injection
            ? h(React.Fragment, null,
              h('div', { className: 'mg-meta-grid' },
                h(Meta, { label: tr('injectionAt') }, formatTime(injection.at)),
                h(Meta, { label: tr('injectionTurn') }, injection.turn != null ? String(injection.turn) : '—'),
                h(Meta, { label: tr('injectionChars') }, (injection.chars || 0) + ' ' + tr('charUnit')),
                h(Meta, { label: tr('injectionTokens') }, String(injection.tokens || 0)),
                h(Meta, { label: tr('injectionQuery') }, injection.query || '—'),
                h(Meta, { label: tr('injectionTruncated') }, injection.truncated ? '✓' : '—')),
              h('div', { className: 'mg-subblock' },
                h('div', { className: 'mg-subblock-title' }, tr('includedTitle')),
                h('div', { className: 'mg-chip-list' }, includedChips(injection.included, tr))),
              h('div', { className: 'mg-subblock' },
                h('div', { className: 'mg-subblock-title' }, tr('packetText')),
                h('pre', { className: 'mg-pre' }, injection.text || '')))
            : h('div', { className: 'mg-empty' }, tr('noInjection'))),
        h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' }, h('h3', { className: 'mg-card-title' }, tr('extractionTitle'))),
          extraction
            ? h(React.Fragment, null,
              h('div', { className: 'mg-meta-grid' },
                h(Meta, { label: tr('extractionAt') }, formatTime(extraction.at)),
                h(Meta, { label: tr('extractionTurn') }, extraction.turn != null ? String(extraction.turn) : '—'),
                h(Meta, { label: tr('extractionStatus') }, tr(EXTRACTION_STATUS[extraction.status] || 'statusUnknown')),
                h(Meta, { label: tr('extractionSource') }, extraction.source || '—'),
                h(Meta, { label: tr('extractionReason') }, extraction.reason || '—'),
                h(Meta, { label: tr('extractionAdded') }, String(Array.isArray(extraction.added) ? extraction.added.length : 0)),
                h(Meta, { label: tr('extractionUpdated') }, String(Array.isArray(extraction.updatedTasks) ? extraction.updatedTasks.length : 0)),
                h(Meta, { label: tr('extractionSkipped') }, String(Array.isArray(extraction.skipped) ? extraction.skipped.length : 0))),
              idsOf(extraction.added) || idsOf(extraction.updatedTasks)
                ? h('div', { className: 'mg-subblock' },
                  h('div', { className: 'mg-subblock-title' }, tr('extractionAdded') + ' / ' + tr('extractionUpdated')),
                  h('div', { className: 'mg-chip-list' },
                    (idsOf(extraction.added) + (idsOf(extraction.updatedTasks) ? ', ' + idsOf(extraction.updatedTasks) : '')).split(', ').filter(Boolean).map((id) => h('span', { className: 'mg-chip', key: id }, id))))
                : null)
            : h('div', { className: 'mg-empty' }, tr('noExtraction'))))
    }

    function SnapshotTab ({ state, tr, onRollback, onClear, busy }) {
      const snapshots = Array.isArray(state.snapshots) ? state.snapshots : []
      const total = Number.isFinite(state.snapshotTotal) ? state.snapshotTotal : snapshots.length
      return h('div', { className: 'mg-stack' },
        h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' },
            h('h3', { className: 'mg-card-title' }, tr('snapshotRecentTitle')),
            h('span', { className: 'mg-card-count' }, total > snapshots.length ? snapshots.length + ' / ' + total : String(total))),
          h('div', { className: 'mg-subblock' }, h('div', { className: 'mg-muted' }, tr('snapshotsHint'))),
          snapshots.length
            ? h('ul', { className: 'mg-snap-list' }, snapshots.map((snap, index) =>
              h('li', { className: 'mg-snap-row', key: snap.name },
                h('div', { className: 'mg-snap-main' },
                  h('div', { className: 'mg-snap-name' }, snap.name),
                  h('div', { className: 'mg-snap-meta' }, reasonLabel(snap.reason, tr) + ' · ' + formatTime(snap.createdAt))),
                index === 0
                  ? h('div', { className: 'mg-snap-side' }, h(CountPill, { tone: 'info' }, tr('snapshotLatest')))
                  : null)))
            : h('div', { className: 'mg-empty' }, tr('noSnapshots')),
          h('div', { className: 'mg-snap-actions' },
            h('button', {
              type: 'button',
              className: 'mg-btn mg-btn-danger',
              disabled: Boolean(busy) || snapshots.length === 0,
              onClick: () => onRollback(snapshots[0]),
            }, tr('rollbackLatest')),
            h('button', {
              type: 'button',
              className: 'mg-btn mg-btn-danger',
              disabled: Boolean(busy),
              onClick: onClear,
            }, tr('clearMemory')))),
        h('div', { className: 'mg-muted' }, tr('clearMemoryHint')))
    }

    function DataTab ({ tr, busy, onChooseFile, onExport }) {
      return h('div', { className: 'mg-stack' },
        h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' },
            h('h3', { className: 'mg-card-title' }, tr('importSectionTitle'))),
          h('div', { className: 'mg-subblock' },
            h('div', { className: 'mg-muted', style: { marginBottom: '10px' } }, tr('importHint')),
            h('button', {
              type: 'button',
              className: 'mg-btn mg-btn-primary',
              disabled: Boolean(busy),
              onClick: onChooseFile,
            }, tr('chooseFile')))),
        h('section', { className: 'mg-card' },
          h('div', { className: 'mg-card-head' },
            h('h3', { className: 'mg-card-title' }, tr('exportSectionTitle'))),
          h('div', { className: 'mg-subblock' },
            h('div', { className: 'mg-muted', style: { marginBottom: '10px' } }, tr('exportHint')),
            h('button', {
              type: 'button',
              className: 'mg-btn',
              disabled: Boolean(busy),
              onClick: onExport,
            }, tr('exportButton')))),
        h('div', { className: 'mg-muted' }, tr('dataPrivacy')))
    }

    function ConfirmDialog ({
      title,
      body,
      cancelLabel,
      confirmLabel,
      danger,
      busy,
      onCancel,
      onConfirm,
      tr,
    }) {
      const rootRef = useRef(null)
      const cancelRef = useRef(null)
      const cancelRefStable = useRef(onCancel)
      const busyRef = useRef(Boolean(busy))
      cancelRefStable.current = onCancel
      busyRef.current = Boolean(busy)

      useEffect(() => {
        const previous = document.activeElement
        const timer = window.setTimeout(() => {
          if (cancelRef.current) cancelRef.current.focus()
        }, 0)
        const onKeyDown = (event) => {
          const root = rootRef.current
          if (!root) return
          if (event.key === 'Escape') {
            if (!busyRef.current) {
              event.preventDefault()
              cancelRefStable.current()
            }
            return
          }
          if (event.key !== 'Tab') return
          const focusable = Array.from(root.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'))
          if (!focusable.length) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          window.clearTimeout(timer)
          document.removeEventListener('keydown', onKeyDown)
          if (previous && typeof previous.focus === 'function') previous.focus()
        }
      }, [])

      return h('div', {
        className: 'mg-modal-backdrop',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && !busy) onCancel()
        },
      },
      h('div', {
        className: 'mg-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'mg-dialog-title',
        'aria-describedby': 'mg-dialog-body',
        ref: rootRef,
      },
      h('div', { className: 'mg-modal-head' },
        h('h2', { className: 'mg-modal-title', id: 'mg-dialog-title' }, title),
        h('button', {
          type: 'button',
          className: 'mg-dialog-close',
          'aria-label': tr('close'),
          disabled: Boolean(busy),
          onClick: onCancel,
        }, '×')),
      h('div', { className: 'mg-modal-body', id: 'mg-dialog-body' }, body),
      h('div', { className: 'mg-modal-actions' },
        h('button', {
          type: 'button',
          className: 'mg-btn',
          disabled: Boolean(busy),
          onClick: onCancel,
          ref: cancelRef,
        }, cancelLabel),
        h('button', {
          type: 'button',
          className: 'mg-btn ' + (danger ? 'mg-btn-danger' : 'mg-btn-primary'),
          disabled: Boolean(busy),
          onClick: onConfirm,
        }, busy ? tr('working') : confirmLabel))))
    }

    function MemoryPage ({ t, useDocumentPortal }) {
      const tr = typeof t === 'function' ? t : (key) => key
      const Portal = useDocumentPortal()
      const [state, setState] = useState(null)
      const [loading, setLoading] = useState(true)
      const [refreshing, setRefreshing] = useState(false)
      const [error, setError] = useState(null)
      const [tab, setTab] = useState('memory')
      const [pending, setPending] = useState('')
      const [dialog, setDialog] = useState(null)
      const [toast, setToast] = useState(null)
      const fileInputRef = useRef(null)

      const load = useCallback(async (silent) => {
        if (silent) setRefreshing(true)
        else setLoading(true)
        setError(null)
        try {
          const data = await requestJson('memory-guard/state')
          setState(data.state)
        } catch (err) {
          setError(err)
        } finally {
          setLoading(false)
          setRefreshing(false)
        }
      }, [])

      useEffect(() => {
        load(false)
      }, [load])

      useEffect(() => {
        if (!toast) return
        const timer = window.setTimeout(() => setToast(null), 3600)
        return () => window.clearTimeout(timer)
      }, [toast])

      const showToast = useCallback((message, tone) => {
        setToast({ message, tone: tone || 'good' })
      }, [])

      const runAction = useCallback(async (action, extra) => {
        if (!state || pending) return { ok: false }
        setPending(action)
        try {
          const data = await requestJson('memory-guard/action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(Object.assign({ action, token: state.token }, extra || {})),
          })
          setState(data.state)
          setError(null)
          return { ok: true, state: data.state }
        } catch (err) {
          showToast(errorText(err, tr, 'actionFailed'), 'bad')
          return { ok: false, error: err }
        } finally {
          setPending('')
        }
      }, [pending, showToast, state, tr])

      const initialize = useCallback(async () => {
        const result = await runAction('init')
        if (result.ok) {
          showToast(tr('noticeInit'), 'good')
          setTab('memory')
        }
      }, [runAction, showToast, tr])

      const askClear = useCallback(() => setDialog({ type: 'clear' }), [])
      const askRollback = useCallback((snapshot) => {
        if (snapshot) setDialog({ type: 'rollback', snapshot: snapshot.name })
      }, [])
      const closeDialog = useCallback(() => setDialog(null), [])

      const chooseImport = useCallback(() => {
        if (fileInputRef.current) fileInputRef.current.click()
      }, [])

      const exportBackup = useCallback(async () => {
        if (!state || pending) return
        setPending('export')
        try {
          const data = await requestJson('memory-guard/export')
          if (!data || !data.export) throw new Error(tr('exportFailed'))
          const blob = new Blob([`${JSON.stringify(data.export, null, 2)}\n`], { type: 'application/json' })
          const url = URL.createObjectURL(blob)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = `memory-guard-export-${new Date().toISOString().slice(0, 10)}.json`
          anchor.style.display = 'none'
          document.body.appendChild(anchor)
          anchor.click()
          anchor.remove()
          window.setTimeout(() => URL.revokeObjectURL(url), 2000)
          showToast(tr('noticeExport'), 'good')
        } catch (err) {
          showToast(errorText(err, tr, 'exportFailed'), 'bad')
        } finally {
          setPending('')
        }
      }, [pending, showToast, state, tr])

      const pickImportFile = useCallback(async (event) => {
        const target = event.currentTarget
        const file = target.files && target.files[0]
        target.value = ''
        if (!file) return
        if (file.size > MAX_IMPORT_FILE) {
          showToast(tr('importTooLarge'), 'bad')
          return
        }
        let parsed
        try {
          parsed = JSON.parse(await file.text())
        } catch {
          showToast(tr('importInvalidJson'), 'bad')
          return
        }
        const files = parsed && parsed.files
        const validFiles = files && typeof files === 'object'
          && typeof files['MEMORY.md'] === 'string'
          && typeof files['tasks.yaml'] === 'string'
          && typeof files['tools.md'] === 'string'
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
          || (parsed.kind != null && parsed.kind !== 'memory-guard-export')
          || !validFiles) {
          showToast(tr('importInvalidShape'), 'bad')
          return
        }
        setDialog({ type: 'import', filename: file.name, payload: parsed })
      }, [showToast, tr])

      const confirmDialog = useCallback(async () => {
        if (!dialog) return
        if (dialog.type === 'import') {
          const result = await runAction('import', { confirm: true, package: dialog.payload })
          setDialog(null)
          if (result.ok) {
            showToast(tr('noticeImport'), 'good')
            setTab('memory')
          }
          return
        }
        const action = dialog.type === 'clear' ? 'clear' : 'rollback'
        const extra = dialog.type === 'rollback'
          ? { confirm: true, snapshot: dialog.snapshot }
          : { confirm: true }
        const result = await runAction(action, extra)
        setDialog(null)
        if (result.ok) {
          showToast(tr(action === 'clear' ? 'noticeClear' : 'noticeRollback'), 'good')
        }
      }, [dialog, runAction, showToast, tr])

      const project = state?.project
      const counts = project?.counts || {}
      const injection = state?.injection
      const tokens = injection?.tokens || 0
      const activeMemoryCount = activeMemoryEntries(project?.memory).length
      const fileFlags = project?.files
      const blankFlags = project?.blank || {}
      const allMissing = Boolean(fileFlags && fileFlags.memory === false && fileFlags.tasks === false && fileFlags.tools === false)
      const hasMissingOrBlank = Boolean(fileFlags && (
        fileFlags.memory === false || fileFlags.tasks === false || fileFlags.tools === false
        || blankFlags.memory || blankFlags.tasks || blankFlags.tools
      ))
      const needsInit = Boolean(project && (!project.initialized || hasMissingOrBlank))
      const isFresh = Boolean(project && !project.initialized && allMissing)
      const tabItems = [
        ['memory', 'tabMemory'],
        ['injection', 'tabInjection'],
        ['snapshots', 'tabSnapshots'],
        ['data', 'tabData'],
      ]
      const focusTab = (key) => {
        const node = document.getElementById('mg-tab-' + key)
        if (node && typeof node.focus === 'function') node.focus()
      }
      const onTabKeyDown = (event, index) => {
        let next = index
        if (event.key === 'ArrowRight') next = (index + 1) % tabItems.length
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabItems.length) % tabItems.length
        else if (event.key === 'Home') next = 0
        else if (event.key === 'End') next = tabItems.length - 1
        else return
        event.preventDefault()
        const key = tabItems[next][0]
        setTab(key)
        focusTab(key)
      }

      const dialogNode = dialog
        ? h(ConfirmDialog, {
          title: tr(dialog.type === 'clear'
            ? 'clearConfirmTitle'
            : dialog.type === 'rollback' ? 'rollbackConfirmTitle' : 'importConfirmTitle'),
          body: dialog.type === 'clear'
            ? tr('clearConfirmBody')
            : dialog.type === 'rollback'
              ? tr('rollbackConfirmBody') + '\n' + dialog.snapshot
              : tr('importConfirmBody') + '\n' + dialog.filename,
          cancelLabel: tr('cancel'),
          confirmLabel: tr(dialog.type === 'clear'
            ? 'confirmClear'
            : dialog.type === 'rollback' ? 'confirmRollback' : 'confirmImport'),
          danger: true,
          busy: Boolean(pending),
          onCancel: closeDialog,
          onConfirm: confirmDialog,
          tr,
        })
        : null

      return h(React.Fragment, null,
        h('style', null, CSS),
        h('input', {
          ref: fileInputRef,
          type: 'file',
          accept: '.json,application/json',
          style: { display: 'none' },
          tabIndex: -1,
          'aria-hidden': 'true',
          onChange: pickImportFile,
        }),
        h('div', { className: 'mg-page' },
          h('div', { className: 'mg-inner' },
            h('header', { className: 'mg-header' },
              h('div', { className: 'mg-heading' },
                h('h1', { className: 'mg-title' }, h(GuardIcon, { size: 24 }), h('span', null, tr('pageTitle'))),
                h('p', { className: 'mg-subtitle' }, tr('pageSubtitle'))),
              h('div', { className: 'mg-header-actions' },
                h('button', {
                  type: 'button',
                  className: 'mg-btn',
                  disabled: loading || refreshing || Boolean(pending),
                  onClick: () => load(true),
                }, refreshing ? tr('refreshing') : tr('refresh')))),
            error
              ? h('div', { className: 'mg-banner', role: 'alert' },
                h('div', { className: 'mg-banner-copy' }, errorText(error, tr, 'loadError')),
                h('button', {
                  type: 'button',
                  className: 'mg-btn mg-btn-ghost',
                  onClick: () => load(false),
                }, tr('retry')))
              : null,
            !state && loading
              ? h('div', { className: 'mg-loading' }, tr('loading'))
              : null,
            state
              ? h(React.Fragment, null,
                needsInit
                  ? h('section', { className: 'mg-card', style: { marginTop: '14px' } },
                    h('div', { className: 'mg-card-head' },
                      h('h3', { className: 'mg-card-title' },
                        tr(isFresh ? 'notInitializedTitle' : 'missingFilesTitle'))),
                    h('div', { className: 'mg-subblock' },
                      h('div', { className: 'mg-muted', style: { marginBottom: '10px' } },
                        tr(isFresh ? 'notInitializedHint' : 'missingFilesHint')),
                      h('button', {
                        type: 'button',
                        className: 'mg-btn mg-btn-primary',
                        disabled: Boolean(pending),
                        onClick: initialize,
                      }, tr(isFresh ? 'initMemory' : 'initMissingFiles'))))
                  : null,
                h('div', { className: 'mg-stats' },
                  h(Stat, { label: tr('memoryStat'), value: String(activeMemoryCount), caption: tr('memoryTitle') }),
                  h(Stat, { label: tr('taskStat'), value: String(counts.tasks || 0), caption: tr('tasksTitle') }),
                  h(Stat, {
                    label: tr('injectionStat'),
                    value: injection ? (injection.chars || 0) + ' ' + tr('charUnit') : tr('noInjectionShort'),
                    caption: injection ? formatTime(injection.at) : tr('noInjectionShort'),
                  }),
                  h(Stat, { label: tr('tokenStat'), value: injection ? String(tokens) : tr('noInjectionShort'), caption: injection ? tr('tokenUnit') : tr('noInjectionShort') })),
                h('div', { className: 'mg-tabs', role: 'tablist', 'aria-label': tr('pageTitle') },
                  tabItems.map(([key, labelKey], index) =>
                    h('button', {
                      key,
                      id: 'mg-tab-' + key,
                      type: 'button',
                      role: 'tab',
                      className: 'mg-tab',
                      'aria-selected': tab === key ? 'true' : 'false',
                      'aria-controls': 'mg-panel-' + key,
                      tabIndex: tab === key ? 0 : -1,
                      onKeyDown: (event) => onTabKeyDown(event, index),
                      onClick: () => setTab(key),
                    }, tr(labelKey)))),
                h('div', {
                  className: 'mg-content',
                  role: 'tabpanel',
                  id: 'mg-panel-' + tab,
                  'aria-labelledby': 'mg-tab-' + tab,
                },
                  tab === 'memory' ? h(MemoryTab, { state, tr }) : null,
                  tab === 'injection' ? h(InjectionTab, { state, tr }) : null,
                  tab === 'snapshots' ? h(SnapshotTab, {
                    state,
                    tr,
                    onRollback: askRollback,
                    onClear: askClear,
                    busy: Boolean(pending),
                  }) : null,
                  tab === 'data' ? h(DataTab, {
                    tr,
                    busy: Boolean(pending),
                    onChooseFile: chooseImport,
                    onExport: exportBackup,
                  }) : null),
                h('div', { className: 'mg-footer' }, tr('memoryPath') + (project?.dir || '—')))
              : null,
          h('div', { style: { height: '20px' } }))),
        (dialogNode || toast) ? h(Portal, null, dialogNode, toast
          ? h('div', { className: 'mg-toast', 'data-tone': toast.tone, role: toast.tone === 'bad' ? 'alert' : 'status' }, toast.message)
          : null)
          : null)
    }

    const inject = ['slots', 'locale']

    function apply (ctx) {
      ctx.effect(() => ctx.locale.register(NS, COPY), 'memory-guard-dsh: locale')
      const t = ctx.locale.bind(NS)

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: 'memory-guard',
        order: 30,
        label: () => t('panelLabel'),
      }, MemorySidebarIcon))

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: 'memory-guard',
        locale: NS,
      }, MemoryPage))
    }

    return { inject, apply }
  },
})
