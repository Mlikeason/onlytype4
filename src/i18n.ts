import type {
  FontFamilyId,
  Language,
  MoodId,
  ThemeId,
} from './types';
import type { AmbientTrackId } from './audio/ambientEngine';
import type { KeystrokeProfileId } from './audio/keystrokeEngine';

/**
 * Counts CJK characters individually and Latin words by whitespace.
 */
export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjkMatches = trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const withoutCjk = trimmed
    .replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ')
    .trim();
  const latinCount = withoutCjk ? withoutCjk.split(/\s+/).length : 0;
  return cjkCount + latinCount;
}

export function formatRelativeTime(ts: number, lang: Language): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return lang === 'zh' ? '刚刚' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'zh' ? `${diffMin} 分钟前` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'zh' ? `${diffHr} 小时前` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return lang === 'zh' ? `${diffDays} 天前` : `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export interface UIStrings {
  intro: {
    subtitle: string;
    cue: string;
    beginBtn: string;
    silentBtn: string;
    hint: string;
  };
  editor: {
    placeholder: string;
    resizeTitle: string;
    fixTypos: string;
    polishRhythm: string;
  };
  topBar: {
    fixTypos: string;
    polish: string;
    undo: string;
    fixSelectionTitle: string;
    fixPieceTitle: string;
    polishSelectionTitle: string;
    polishPieceTitle: string;
    undoTitle: string;
    muteTitle: string;
    unmuteTitle: string;
    switchLangLabel: string;
    switchLangTitle: string;
  };
  rail: {
    atmosphere: string;
    typography: string;
    ambient: string;
    keystroke: string;
    fullscreen: string;
    exitFullscreen: string;
    companion: string;
    companionPure: string;
    newPiece: string;
    drafts: string;
    cloudSync: string;
    exportImport: string;
  };
  sync: {
    title: string;
    statuses: {
      disconnected: string;
      connecting: string;
      'needs-reauth': string;
      connected: string;
      syncing: string;
      error: string;
    };
    disconnectedHint: string;
    connectBtn: string;
    saveAndConnectBtn: string;
    editClientIdBtn: string;
    cancelEditBtn: string;
    clientIdLabel: string;
    clientIdPlaceholder: string;
    setupGuide: (origin: string) => string;
    needsReauthHint: string;
    reconnectBtn: string;
    signOutBtn: string;
    syncNowBtn: string;
    openInDrive: string;
    syncedCount: (n: number) => string;
    lastSyncedLabel: string;
    neverSynced: string;
    backupSectionTitle: string;
    exportBackupBtn: string;
    importBackupBtn: string;
    backupNoticeImported: (added: number, updated: number) => string;
    backupNoticeNoChanges: string;
  };
  popovers: {
    atmosphereTitle: string;
    scenesCount: (n: number) => string;
    typographyTitle: string;
    textSize: string;
    ambientTitle: string;
    playing: string;
    silent: string;
    silenceOption: string;
    silenceSub: string;
    keystrokeTitle: string;
    clickToPreview: string;
    mutedKeys: string;
    mutedKeysSub: string;
    documentTitle: string;
    downloadTxt: string;
    downloadMd: string;
    printPdf: string;
    importFile: string;
  };
  companion: {
    title: string;
    active: string;
    pureMode: string;
    settingsAria: string;
    engineHint: string;
    providers: { local: string; openai: string; gemini: string };
    apiKey: string;
    baseUrl: string;
    model: string;
    fetchModels: string;
    fetching: string;
    privacyGemini: string;
    privacyDefault: string;
    done: string;
    pureEmptyPrefix: string;
    pureEmptyBody: string;
    wakeBtn: string;
    tabs: { sense: string; nudge: string; reader: string; polish: string };
    moodTintTitle: string;
    moodTintSub: string;
    soundDriftTitle: string;
    soundDriftActiveSub: string;
    soundDriftInactiveSub: string;
    nudgeHint: string;
    nudgeListening: string;
    nudgeAnother: string;
    nudgeOffer: string;
    nudgeShortcut: string;
    readerHint: string;
    readerReading: string;
    readerAgain: string;
    readerBtn: string;
    readerTitleLabel: string;
    saved: string;
    useTitleTags: string;
    saveTagsOnly: string;
    polishTargetLabel: string;
    polishTargetSelection: (n: number) => string;
    polishTargetWhole: string;
    polishPreservesVoice: string;
    fixTypos: string;
    polishRhythm: string;
    refining: string;
    undoLastEdit: string;
  };
  whispers: {
    listening: string;
    anotherQuestion: string;
    dismiss: string;
    refining: string;
    undo: string;
    restored: string;
  };
  drafts: {
    title: string;
    subtitle: string;
    syncedToDrive: (email: string) => string;
    reconnectDrive: string;
    connectDrive: string;
    newPiece: string;
    close: string;
    untitled: string;
    emptySnippet: string;
    deleteDraft: string;
    wordCount: (n: number) => string;
  };
  bottom: {
    words: (n: number) => string;
    chars: (n: number) => string;
    minRead: (m: number) => string;
    savedLocally: string;
    driveSynced: string;
    driveSyncing: string;
    reconnectDrive: string;
  };
  themes: Record<ThemeId, { name: string; tagline: string }>;
  fontCategories: Record<FontFamilyId, string>;
  ambientTracks: Record<Exclude<AmbientTrackId, 'off'>, { name: string; subtitle: string }>;
  keystrokeProfiles: Record<Exclude<KeystrokeProfileId, 'off'>, { name: string; subtitle: string }>;
  moods: Record<MoodId, { label: string; description: string }>;
}

export const STRINGS: Record<Language, UIStrings> = {
  zh: {
    intro: {
      subtitle: '',
      cue: '戴上耳机，感受敲击',
      beginBtn: '开始写作',
      silentBtn: '',
      hint: '按回车开始',
    },
    editor: {
      placeholder: '从这里开始...',
      resizeTitle: '拖拽调整栏宽',
      fixTypos: '纠错',
      polishRhythm: '润色',
    },
    topBar: {
      fixTypos: '纠错',
      polish: '润色',
      undo: '撤销',
      fixSelectionTitle: '修正选中段落的错别字与空格',
      fixPieceTitle: '修正全文的错别字与空格',
      polishSelectionTitle: '轻柔润色选中段落的语流节奏',
      polishPieceTitle: '轻柔润色全文语流节奏',
      undoTitle: '撤销上一次 AI 修改 (⌘Z / Ctrl+Z)',
      muteTitle: '一键静音所有声音',
      unmuteTitle: '恢复声音',
      switchLangLabel: 'EN',
      switchLangTitle: 'Switch to English',
    },
    rail: {
      atmosphere: '氛围主题',
      typography: '字体排版',
      ambient: '环境背景音',
      keystroke: '打字机音效',
      fullscreen: '全屏沉浸',
      exitFullscreen: '退出全屏',
      companion: '静默助手',
      companionPure: '静默助手（纯净模式）',
      newPiece: '新建空白稿',
      drafts: '本地草稿箱',
      cloudSync: 'Google Drive 同步',
      exportImport: '导出与导入',
    },
    sync: {
      title: 'Google Drive',
      statuses: {
        disconnected: '未连接',
        connecting: '连接中...',
        'needs-reauth': '需重新授权',
        connected: '已连接',
        syncing: '同步中...',
        error: '异常',
      },
      disconnectedHint:
        '直连你的 Google Drive，在云端自动创建「OnlyType」文件夹并双向同步所有 .md 文稿，电脑、手机和所有浏览器均可实时互通。',
      connectBtn: '连接 Google Drive',
      saveAndConnectBtn: '保存并连接 Google Drive',
      editClientIdBtn: '修改 Client ID',
      cancelEditBtn: '取消',
      clientIdLabel: 'Google OAuth Client ID',
      clientIdPlaceholder: 'xxxx.apps.googleusercontent.com',
      setupGuide: (origin) =>
        `获取方法：Google Cloud Console 启用 Google Drive API → 创建「Web 应用」OAuth 客户端 ID，并在「已获授权的 JavaScript 来源」填入 ${origin}`,
      needsReauthHint: 'Google 登录凭证已过期，点一次即可恢复自动同步。',
      reconnectBtn: '重新授权 Google Drive',
      signOutBtn: '退出账号',
      syncNowBtn: '立即同步',
      openInDrive: '在 Google Drive 中打开',
      syncedCount: (n) => `${n} 篇已同步`,
      lastSyncedLabel: '上次同步：',
      neverSynced: '尚未同步',
      backupSectionTitle: '离线整库备份',
      exportBackupBtn: '导出全部备份 (.json)',
      importBackupBtn: '导入备份恢复 (.json)',
      backupNoticeImported: (added, updated) => `已导入备份：新增 ${added} 篇，更新 ${updated} 篇。`,
      backupNoticeNoChanges: '备份中的文稿均已是最新版本。',
    },
    popovers: {
      atmosphereTitle: '氛围场景',
      scenesCount: (n) => `${n} 种场景`,
      typographyTitle: '字体与字号',
      textSize: '字号',
      ambientTitle: '环境背景音',
      playing: '播放中',
      silent: '已静音',
      silenceOption: '完全静音',
      silenceSub: '关闭背景环境音',
      keystrokeTitle: '打字机音效',
      clickToPreview: '点击试听',
      mutedKeys: '按键静音',
      mutedKeysSub: '无敲击音效',
      documentTitle: '文稿操作',
      downloadTxt: '导出纯文本',
      downloadMd: '导出 Markdown',
      printPdf: '打印 / 另存为 PDF',
      importFile: '导入本地文本',
    },
    companion: {
      title: '静默助手',
      active: '已开启',
      pureMode: '纯净模式',
      settingsAria: 'AI 引擎设置',
      engineHint: '内置本地模式无需配置即可使用，也可接入你自己的大模型 Key。',
      providers: { local: '本地内置', openai: 'OpenAI 兼容', gemini: 'Gemini' },
      apiKey: 'API Key',
      baseUrl: 'Base URL',
      model: '模型 ID',
      fetchModels: '拉取可用模型',
      fetching: '获取中...',
      privacyGemini: '请使用小写模型 ID（如 gemini-3.8-flash），仅保存在本地浏览器。',
      privacyDefault: '所有配置仅保存在当前浏览器的本地存储中。',
      done: '完成',
      pureEmptyPrefix: '纯净模式',
      pureEmptyBody: '已开启。所有情绪感知、提问轻推与润色工具已完全休眠——此刻只有你和键盘。',
      wakeBtn: '唤醒静默助手',
      tabs: { sense: '感知', nudge: '轻推', reader: '读者', polish: '润色' },
      moodTintTitle: '情绪色温微调',
      moodTintSub: '随文字情绪极其缓慢地叠加一层柔和光晕',
      soundDriftTitle: '环境音随心流转',
      soundDriftActiveSub: '写到不同情绪时轻柔切换背景音景',
      soundDriftInactiveSub: '开启环境背景音后即可跟随情绪流转',
      nudgeHint: '思路卡壳时，给你一句温柔的提问——绝不替你代写正文。',
      nudgeListening: '正在倾听...',
      nudgeAnother: '换一个提问',
      nudgeOffer: '给我一句轻推提问',
      nudgeShortcut: '快捷键：⌘J / Ctrl+J',
      readerHint: '写完后充当一位不评判、不说教的安静读者，并提炼标题与标签。',
      readerReading: '正在静静阅读...',
      readerAgain: '再读一遍',
      readerBtn: '读一读我的文字',
      readerTitleLabel: '建议标题：',
      saved: '已保存',
      useTitleTags: '采用标题和标签',
      saveTagsOnly: '仅保存标签',
      polishTargetLabel: '作用范围：',
      polishTargetSelection: (n) => `已选片段（${n} 字符）`,
      polishTargetWhole: '整篇文章',
      polishPreservesVoice: '。保留你的原话风格，改后可随时撤销。',
      fixTypos: '校正错别字',
      polishRhythm: '轻柔润色',
      refining: '正在轻柔修订正文...',
      undoLastEdit: '撤销上一次修改',
    },
    whispers: {
      listening: '正在倾听...',
      anotherQuestion: '换一句提问',
      dismiss: '关闭',
      refining: '正在轻柔修订...',
      undo: '撤销',
      restored: '已还原修改前的文字。',
    },
    drafts: {
      title: '草稿箱',
      subtitle: '仅保存在当前浏览器本地',
      syncedToDrive: (email) => `已同步至 Google Drive（${email}）`,
      reconnectDrive: 'Google Drive 需重新授权 · 点击恢复',
      connectDrive: '连接 Google Drive',
      newPiece: '新建文稿',
      close: '关闭',
      untitled: '未命名随笔',
      emptySnippet: '空白页面...',
      deleteDraft: '删除草稿',
      wordCount: (n) => `${n} 字`,
    },
    bottom: {
      words: (n) => `${n} 字`,
      chars: (n) => `${n} 字符`,
      minRead: (m) => `约 ${m} 分钟读完`,
      savedLocally: '已本地保存',
      driveSynced: 'Google Drive 已同步',
      driveSyncing: 'Google Drive 同步中...',
      reconnectDrive: '恢复 Google Drive 同步',
    },
    themes: {
      'white-mist': { name: '白雾晨光', tagline: '经典柔和珍珠白地平线' },
      chromotherapy: { name: '色彩疗愈', tagline: '缓慢流转的舒缓色调' },
      'warm-parchment': { name: '暖棉纸张', tagline: '温润的旧纸张质感' },
      'nordic-snow': { name: '北欧雪原', tagline: '静谧飘落的细雪微光' },
      'coastal-dawn': { name: '海岸拂晓', tagline: '淡杏微霞与海雾灰蓝' },
      'forest-fog': { name: '林间薄雾', tagline: '鼠尾草绿的静谧呼吸' },
      'midnight-sky': { name: '午夜星空', tagline: '深靛夜幕与微弱星芒' },
      'obsidian-studio': { name: '黑曜石室', tagline: '沉静柔哑的深夜炭黑' },
    },
    fontCategories: {
      'eb-garamond': '文学衬线',
      lora: '书卷衬线',
      inter: '纯净无衬线',
      'ibm-plex-mono': '现代等宽',
      'courier-prime': '经典打字机',
    },
    ambientTracks: {
      'felt-piano': { name: '毛毡琴音', subtitle: '缓慢呼吸的极简旋律与温暖混响' },
      'omm-drift': { name: 'Omm 漂浮和弦', subtitle: '温暖绵长的冥想氛围铺底' },
      'midnight-rain': { name: '午夜细雨', subtitle: '层叠雨幕与零星水滴声' },
      'distant-ocean': { name: '远方海浪', subtitle: '缓慢起伏的潮汐涌动' },
      'night-train': { name: '夜行列车', subtitle: '车厢低鸣与轻柔铁轨节奏' },
      'alpine-wind': { name: '高山微风', subtitle: '掠过山脊的清透空气声' },
      'warm-hearth': { name: '壁炉微火', subtitle: '低沉炭火暖意与轻柔木爆声' },
      'crystal-bowls': { name: '水晶颂钵', subtitle: '空灵回荡的泛音共鸣' },
      'summer-night': { name: '夏夜虫鸣', subtitle: '微凉晚风与远处轻声虫吟' },
      'dusk-reverie': { name: '暮光琴弦', subtitle: '温柔钢琴与暖色管弦的电影感长音' },
    },
    keystrokeProfiles: {
      'omm-crisp': { name: 'Omm 清脆原声', subtitle: '极干爽的纸张触点声，毫无拖沓与沉闷感' },
      'silver-reed': { name: '银翼轻脆', subtitle: '轻盈便携机械铁杆落墨，明亮利落' },
      'ivory-click': { name: '象牙键帽', subtitle: '精密陶瓷感拨片点按与干脆微回弹' },
      'bamboo-tick': { name: '翠竹清击', subtitle: '禅意空灵的干竹轻敲声，通透不粘手' },
      'crystal-tap': { name: '晶石微响', subtitle: '极脆触感伴随柔和五声音阶玻璃泛音' },
      'vintage-olivetti': { name: '经典 Olivetti', subtitle: '清脆机械敲击与压纸滚筒声' },
      'remington-heavy': { name: '厚重 Remington', subtitle: '沉稳铸铁击键与机械拨杆声' },
      'underwood-crisp': { name: '清脆 Underwood', subtitle: '利落钢片弹击与紧实滚筒声' },
      'royal-portable': { name: '便携 Royal', subtitle: '轻快双段回弹的紧凑键感' },
      'hermes-precision': { name: '精密 Hermes 3000', subtitle: '瑞士打字机般的清亮脆响' },
    },
    moods: {
      stillness: { label: '宁静', description: '从容、留白、不疾不徐的内在节奏' },
      warmth: { label: '温暖', description: '柔软、踏实、带着阳光或炉火的温度' },
      melancholy: { label: '微澜', description: '绵长思绪与雨落窗前般的轻叹' },
      nocturne: { label: '夜曲', description: '深夜独处时澄澈而私密的心境' },
      clarity: { label: '澄明', description: '思路清晰、空气清冽、步伐笃定' },
      wonder: { label: '遐思', description: '望向远方地平线时的好奇与舒展' },
      tension: { label: '紧绷', description: '思绪涌动急切，正在寻找落脚点' },
    },
  },
  en: {
    intro: {
      subtitle: '',
      cue: 'Put on headphones, feel every keystroke',
      beginBtn: 'Begin Writing',
      silentBtn: '',
      hint: 'Press Enter to begin',
    },
    editor: {
      placeholder: 'Just begin...',
      resizeTitle: 'Drag to adjust column width',
      fixTypos: 'Fix typos',
      polishRhythm: 'Polish rhythm',
    },
    topBar: {
      fixTypos: 'Fix typos',
      polish: 'Polish',
      undo: 'Undo',
      fixSelectionTitle: 'Fix typos in selection',
      fixPieceTitle: 'Fix typos across piece',
      polishSelectionTitle: 'Polish rhythm of selection',
      polishPieceTitle: 'Polish rhythm of piece',
      undoTitle: 'Undo last AI edit (⌘Z / Ctrl+Z)',
      muteTitle: 'Mute all sound',
      unmuteTitle: 'Unmute sound',
      switchLangLabel: '中',
      switchLangTitle: '切换为中文界面',
    },
    rail: {
      atmosphere: 'Atmosphere',
      typography: 'Typography',
      ambient: 'Ambient Sound',
      keystroke: 'Typewriter Sound',
      fullscreen: 'Fullscreen',
      exitFullscreen: 'Exit Fullscreen',
      companion: 'Quiet Companion',
      companionPure: 'Quiet Companion (Pure Mode)',
      newPiece: 'New Piece',
      drafts: 'Drafts',
      cloudSync: 'Google Drive',
      exportImport: 'Export & Import',
    },
    sync: {
      title: 'Google Drive',
      statuses: {
        disconnected: 'Not Linked',
        connecting: 'Connecting...',
        'needs-reauth': 'Reconnect Needed',
        connected: 'Connected',
        syncing: 'Syncing...',
        error: 'Error',
      },
      disconnectedHint:
        'Link directly to your Google Drive. Creates an "OnlyType" folder and keeps your .md pieces synced across all devices and browsers.',
      connectBtn: 'Connect Google Drive',
      saveAndConnectBtn: 'Save & Connect Google Drive',
      editClientIdBtn: 'Edit Client ID',
      cancelEditBtn: 'Cancel',
      clientIdLabel: 'Google OAuth Client ID',
      clientIdPlaceholder: 'xxxx.apps.googleusercontent.com',
      setupGuide: (origin) =>
        `Setup: Enable Google Drive API in Google Cloud Console → create a Web Application OAuth Client ID and add ${origin} to Authorized JavaScript origins.`,
      needsReauthHint: 'Google session expired. Click once to resume automatic sync.',
      reconnectBtn: 'Reconnect Google Drive',
      signOutBtn: 'Sign Out',
      syncNowBtn: 'Sync Now',
      openInDrive: 'Open in Google Drive',
      syncedCount: (n) => `${n} ${n === 1 ? 'piece synced' : 'pieces synced'}`,
      lastSyncedLabel: 'Synced ',
      neverSynced: 'Not synced yet',
      backupSectionTitle: 'Offline Backup',
      exportBackupBtn: 'Export All Backup (.json)',
      importBackupBtn: 'Import Backup (.json)',
      backupNoticeImported: (added, updated) =>
        `Backup merged: ${added} added, ${updated} updated.`,
      backupNoticeNoChanges: 'All pieces from backup are already up to date.',
    },
    popovers: {
      atmosphereTitle: 'Atmosphere',
      scenesCount: (n) => `${n} scenes`,
      typographyTitle: 'Typography',
      textSize: 'Text Size',
      ambientTitle: 'Ambient Sound',
      playing: 'Playing',
      silent: 'Silent',
      silenceOption: 'Silence',
      silenceSub: 'No ambient track',
      keystrokeTitle: 'Typewriter Sound',
      clickToPreview: 'Click to preview',
      mutedKeys: 'Muted Keys',
      mutedKeysSub: 'Silent typing',
      documentTitle: 'Document',
      downloadTxt: 'Download Plain Text',
      downloadMd: 'Download Markdown',
      printPdf: 'Print / Save as PDF',
      importFile: 'Import Text File',
    },
    companion: {
      title: 'Quiet Companion',
      active: 'Active',
      pureMode: 'Pure Mode',
      settingsAria: 'AI Engine settings',
      engineHint: 'Works locally with zero setup, or connect your own key for deeper nuance.',
      providers: { local: 'Local', openai: 'OpenAI', gemini: 'Gemini' },
      apiKey: 'API Key',
      baseUrl: 'Base URL',
      model: 'Model',
      fetchModels: 'Fetch models',
      fetching: 'Fetching...',
      privacyGemini: 'Use a lowercase API model ID (e.g. gemini-3.8-flash). Stored only locally.',
      privacyDefault: "Stored only in this browser's local storage.",
      done: 'Done',
      pureEmptyPrefix: 'Pure Mode',
      pureEmptyBody: 'is on. All AI sensing, prompts, and polish tools are completely asleep—just you and the keyboard.',
      wakeBtn: 'Wake Quiet Companion',
      tabs: { sense: 'Sense', nudge: 'Nudge', reader: 'Reader', polish: 'Polish' },
      moodTintTitle: 'Mood-reactive wash',
      moodTintSub: 'Subtly shifts background color temperature',
      soundDriftTitle: 'Gentle sound drift',
      soundDriftActiveSub: 'Crossfades ambient audio to match tone',
      soundDriftInactiveSub: 'Turn on ambient sound to enable drift',
      nudgeHint: 'When you stall, receive one quiet question—never ghostwritten text.',
      nudgeListening: 'Listening...',
      nudgeAnother: 'Another question',
      nudgeOffer: 'Offer a quiet question',
      nudgeShortcut: 'Shortcut: ⌘J / Ctrl+J',
      readerHint: 'An unhurried reader when you finish—reflecting what you wrote without judgment.',
      readerReading: 'Reading quietly...',
      readerAgain: 'Read again',
      readerBtn: 'Read my piece',
      readerTitleLabel: 'Title:',
      saved: 'Saved',
      useTitleTags: 'Use title & tags',
      saveTagsOnly: 'Save tags only',
      polishTargetLabel: 'Target:',
      polishTargetSelection: (n) => `Selected text (${n} chars)`,
      polishTargetWhole: 'Whole piece',
      polishPreservesVoice: '. Preserves your voice.',
      fixTypos: 'Fix typos',
      polishRhythm: 'Polish rhythm',
      refining: 'Refining gently on the page...',
      undoLastEdit: 'Undo last edit',
    },
    whispers: {
      listening: 'Listening quietly...',
      anotherQuestion: 'Another question',
      dismiss: 'Dismiss',
      refining: 'Refining gently...',
      undo: 'Undo',
      restored: 'Restored original text.',
    },
    drafts: {
      title: 'Drafts',
      subtitle: 'Stored privately in this browser',
      syncedToDrive: (email) => `Synced to Google Drive (${email})`,
      reconnectDrive: 'Google Drive session expired · Click to resume',
      connectDrive: 'Connect Google Drive',
      newPiece: 'New Piece',
      close: 'Close',
      untitled: 'Untitled Piece',
      emptySnippet: 'Empty page...',
      deleteDraft: 'Delete draft',
      wordCount: (n) => `${n} ${n === 1 ? 'word' : 'words'}`,
    },
    bottom: {
      words: (n) => `${n} ${n === 1 ? 'word' : 'words'}`,
      chars: (n) => `${n} chars`,
      minRead: (m) => `${m} min read`,
      savedLocally: 'Saved locally',
      driveSynced: 'Google Drive synced',
      driveSyncing: 'Syncing to Google Drive...',
      reconnectDrive: 'Resume Google Drive sync',
    },
    themes: {
      'white-mist': { name: 'White Mist', tagline: 'Signature pale pearl horizon' },
      chromotherapy: { name: 'Chromotherapy', tagline: 'Slow color-healing drift' },
      'warm-parchment': { name: 'Warm Parchment', tagline: 'Soft cotton paper warmth' },
      'nordic-snow': { name: 'Nordic Snow', tagline: 'Quiet alpine snowfall' },
      'coastal-dawn': { name: 'Coastal Dawn', tagline: 'Pale horizon & seafoam mist' },
      'forest-fog': { name: 'Forest Fog', tagline: 'Muted sage & stillness' },
      'midnight-sky': { name: 'Midnight Sky', tagline: 'Deep indigo & distant stars' },
      'obsidian-studio': { name: 'Obsidian Studio', tagline: 'Quiet matte charcoal night' },
    },
    fontCategories: {
      'eb-garamond': 'Literary Serif',
      lora: 'Editorial Serif',
      inter: 'Clean Sans',
      'ibm-plex-mono': 'Modern Mono',
      'courier-prime': 'Typewriter',
    },
    ambientTracks: {
      'felt-piano': { name: 'Felt Piano', subtitle: 'Breathing minimalist melody & warm reverb' },
      'omm-drift': { name: 'Omm Drift', subtitle: 'Warm suspended ambient drone' },
      'midnight-rain': { name: 'Midnight Rain', subtitle: 'Soft rain & distant droplets' },
      'distant-ocean': { name: 'Distant Ocean', subtitle: 'Slow rolling surf swells' },
      'night-train': { name: 'Night Train', subtitle: 'Cabin hum & gentle rail cadence' },
      'alpine-wind': { name: 'Alpine Wind', subtitle: 'High mountain breeze sweeps' },
      'warm-hearth': { name: 'Warm Hearth', subtitle: 'Low ember glow & wood crackle' },
      'crystal-bowls': { name: 'Crystal Bowls', subtitle: 'Meditative singing bowl harmonics' },
      'summer-night': { name: 'Summer Night', subtitle: 'Balmy dusk & distant crickets' },
      'dusk-reverie': { name: 'Dusk Reverie', subtitle: 'Cinematic piano & warm orchestral swell' },
    },
    keystrokeProfiles: {
      'omm-crisp': { name: 'Omm Crisp', subtitle: 'Ultra-dry paper click, zero low-end mud' },
      'silver-reed': { name: 'Silver-Reed Snap', subtitle: 'Featherlight portable steel bar & ink strike' },
      'ivory-click': { name: 'Ivory Click', subtitle: 'Ceramic keycap leaf-spring & clean rebound' },
      'bamboo-tick': { name: 'Bamboo Tick', subtitle: 'Zen dry bamboo tap & clear hollow partials' },
      'crystal-tap': { name: 'Crystal Tap', subtitle: 'Crisp tactile click with glass pentatonic shimmer' },
      'vintage-olivetti': { name: 'Vintage Olivetti', subtitle: 'Crisp mechanical keybar & platen click' },
      'remington-heavy': { name: 'Remington Heavy', subtitle: 'Weighty cast-iron strike & carriage catch' },
      'underwood-crisp': { name: 'Underwood No. 5', subtitle: 'Sharp steel snap & bright platen clack' },
      'royal-portable': { name: 'Royal Portable', subtitle: 'Snappy compact keys & crisp rebound' },
      'hermes-precision': { name: 'Hermes 3000', subtitle: 'Swiss-precision glassy click & crisp ping' },
    },
    moods: {
      stillness: { label: 'Stillness', description: 'Unforced, spacious, quiet inner pace' },
      warmth: { label: 'Warmth', description: 'Tender, grounded, sunlit or fireside memory' },
      melancholy: { label: 'Melancholy', description: 'Soft longing, rain-washed reflection' },
      nocturne: { label: 'Nocturne', description: 'Late-hour solitude, quiet night air' },
      clarity: { label: 'Clarity', description: 'Crisp thought, fresh air, deliberate movement' },
      wonder: { label: 'Wonder', description: 'Open horizon, curiosity, drifting awe' },
      tension: { label: 'Restless', description: 'Urgent pulse, searching for steady ground' },
    },
  },
};
