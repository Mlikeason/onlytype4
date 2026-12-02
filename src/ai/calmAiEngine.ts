import type { AmbientTrackId } from '../audio/ambientEngine';
import { countWords, STRINGS } from '../i18n';
import type {
  AiSettings,
  Language,
  MoodId,
  PolishMode,
  ReflectionResult,
} from '../types';

export interface MoodProfile {
  id: MoodId;
  label: string;
  description: string;
  orbColor: string;
  lightTint: string;
  darkTint: string;
  recommendedAmbient: AmbientTrackId;
}

export const MOOD_PROFILES: Record<MoodId, MoodProfile> = {
  stillness: {
    id: 'stillness',
    label: 'Stillness',
    description: 'Unforced, spacious, quiet inner pace',
    orbColor: '#9eb6c7',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(164, 194, 214, 0.14) 0%, rgba(164, 194, 214, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(120, 160, 195, 0.14) 0%, rgba(120, 160, 195, 0) 68%)',
    recommendedAmbient: 'felt-piano',
  },
  warmth: {
    id: 'warmth',
    label: 'Warmth',
    description: 'Tender, grounded, sunlit or fireside memory',
    orbColor: '#dfb893',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(236, 186, 138, 0.22) 0%, rgba(236, 186, 138, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(214, 152, 98, 0.16) 0%, rgba(214, 152, 98, 0) 68%)',
    recommendedAmbient: 'warm-hearth',
  },
  melancholy: {
    id: 'melancholy',
    label: 'Melancholy',
    description: 'Soft longing, rain-washed reflection',
    orbColor: '#90a6bc',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(126, 152, 182, 0.22) 0%, rgba(126, 152, 182, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(105, 136, 178, 0.18) 0%, rgba(105, 136, 178, 0) 68%)',
    recommendedAmbient: 'midnight-rain',
  },
  nocturne: {
    id: 'nocturne',
    label: 'Nocturne',
    description: 'Late-hour solitude, quiet night air',
    orbColor: '#8d92bd',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(132, 138, 186, 0.2) 0%, rgba(132, 138, 186, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(116, 126, 196, 0.19) 0%, rgba(116, 126, 196, 0) 68%)',
    recommendedAmbient: 'summer-night',
  },
  clarity: {
    id: 'clarity',
    label: 'Clarity',
    description: 'Crisp thought, fresh air, deliberate movement',
    orbColor: '#98bfb0',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(138, 192, 172, 0.2) 0%, rgba(138, 192, 172, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(104, 168, 146, 0.15) 0%, rgba(104, 168, 146, 0) 68%)',
    recommendedAmbient: 'alpine-wind',
  },
  wonder: {
    id: 'wonder',
    label: 'Wonder',
    description: 'Open horizon, curiosity, drifting awe',
    orbColor: '#a8b7d9',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(164, 182, 224, 0.22) 0%, rgba(164, 182, 224, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(136, 160, 222, 0.17) 0%, rgba(136, 160, 222, 0) 68%)',
    recommendedAmbient: 'crystal-bowls',
  },
  tension: {
    id: 'tension',
    label: 'Restless',
    description: 'Urgent pulse, searching for steady ground',
    orbColor: '#cfa5a2',
    lightTint:
      'radial-gradient(circle at 50% 35%, rgba(214, 158, 152, 0.2) 0%, rgba(214, 158, 152, 0) 68%)',
    darkTint:
      'radial-gradient(circle at 50% 35%, rgba(190, 126, 122, 0.15) 0%, rgba(190, 126, 122, 0) 68%)',
    recommendedAmbient: 'distant-ocean',
  },
};

const MOOD_KEYWORDS: Record<Exclude<MoodId, 'stillness'>, string[]> = {
  warmth: [
    'warm', 'sun', 'sunlight', 'golden', 'coffee', 'tea', 'hearth', 'fire', 'home',
    'laugh', 'smile', 'kind', 'gentle', 'morning', 'bread', 'hug', 'glow', 'softly',
    'love', 'amber', 'summer', 'garden', '温暖', '阳光', '微光', '家', '茶', '咖啡', '微笑', '温柔',
  ],
  melancholy: [
    'rain', 'miss', 'missed', 'loss', 'lost', 'empty', 'farewell', 'goodbye', 'tears',
    'sorrow', 'alone', 'lonely', 'fade', 'faded', 'grey', 'gray', 'memory', 'remember',
    'ache', 'grief', 'past', 'distance', 'hollow', '雨', '遗憾', '孤独', '离开', '思念', '回忆', '眼泪',
  ],
  nocturne: [
    'night', 'midnight', 'dark', 'moon', 'stars', 'lamp', 'shadow', 'sleep', 'dream',
    'late', 'quietly', 'silence', 'window', 'streetlamp', 'insomnia', '2am', '3am',
    '夜', '深夜', '月亮', '星', '台灯', '失眠', '梦', '安静',
  ],
  clarity: [
    'clear', 'decide', 'decision', 'focus', 'mountain', 'wind', 'breeze', 'walk',
    'path', 'morning', 'truth', 'simple', 'clean', 'breath', 'step', 'begin', 'plan',
    'clarity', '清醒', '决定', '山', '风', '散步', '简单', '呼吸', '清晰',
  ],
  wonder: [
    'wonder', 'ocean', 'sea', 'sky', 'horizon', 'vast', 'light', 'imagine', 'strange',
    'beauty', 'beautiful', 'magic', 'infinite', 'universe', 'float', 'drift', 'curious',
    '海', '天空', '地平线', '好奇', '自由', '漂浮', '星辰', '美',
  ],
  tension: [
    'anxious', 'worry', 'afraid', 'fear', 'rush', 'hurry', 'deadline', 'noise',
    'pressure', 'heavy', 'stuck', 'frustrated', 'angry', 'cannot', "can't", 'why',
    'broken', 'tired', 'exhausted', 'overwhelmed', '焦虑', '担心', '压力', '烦躁', '疲惫', '崩溃', '卡住',
  ],
};

export function senseMood(text: string): { profile: MoodProfile; confidence: number } {
  const sample = text.slice(-1200).toLowerCase();
  if (sample.trim().length < 18) {
    return { profile: MOOD_PROFILES.stillness, confidence: 0.5 };
  }

  const scores: Record<MoodId, number> = {
    stillness: 1.2,
    warmth: 0,
    melancholy: 0,
    nocturne: 0,
    clarity: 0,
    wonder: 0,
    tension: 0,
  };

  (Object.keys(MOOD_KEYWORDS) as Exclude<MoodId, 'stillness'>[]).forEach((mood) => {
    for (const kw of MOOD_KEYWORDS[mood]) {
      if (sample.includes(kw)) {
        scores[mood] += 1;
      }
    }
  });

  // Rhythm cues: short staccato sentences + exclamation/question bursts raise tension slightly
  const sentences = sample.split(/[.!?。！？\n]+/).filter((s) => s.trim().length > 0);
  if (sentences.length >= 3) {
    const avgLen =
      sentences.reduce((acc, s) => acc + s.trim().length, 0) / sentences.length;
    if (avgLen < 28) scores.tension += 0.8;
    else if (avgLen > 75) scores.stillness += 0.7;
  }
  const questionMarks = (sample.match(/[?？]/g) || []).length;
  if (questionMarks >= 2) {
    scores.wonder += 0.6;
    scores.tension += 0.5;
  }

  let bestMood: MoodId = 'stillness';
  let bestScore = scores.stillness;
  (Object.keys(scores) as MoodId[]).forEach((m) => {
    if (scores[m] > bestScore) {
      bestScore = scores[m];
      bestMood = m;
    }
  });

  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  const confidence = total > 0 ? Math.min(0.95, bestScore / total + 0.3) : 0.5;

  return { profile: MOOD_PROFILES[bestMood], confidence };
}

/* ---------------- Live LLM Helper ---------------- */

export function normalizeGeminiModel(raw: string): string {
  const cleaned = raw.trim().replace(/^models\//i, '').toLowerCase();
  return cleaned || 'gemini-3.8-flash';
}

function parseErrorMessage(rawText: string): string {
  try {
    const parsed = JSON.parse(rawText) as { error?: { message?: string } };
    if (parsed?.error?.message) {
      return parsed.error.message.trim();
    }
  } catch {
    // Fallback to raw text
  }
  return rawText.trim().slice(0, 140);
}

export async function fetchGeminiModels(apiKey: string): Promise<string[]> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('Enter your Gemini API key first.');
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini (${res.status}): ${parseErrorMessage(errText)}`);
  }

  const data = (await res.json()) as {
    models?: Array<{
      name?: string;
      supportedGenerationMethods?: string[];
    }>;
  };

  const valid = (data.models ?? [])
    .filter(
      (m) =>
        m.name &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => m.name!.replace(/^models\//, ''))
    .filter((id) => id.startsWith('gemini'));

  const parseVersion = (id: string): number => {
    const match = id.match(/^gemini-(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : 0;
  };

  return Array.from(new Set(valid)).sort((a, b) => {
    const verDiff = parseVersion(b) - parseVersion(a);
    if (verDiff !== 0) return verDiff;
    const aPreview = /preview|exp|latest/i.test(a) ? 1 : 0;
    const bPreview = /preview|exp|latest/i.test(b) ? 1 : 0;
    if (aPreview !== bPreview) return aPreview - bPreview;
    const aFlash = a.includes('flash') ? 0 : 1;
    const bFlash = b.includes('flash') ? 0 : 1;
    if (aFlash !== bFlash) return aFlash - bFlash;
    return a.localeCompare(b);
  });
}

async function callLiveLLM(
  settings: AiSettings,
  systemPrompt: string,
  userPrompt: string,
  temperature = 0.7
): Promise<string> {
  const apiKey = settings.apiKey.trim();
  if (!apiKey) {
    throw new Error('Missing API key');
  }

  if (settings.provider === 'gemini') {
    const model = normalizeGeminiModel(settings.model);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      const msg = parseErrorMessage(errText);
      const needsModelHint =
        (res.status === 400 || res.status === 404) && /model/i.test(msg);
      throw new Error(
        needsModelHint
          ? `Gemini (${res.status}): ${msg} Try "gemini-3.8-flash" or click "Fetch models".`
          : `Gemini (${res.status}): ${msg}`
      );
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Empty response from Gemini');
    return text;
  }

  // OpenAI-compatible
  const baseUrl = (settings.baseUrl.trim() || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const model = settings.model.trim() || 'gpt-4o-mini';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error (${res.status}): ${parseErrorMessage(errText)}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty response from API');
  return text;
}

/* ---------------- 2. Gentle Nudge (Never Ghostwrites) ---------------- */

const NUDGE_POOLS_EN = {
  opening: [
    'What small detail in the room or moment feels most real right now?',
    'If you didn’t need this first sentence to be good, what would you blurt out?',
    'What has been lingering quietly in the back of your mind today?',
    'Start in the middle: what just happened five minutes before this moment?',
  ],
  sensory: [
    'What sound, temperature, or scent was present in that scene?',
    'If you slow down by half, what physical detail haven’t you named yet?',
    'Where was the light coming from just then?',
    'What did your hands or body notice before your mind explained it?',
  ],
  memory: [
    'What part of that memory still feels unfinished?',
    'What went unsaid in that moment that you can say here?',
    'If you stood beside your younger self there, what would you notice?',
    'What object from that time can still bring the whole room back?',
  ],
  emotion: [
    'Underneath that feeling, what is it quietly trying to protect?',
    'What would it sound like to admit the simplest version of that truth?',
    'If that feeling had a weather or season, what would it be?',
    'What are you slightly afraid to put into plain words next?',
  ],
  contrast: [
    'What happens if you look at this from the opposite side of the table?',
    'What is the quiet contradiction hiding inside what you just wrote?',
    'If the next sentence contradicted the previous one, what would it say?',
    'What do you know now that changes how the beginning of this feels?',
  ],
};

const NUDGE_POOLS_ZH = {
  opening: [
    '此刻房间里或脑海里，哪一个最微小的细节显得最真实？',
    '如果第一句话不需要写得漂亮，你最想直接说出什么？',
    '今天一整天，是什么念头一直安静地停留在你心里？',
    '试着从中间写起：就在这一刻之前的五分钟，发生了什么？',
  ],
  sensory: [
    '当时那个场景里，空气是什么温度，周围有什么声音？',
    '如果把画面放慢一半，还有哪个具体的触感或细节没被写出来？',
    '那一刻的光是从哪个方向照过来的？',
    '在你的理智开始解释之前，身体或双手最先感觉到了什么？',
  ],
  memory: [
    '那段回忆里，哪一部分至今依然觉得没有真正讲完？',
    '当年在那个瞬间没有说出口的话，如果写在这里会是什么？',
    '如果现在的你站在当时的自己身旁，你会先注意到什么？',
    '有没有哪一件当时的小物件，至今还能把整间屋子带回来？',
  ],
  emotion: [
    '在这层情绪之下，它其实在小心翼翼地保护什么？',
    '如果用最朴素、不加修饰的话承认这个感受，它会怎么说？',
    '如果把这种心情比作一种天气或季节，它会是什么样子？',
    '接下来，你其实有一点点不敢直白写出的那句话是什么？',
  ],
  contrast: [
    '如果站到桌子对面，从另一个人的眼睛里看这件事会怎样？',
    '你刚刚写下的文字里，是不是藏着一个还没点破的小矛盾？',
    '如果下一句话要推翻上一句话，你会怎么接？',
    '站在现在回头看，是哪件事改变了你对开头的感受？',
  ],
};

function pickLocalNudge(text: string, history: string[], lang: Language): string {
  const recent = text.slice(-500).toLowerCase();
  const hasCjk = /[\u4e00-\u9fff]/.test(recent);
  const useZh = lang === 'zh' || hasCjk;
  const pools = useZh ? NUDGE_POOLS_ZH : NUDGE_POOLS_EN;
  let pool: string[];

  if (text.trim().length < (useZh ? 10 : 25)) {
    pool = pools.opening;
  } else if (/\b(remember|yesterday|years|childhood|used to|back then|ago)\b|以前|那时候|回忆|当年/.test(recent)) {
    pool = pools.memory;
  } else if (/\b(feel|felt|afraid|miss|love|ache|anxious|happy|sad|tired)\b|感觉|难过|开心|焦虑|害怕|想念/.test(recent)) {
    pool = pools.emotion;
  } else if (/\b(but|however|yet|though|instead|never)\b|[?？]|但是|不过|其实|却/.test(recent)) {
    pool = pools.contrast;
  } else {
    pool = pools.sensory;
  }

  const unused = pool.filter((q) => !history.includes(q));
  const candidates =
    unused.length > 0
      ? unused
      : Object.values(pools)
          .flat()
          .filter((q) => !history.includes(q));
  const finalList = candidates.length > 0 ? candidates : pool;
  return finalList[Math.floor(Math.random() * finalList.length)];
}

export async function generateNudge(
  text: string,
  settings: AiSettings,
  history: string[],
  lang: Language = 'zh'
): Promise<string> {
  if (settings.provider !== 'local' && settings.apiKey.trim()) {
    const excerpt = text.slice(-700).trim();
    const langInstruction =
      lang === 'zh'
        ? 'Reply in natural Simplified Chinese (matching the writer’s language if they wrote in English).'
        : 'Reply in natural English (matching the writer’s language if they wrote in Chinese).';
    const systemPrompt = `You are a quiet, unobtrusive writing companion inside a minimalist distraction-free editor. Never write prose, story, or continuations for the user. Respond ONLY with ONE gentle, open-ended question (concise, no quotes, no preamble) to help the writer reconnect with their own thought or sensory detail. ${langInstruction}`;
    const userPrompt = excerpt
      ? `The writer paused after writing:\n"""\n${excerpt}\n"""\nOffer one gentle question.`
      : 'The writer is staring at a blank page. Offer one gentle opening question.';

    const reply = await callLiveLLM(settings, systemPrompt, userPrompt, 0.85);
    return reply.replace(/^["'“”]|["'“”]$/g, '').split('\n')[0].trim();
  }

  return pickLocalNudge(text, history, lang);
}

/* ---------------- 3. Quiet Reflection (Unhurried Reader) ---------------- */

const STOP_WORDS = new Set([
  'the', 'and', 'that', 'this', 'with', 'from', 'your', 'have', 'were', 'they',
  'their', 'what', 'when', 'where', 'which', 'about', 'there', 'would', 'could',
  'should', 'into', 'just', 'like', 'more', 'some', 'such', 'only', 'even',
  'then', 'than', 'very', 'been', 'being', 'also', 'still', 'here', 'much',
  'many', 'well', 'back', 'through', 'while', 'after', 'before', 'because',
  'over', 'under', 'again', 'never', 'always', 'every', 'something', 'nothing',
]);

function buildLocalReflection(text: string, lang: Language): ReflectionResult {
  const { profile } = senseMood(text);
  const trimmed = text.trim();
  const wordCount = countWords(trimmed);
  const useZh = lang === 'zh' || /[\u4e00-\u9fff]/.test(trimmed);

  const lines = trimmed
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const firstLine = (lines[0] || '').replace(/^#+\s*/, '');

  if (useZh) {
    const moodInfo = STRINGS.zh.moods[profile.id];
    const cleanFirst = firstLine.replace(/[。！？.!?]+$/, '');
    const suggestedTitle =
      cleanFirst.length >= 2 && cleanFirst.length <= 22
        ? cleanFirst
        : `${moodInfo.label}随记`;

    const tags = [
      moodInfo.label,
      wordCount > 180 ? '长文' : '片段',
      '随笔',
    ];

    const toneLineZh: Record<MoodId, string> = {
      stillness: '字句间有一种不疾不徐的留白感，读起来非常安静从容。',
      warmth: '文字里透着一种温柔踏实的微光，落在日常细微之处。',
      melancholy: '字里行间带着淡淡的余韵与绵长思绪，像雨后窗边的轻叹。',
      nocturne: '像深夜独自摊开纸笔时的坦诚记录，澄澈、私密而不设防。',
      clarity: '思路干净利落，句子一步步落得很稳，能看到你清楚的判断。',
      wonder: '字句带着望向远方的好奇与舒展，给想象留出了足够的呼吸感。',
      tension: '能感受到落笔时真实的情绪张力，你正在诚实地为心绪寻找出口。',
    };

    const paceNoteZh =
      wordCount < 45
        ? '虽然只是一段简短的草稿，核心情绪和画面已经立住了。'
        : wordCount < 220
          ? '整段的节奏很自然，保留着最初落笔时的真实呼吸。'
          : '能在这样的篇幅里一直顺着同一条心绪写下来，很难得也很有重量。';

    return {
      reflection: `${toneLineZh[profile.id]} ${paceNoteZh}`,
      suggestedTitle,
      tags,
      mood: profile.id,
    };
  }

  const words = trimmed.split(/\s+/).filter(Boolean);
  const firstLineWords = firstLine.split(/\s+/).filter(Boolean);

  let suggestedTitle = '';
  if (firstLineWords.length >= 2 && firstLineWords.length <= 7 && firstLine.length <= 44) {
    suggestedTitle = firstLine.replace(/[.!?。！？]+$/, '');
  } else {
    const freq = new Map<string, number>();
    for (const raw of words) {
      const w = raw.toLowerCase().replace(/[^a-z]/g, '');
      if (w.length >= 4 && !STOP_WORDS.has(w)) {
        freq.set(w, (freq.get(w) ?? 0) + 1);
      }
    }
    const top = [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));

    if (top.length >= 2) {
      suggestedTitle = `Notes on ${top[0]} & ${top[1]}`;
    } else if (top.length === 1) {
      suggestedTitle = `On ${top[0]}`;
    } else {
      suggestedTitle = `${profile.label} Notes`;
    }
  }

  const freqTags = new Map<string, number>();
  for (const raw of words) {
    const w = raw.toLowerCase().replace(/[^a-z]/g, '');
    if (w.length >= 4 && !STOP_WORDS.has(w)) {
      freqTags.set(w, (freqTags.get(w) ?? 0) + 1);
    }
  }
  const topWords = [...freqTags.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([w]) => w);

  const tags = Array.from(
    new Set([profile.label.toLowerCase(), ...topWords, wordCount > 180 ? 'longform' : 'fragment'])
  ).slice(0, 3);

  const toneLine: Record<MoodId, string> = {
    stillness: 'There is an unhurried spaciousness in these lines—nothing feels forced.',
    warmth: 'A quiet warmth runs beneath this piece, anchored in small, lived moments.',
    melancholy: 'This carries a tender weight, lingering gently over what stays and what shifts.',
    nocturne: 'It reads like a late-night confession—clear, unguarded, and intimate.',
    clarity: 'Your thoughts arrive with clean footing, stepping deliberately from one idea to the next.',
    wonder: 'There is an open-horizon curiosity here that leaves room for mystery.',
    tension: 'You can feel the honest friction on the page, searching steadily for solid ground.',
  };

  const paceNote =
    wordCount < 45
      ? 'Even as a brief sketch, the core pulse is already present.'
      : wordCount < 180
        ? 'The pacing feels natural and personal, worth keeping just as it landed.'
        : 'Sustaining that thread across this length gives the piece real gravity.';

  return {
    reflection: `${toneLine[profile.id]} ${paceNote}`,
    suggestedTitle,
    tags,
    mood: profile.id,
  };
}

export async function generateReflection(
  text: string,
  settings: AiSettings,
  lang: Language = 'zh'
): Promise<ReflectionResult> {
  const { profile } = senseMood(text);

  if (settings.provider !== 'local' && settings.apiKey.trim()) {
    const excerpt = text.trim().slice(0, 4000);
    const langInstruction =
      lang === 'zh'
        ? 'Write "reflection", "suggestedTitle", and "tags" in natural Simplified Chinese (unless the text is purely English).'
        : 'Write "reflection", "suggestedTitle", and "tags" in English (unless the text is purely Chinese).';
    const systemPrompt = `You are an attentive, unhurried reader. Never critique harshly or rewrite the text. Return ONLY valid JSON with keys: "reflection" (1-2 warm, grounded sentences noticing the heart/tone of the piece), "suggestedTitle" (concise title), and "tags" (array of 2-3 short tags). ${langInstruction}`;
    const userPrompt = `Read this piece quietly:\n"""\n${excerpt}\n"""`;

    const raw = await callLiveLLM(settings, systemPrompt, userPrompt, 0.55);
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]) as Partial<ReflectionResult>;
      if (parsed.reflection && parsed.suggestedTitle) {
        return {
          reflection: parsed.reflection.trim(),
          suggestedTitle: parsed.suggestedTitle.trim(),
          tags: Array.isArray(parsed.tags)
            ? parsed.tags.slice(0, 3).map((t) => String(t).toLowerCase().trim())
            : [profile.label.toLowerCase()],
          mood: profile.id,
        };
      }
    }
  }

  return buildLocalReflection(text, lang);
}

/* ---------------- 4. Post-Writing Polish (Restrained) ---------------- */

const COMMON_TYPOS: Array<[RegExp, string]> = [
  [/\bteh\b/gi, 'the'],
  [/\brecieve\b/gi, 'receive'],
  [/\bseperate\b/gi, 'separate'],
  [/\boccured\b/gi, 'occurred'],
  [/\buntill\b/gi, 'until'],
  [/\bdefinately\b/gi, 'definitely'],
  [/\bbeleive\b/gi, 'believe'],
  [/\bthier\b/gi, 'their'],
  [/\bwich\b/gi, 'which'],
  [/\bwierd\b/gi, 'weird'],
  [/\btommorrow\b/gi, 'tomorrow'],
  [/\bcalender\b/gi, 'calendar'],
  [/\baccomodate\b/gi, 'accommodate'],
  [/\barguement\b/gi, 'argument'],
  [/\bbegining\b/gi, 'beginning'],
  [/\benviroment\b/gi, 'environment'],
  [/\bgoverment\b/gi, 'government'],
  [/\bhappenned\b/gi, 'happened'],
  [/\bneccessary\b/gi, 'necessary'],
  [/\bi\b/g, 'I'],
  [/\bim\b/g, "I'm"],
  [/\bdont\b/gi, "don't"],
  [/\bcant\b/gi, "can't"],
  [/\bwont\b/gi, "won't"],
  [/\bdidnt\b/gi, "didn't"],
  [/\bwasnt\b/gi, "wasn't"],
  [/\bisnt\b/gi, "isn't"],
];

function matchCase(source: string, target: string): string {
  if (source === source.toUpperCase() && source.length > 1) return target.toUpperCase();
  if (source[0] && source[0] === source[0].toUpperCase()) {
    return target.charAt(0).toUpperCase() + target.slice(1);
  }
  return target;
}

function localPolish(
  text: string,
  mode: PolishMode,
  lang: Language
): { revised: string; summary: string } {
  let out = text;
  let editCount = 0;

  // 1. Common mechanical English typos
  for (const [pattern, replacement] of COMMON_TYPOS) {
    out = out.replace(pattern, (matched) => {
      const next =
        replacement === 'I' || replacement === "I'm"
          ? replacement
          : matchCase(matched, replacement);
      if (next !== matched) editCount++;
      return next;
    });
  }

  // 2. Repeated consecutive words ("the the")
  out = out.replace(/\b([a-zA-Z]{2,})\s+\1\b/gi, (_m, word: string) => {
    editCount++;
    return word;
  });

  // 3. Stray spaces between CJK characters and doubled Chinese punctuation
  out = out.replace(/([\u4e00-\u9fff]) +([\u4e00-\u9fff])/g, (_m, a: string, b: string) => {
    editCount++;
    return `${a}${b}`;
  });
  out = out.replace(/([，。！？；：、])\1+/g, (_m, p: string) => {
    editCount++;
    return p;
  });

  // 4. Multiple inline spaces & space before punctuation
  out = out.replace(/([^\n ]) {2,}/g, (_m, ch: string) => {
    editCount++;
    return `${ch} `;
  });
  out = out.replace(/ +([,.;:!?，。！？；：])/g, (_m, punct: string) => {
    editCount++;
    return punct;
  });

  // 5. Capitalize start of English sentences after [.!?] + whitespace
  out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_full, prefix: string, letter: string) => {
    const cap = letter.toUpperCase();
    if (cap !== letter) editCount++;
    return `${prefix}${cap}`;
  });

  if (mode === 'rhythm') {
    const rhythmTweaks: Array<[RegExp, string]> = [
      [/\bin order to\b/gi, 'to'],
      [/\bvery unique\b/gi, 'unique'],
      [/\bcompletely empty\b/gi, 'empty'],
      [/\bactually,?\s+/gi, ''],
      [/\bbasically,?\s+/gi, ''],
      [/\s+--\s+/g, ' — '],
      [/的的时候/g, '的时候'],
      [/其实说实话，?/g, ''],
    ];

    for (const [pattern, replacement] of rhythmTweaks) {
      out = out.replace(pattern, (matched) => {
        const next = replacement ? matchCase(matched.trim(), replacement) : '';
        if (next !== matched) editCount++;
        return next;
      });
    }

    // Tidy any double space created by removed filler
    out = out.replace(/([^\n ]) {2,}/g, '$1 ');
  }

  if (editCount === 0 || out === text) {
    return {
      revised: text,
      summary:
        lang === 'zh'
          ? '文字已经很干净，暂无需调整。'
          : 'No changes needed — your prose already reads cleanly.',
    };
  }

  return {
    revised: out,
    summary:
      lang === 'zh'
        ? mode === 'typos'
          ? `已修正 ${editCount} 处拼写或空格细节。`
          : `已轻柔梳理 ${editCount} 处语流与表达细节。`
        : mode === 'typos'
          ? `Fixed ${editCount} quiet typo or spacing ${editCount === 1 ? 'slip' : 'slips'}.`
          : `Refined ${editCount} cadence & clarity ${editCount === 1 ? 'detail' : 'details'} while keeping your voice.`,
  };
}

export async function polishText(
  text: string,
  mode: PolishMode,
  settings: AiSettings,
  lang: Language = 'zh'
): Promise<{ revised: string; summary: string }> {
  if (settings.provider !== 'local' && settings.apiKey.trim()) {
    const systemPrompt =
      mode === 'typos'
        ? 'You are a strictly restrained copy-editor. Fix ONLY spelling mistakes, typos, duplicated words, punctuation spacing, and obvious slips in whatever language the text is written (Chinese or English). Preserve the writer’s exact voice, phrasing, line breaks, and tone. Return ONLY the corrected text without commentary.'
        : 'You are a strictly restrained prose editor. Gently smooth awkward rhythm and trim unnecessary filler words in whatever language the text is written (Chinese or English) while preserving the writer’s exact voice, imagery, meaning, and line breaks. Return ONLY the revised text without commentary.';

    const revised = await callLiveLLM(settings, systemPrompt, text, 0.25);
    const changed = revised.trim() !== text.trim();
    return {
      revised: changed ? revised : text,
      summary: changed
        ? lang === 'zh'
          ? mode === 'typos'
            ? '已轻柔修正错别字与标点细节。'
            : '已在保留原意的前提下轻柔润色语流。'
          : mode === 'typos'
            ? 'Lightly corrected typos and punctuation.'
            : 'Gently smoothed rhythm while preserving your voice.'
        : lang === 'zh'
          ? '文字已经很干净，暂无需调整。'
          : 'No changes needed — your prose already reads cleanly.',
    };
  }

  return localPolish(text, mode, lang);
}
