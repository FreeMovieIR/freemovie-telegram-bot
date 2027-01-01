const DEFAULT_BOT_USERNAME = 'FreeMovieIRBot';
const DEFAULT_CHANNEL_USERNAME = '@FreeMoviez_ir';
const DEFAULT_CHANNEL_URL = 'https://t.me/FreeMoviez_ir';
const DEFAULT_SITE_URL = 'https://freemovieir.github.io';
const DEFAULT_TMDB_API_KEY = '1dc4cbf81f0accf4fa108820d551dafc';
const LANGUAGE = 'fa';
const BASE_IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
const BASE_THUMB_URL = 'https://image.tmdb.org/t/p/w200';
const DEFAULT_POSTER = 'https://freemovieir.github.io/images/default-freemovie-300.png';

const APPS = {
  android: {
    id: 'android',
    title: 'اپلیکیشن اندروید (موبایل)',
    icon: '📱',
    repo: 'FreeMovieIR/freemovie-android',
    description: 'تماشا و دانلود فیلم و سریال با رابط کاربری سریع و فارسی روی گوشی و تبلت اندروید.',
    requirements: 'اندروید 7.0 به بالا',
    releasesUrl: 'https://github.com/FreeMovieIR/freemovie-android/releases/latest',
  },
  tv: {
    id: 'tv',
    title: 'اپلیکیشن اندروید تی‌وی',
    icon: '📺',
    repo: 'FreeMovieIR/freemovie-android-tv',
    description: 'نسخه بهینه‌شده برای تلویزیون‌های هوشمند و اندروید باکس با ناوبری کامل ریموت.',
    requirements: 'Android TV / Google TV',
    releasesUrl: 'https://github.com/FreeMovieIR/freemovie-android-tv/releases/latest',
  },
  remote: {
    id: 'remote',
    title: 'اپلیکیشن ریموت کنترل تی‌وی',
    icon: '🎮',
    repo: 'FreeMovieIR/freemovie-android-tv-remote',
    description: 'کنترل کامل اپلیکیشن اندروید تی‌وی فیری‌مووی از طریق گوشی (جستجو، تایپ، کنترل پخش و ناوبری).',
    requirements: 'اندروید 7.0 به بالا (اتصال به شبکه مشترک Wi-Fi)',
    releasesUrl: 'https://github.com/FreeMovieIR/freemovie-android-tv-remote/releases/latest',
  },
  chrome: {
    id: 'chrome',
    title: 'افزونه مرورگر کروم (Chrome)',
    icon: '🌐',
    repo: 'FreeMovieIR/freemovie-extension-chrome',
    description: 'جستجو و دسترسی سریع به فیلم و سریال‌های فیری‌مووی مستقیم از داخل مرورگر کروم و مرورگرهای کرومیوم.',
    requirements: 'Google Chrome / Edge / Brave',
    releasesUrl: 'https://github.com/FreeMovieIR/freemovie-extension-chrome/releases/latest',
  },
  firefox: {
    id: 'firefox',
    title: 'افزونه مرورگر فایرفاکس (Firefox)',
    icon: '🦊',
    repo: 'FreeMovieIR/freemovie-extension-firefox',
    description: 'جستجو و دسترسی سریع به فیلم و سریال‌های فیری‌مووی مستقیم از داخل مرورگر فایرفاکس.',
    requirements: 'Mozilla Firefox',
    releasesUrl: 'https://github.com/FreeMovieIR/freemovie-extension-firefox/releases/latest',
  },
};

const genreCache = {
  movie: null,
  tv: null,
};

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncateText(text = '', maxLength = 220) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, Math.max(0, maxLength - 3)).trim()}...`;
}

function formatVoteCount(count) {
  const n = Number(count || 0);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return String(Math.round(n));
}

function buildPosterUrl(path, size = 'w500') {
  if (!path) return DEFAULT_POSTER;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

function getItemMeta(item, isMovie) {
  const rawTitleFa = (isMovie ? item.title : item.name) || (isMovie ? item.original_title : item.original_name) || 'نامشخص';
  const rawTitleEn = (isMovie ? item.original_title : item.original_name) || rawTitleFa || 'Unknown';
  const rawDate = isMovie ? item.release_date : item.first_air_date;
  const year = rawDate ? String(rawDate).slice(0, 4) : 'نامشخص';
  const rating = item.vote_average ? Number(item.vote_average).toFixed(1) : 'بدون امتیاز';
  const voteCount = formatVoteCount(item.vote_count);
  const overview = item.overview || 'بدون خلاصه داستان.';
  const hasPoster = Boolean(item.poster_path);

  return {
    id: item.id,
    isMovie,
    typeKey: isMovie ? 'movie' : 'series',
    icon: isMovie ? '🎬' : '📺',
    typeLabel: isMovie ? 'فیلم' : 'سریال',
    rawTitleFa,
    rawTitleEn,
    titleFa: escapeHtml(rawTitleFa),
    titleEn: escapeHtml(rawTitleEn),
    year,
    rating,
    voteCount,
    overview,
    hasPoster,
    posterUrl: hasPoster ? buildPosterUrl(item.poster_path, 'w500') : DEFAULT_POSTER,
    thumbUrl: hasPoster ? buildPosterUrl(item.poster_path, 'w200') : DEFAULT_POSTER,
  };
}

function sortSearchResults(items, query = '') {
  const want = normTitle(query);
  return [...items].sort((a, b) => {
    const score = item => {
      let s = 0;
      const t1 = normTitle(item.isMovie ? item.title : item.name);
      const t2 = normTitle(item.isMovie ? item.original_title : item.original_name);
      if (want && (t1 === want || t2 === want)) s += 1000;
      else if (want && (t1.startsWith(want) || t2.startsWith(want))) s += 400;
      else if (want && (t1.includes(want) || t2.includes(want))) s += 150;
      if (item.poster_path) s += 80;
      s += Math.min(Number(item.popularity || 0), 300);
      s += Math.min(Number(item.vote_count || 0) / 100, 200);
      return s;
    };
    return score(b) - score(a);
  });
}

function buildCaptionWithLimit(lines, maxLen = 1000) {
  const joined = lines.filter(Boolean).join('\n');
  if (joined.length <= maxLen) return joined;
  return `${joined.slice(0, maxLen - 3)}...`;
}

function buildTrailerUrl(videos) {
  const list = Array.isArray(videos?.results) ? videos.results : [];
  const trailer =
    list.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.key) ||
    list.find(v => v.site === 'YouTube' && v.type === 'Teaser' && v.key) ||
    list.find(v => v.site === 'YouTube' && v.key);
  return trailer ? `https://www.youtube.com/watch?v=${encodeURIComponent(trailer.key)}` : '';
}

function translateSeriesStatus(status) {
  const map = {
    'Returning Series': 'در حال پخش',
    Ended: 'پایان‌یافته',
    Canceled: 'لغوشده',
    'In Production': 'در حال تولید',
    Planned: 'برنامه‌ریزی‌شده',
    Pilot: 'پایلوت',
  };
  return map[status] || '';
}

function getConfig(env) {
  const token = env.BOT_TOKEN;
  return {
    token,
    telegramApi: `https://api.telegram.org/bot${token}`,
    botUsername: env.BOT_USERNAME || DEFAULT_BOT_USERNAME,
    channelUsername: env.CHANNEL_USERNAME || DEFAULT_CHANNEL_USERNAME,
    channelUrl: env.CHANNEL_URL || DEFAULT_CHANNEL_URL,
    siteUrl: env.SITE_URL || DEFAULT_SITE_URL,
    tmdbApiKey: env.TMDB_API_KEY || DEFAULT_TMDB_API_KEY,
    webhookSecret: env.WEBHOOK_SECRET || '',
  };
}

async function telegramCall(telegramApi, method, payload) {
  try {
    const response = await fetch(`${telegramApi}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!data.ok) {
      console.error(`Telegram API ${method} failed:`, data.description);
    }
    return data;
  } catch (error) {
    console.error(`Telegram API ${method} error:`, error);
    return { ok: false };
  }
}

async function sendMessage(cfg, chatId, text, buttons = null, extra = {}) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  };
  if (buttons) {
    payload.reply_markup = { inline_keyboard: buttons };
  }
  return telegramCall(cfg.telegramApi, 'sendMessage', payload);
}

async function editOrSendMessage(cfg, chatId, messageId, text, buttons = null, isPhotoMessage = false) {
  if (messageId && !isPhotoMessage) {
    const payload = {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    };
    if (buttons) {
      payload.reply_markup = { inline_keyboard: buttons };
    }
    const res = await telegramCall(cfg.telegramApi, 'editMessageText', payload);
    if (res.ok) return res;
  }
  return sendMessage(cfg, chatId, text, buttons);
}

async function sendPhotoWithCaption(cfg, chatId, photoUrl, caption, buttons = null) {
  const safeCaption = caption.length > 1020 ? `${caption.slice(0, 1017)}...` : caption;
  const payload = {
    chat_id: chatId,
    photo: photoUrl || DEFAULT_POSTER,
    caption: safeCaption,
    parse_mode: 'HTML',
  };
  if (buttons) {
    payload.reply_markup = { inline_keyboard: buttons };
  }
  let res = await telegramCall(cfg.telegramApi, 'sendPhoto', payload);
  if (!res.ok && photoUrl && photoUrl !== DEFAULT_POSTER) {
    res = await telegramCall(cfg.telegramApi, 'sendPhoto', {
      ...payload,
      photo: DEFAULT_POSTER,
    });
  }
  if (!res.ok) {
    await sendMessage(cfg, chatId, safeCaption, buttons);
  }
  return res;
}

async function editMessageMediaWithCaption(cfg, chatId, messageId, photoUrl, caption, buttons = null) {
  const safeCaption = caption.length > 1020 ? `${caption.slice(0, 1017)}...` : caption;
  if (messageId) {
    const payload = {
      chat_id: chatId,
      message_id: messageId,
      media: {
        type: 'photo',
        media: photoUrl || DEFAULT_POSTER,
        caption: safeCaption,
        parse_mode: 'HTML',
      },
    };
    if (buttons) {
      payload.reply_markup = { inline_keyboard: buttons };
    }
    const res = await telegramCall(cfg.telegramApi, 'editMessageMedia', payload);
    if (res.ok) return res;
  }
  return sendPhotoWithCaption(cfg, chatId, photoUrl, safeCaption, buttons);
}

async function answerCallback(cfg, callbackQueryId, text = '', showAlert = false) {
  return telegramCall(cfg.telegramApi, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text,
    show_alert: showAlert,
  });
}

async function sendChatAction(cfg, chatId, action = 'typing') {
  if (!chatId) return;
  await telegramCall(cfg.telegramApi, 'sendChatAction', {
    chat_id: chatId,
    action,
  });
}

async function registerBotCommands(cfg) {
  return telegramCall(cfg.telegramApi, 'setMyCommands', {
    commands: [
      { command: 'start', description: 'منوی اصلی ربات' },
      { command: 'trending', description: 'ترندهای امروز با پوستر' },
      { command: 'popular', description: 'محبوب‌ترین فیلم‌ها و سریال‌ها' },
      { command: 'apps', description: 'دانلود اپ اندروید، تی‌وی و ریموت' },
      { command: 'help', description: 'راهنمای استفاده از ربات' },
    ],
  });
}

async function answerInlineQuery(cfg, inlineQueryId, results, extra = {}) {
  return telegramCall(cfg.telegramApi, 'answerInlineQuery', {
    inline_query_id: inlineQueryId,
    results,
    cache_time: 300,
    button: {
      text: '📱 دانلود اپلیکیشن‌های فیری مووی',
      start_parameter: 'apps',
    },
    ...extra,
  });
}

async function checkChannelMembership(cfg, userId) {
  try {
    const response = await fetch(
      `${cfg.telegramApi}/getChatMember?chat_id=${encodeURIComponent(cfg.channelUsername)}&user_id=${userId}`
    );
    const data = await response.json();
    if (!data.ok) {
      console.error('Channel membership check failed:', data.description);
      return false;
    }
    return ['member', 'administrator', 'creator'].includes(data.result?.status);
  } catch (error) {
    console.error('getChatMember error:', error);
    return false;
  }
}

async function ensureGenreCache(type, apiKey) {
  if (genreCache[type]) return genreCache[type];
  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/genre/${type}/list?api_key=${apiKey}&language=${LANGUAGE}`
    );
    if (!response.ok) return null;
    const data = await response.json();
    genreCache[type] = new Map((data.genres || []).map(g => [g.id, g.name]));
    return genreCache[type];
  } catch (error) {
    console.error('fetchGenres error:', error);
    return null;
  }
}

async function fetchGenres(genreIds, type, apiKey) {
  if (!Array.isArray(genreIds) || genreIds.length === 0) return 'نامشخص';
  const map = await ensureGenreCache(type, apiKey);
  if (!map) return 'نامشخص';
  const names = genreIds.map(id => map.get(id)).filter(Boolean);
  return names.length > 0 ? names.join('، ') : 'نامشخص';
}

async function searchTmdb(query, apiKey) {
  const encoded = encodeURIComponent(query);
  const movieUrl = `https://api.themoviedb.org/3/search/movie?api_key=${apiKey}&language=${LANGUAGE}&query=${encoded}`;
  const tvUrl = `https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&language=${LANGUAGE}&query=${encoded}`;
  const [movieRes, tvRes] = await Promise.all([
    fetch(movieUrl).then(r => (r.ok ? r.json() : { results: [] })),
    fetch(tvUrl).then(r => (r.ok ? r.json() : { results: [] })),
  ]);
  const movies = (movieRes.results || []).slice(0, 10).map(item => ({ ...item, isMovie: true }));
  const tvSeries = (tvRes.results || []).slice(0, 10).map(item => ({ ...item, isMovie: false }));
  return {
    movies,
    tvSeries,
    combined: sortSearchResults([...movies, ...tvSeries], query),
  };
}

async function fetchTrending(apiKey) {
  const url = `https://api.themoviedb.org/3/trending/all/day?api_key=${apiKey}&language=${LANGUAGE}`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  return (data.results || [])
    .filter(item => item.media_type === 'movie' || item.media_type === 'tv')
    .slice(0, 10)
    .map(item => ({ ...item, isMovie: item.media_type === 'movie' }));
}

async function fetchPopular(apiKey) {
  const movieUrl = `https://api.themoviedb.org/3/movie/popular?api_key=${apiKey}&language=${LANGUAGE}&page=1`;
  const tvUrl = `https://api.themoviedb.org/3/tv/popular?api_key=${apiKey}&language=${LANGUAGE}&page=1`;
  const [movieRes, tvRes] = await Promise.all([
    fetch(movieUrl).then(r => (r.ok ? r.json() : { results: [] })),
    fetch(tvUrl).then(r => (r.ok ? r.json() : { results: [] })),
  ]);
  const movies = (movieRes.results || []).slice(0, 5).map(item => ({ ...item, isMovie: true }));
  const tvSeries = (tvRes.results || []).slice(0, 5).map(item => ({ ...item, isMovie: false }));
  return sortSearchResults([...movies, ...tvSeries]).slice(0, 10);
}

async function fetchDetails(itemId, isMovie, apiKey) {
  const endpoint = isMovie ? 'movie' : 'tv';
  const url = `https://api.themoviedb.org/3/${endpoint}/${itemId}?api_key=${apiKey}&language=${LANGUAGE}&append_to_response=external_ids,videos,credits`;
  const response = await fetch(url);
  if (!response.ok) return null;
  return response.json();
}

async function fetchLatestAppRelease(app) {
  const fallback = {
    version: 'آخرین نسخه',
    downloadUrl: app.releasesUrl,
    publishedAt: '',
    apkName: '',
    sizeMb: '',
  };

  try {
    const response = await fetch(`https://api.github.com/repos/${app.repo}/releases/latest`, {
      headers: {
        'User-Agent': 'FreeMovieIRBot-CloudflareWorker',
        Accept: 'application/vnd.github+json',
      },
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    const apkAsset = (data.assets || []).find(a =>
      typeof a.name === 'string' && /\.(apk|xpi|crx|zip)$/i.test(a.name)
    );
    const sizeMb = apkAsset?.size ? (apkAsset.size / (1024 * 1024)).toFixed(1) : '';
    const publishedAt = data.published_at ? data.published_at.slice(0, 10) : '';

    return {
      version: data.tag_name || data.name || 'آخرین نسخه',
      downloadUrl: apkAsset?.browser_download_url || data.html_url || app.releasesUrl,
      publishedAt,
      apkName: apkAsset?.name || '',
      sizeMb,
    };
  } catch (error) {
    console.error(`GitHub release fetch error for ${app.repo}:`, error);
    return fallback;
  }
}

function getMainMenuContent(cfg) {
  const text =
    `🎬 <b>به ربات رسمی فیری مووی خوش اومدی!</b>\n\n` +
    `با این ربات می‌تونی:\n` +
    `• اسم فیلم یا سریال رو همین‌جا بفرستی و سریع <b>پوستر + لینک دانلود</b> بگیری\n` +
    `• در هر چتی با <code>@${escapeHtml(cfg.botUsername)}</code> جستجوی اینلاین با <b>پوستر واقعی</b> بزنی\n` +
    `• <b>ترندها</b> و <b>محبوب‌ترین‌ها</b> رو به صورت گالری پوستر مرور کنی\n` +
    `• آخرین نسخه اپ‌های رسمی <b>اندروید</b>، <b>تی‌وی</b>، <b>ریموت</b> و افزونه‌ها رو دانلود کنی\n\n` +
    `یکی از گزینه‌های زیر رو انتخاب کن 👇`;

  const buttons = [
    [{ text: '✨ مینی اپ فیری مووی', web_app: { url: `${cfg.workerUrl}/app` } }],
    [
      { text: '🎬 جستجوی اینلاین با پوستر', switch_inline_query_current_chat: '' },
      { text: '🔥 ترندهای امروز', callback_data: 'trend_0' },
    ],
    [
      { text: '⭐ محبوب‌ترین‌ها', callback_data: 'pop_0' },
      { text: '📱 دانلود اپ‌ها', callback_data: 'apps_menu' },
    ],
    [
      { text: '📢 کانال ما', url: cfg.channelUrl },
      { text: '🌐 وب‌سایت', url: cfg.siteUrl },
    ],
    [{ text: 'ℹ️ راهنما', callback_data: 'help_menu' }],
  ];
  return { text, buttons };
}

function getAppsMenuContent() {
  const text =
    `📦 <b>مرکز دانلود اپلیکیشن‌های رسمی فیری مووی</b>\n\n` +
    `برای دریافت مستقیم آخرین نسخه (APK) یکی از اپلیکیشن‌های زیر رو انتخاب کن:\n\n` +
    `📱 <b>اندروید (موبایل و تبلت)</b> — پخش و دانلود سریع\n` +
    `📺 <b>اندروید تی‌وی</b> — مخصوص تلویزیون و اندروید باکس\n` +
    `🎮 <b>ریموت کنترل تی‌وی</b> — کنترل تلویزیون از روی گوشی`;

  const buttons = [
    [{ text: '📱 دانلود اپلیکیشن اندروید', callback_data: 'app_android' }],
    [{ text: '📺 دانلود اپلیکیشن اندروید تی‌وی', callback_data: 'app_tv' }],
    [{ text: '🎮 دانلود اپلیکیشن ریموت کنترل', callback_data: 'app_remote' }],
    [
      { text: '🌐 افزونه کروم', callback_data: 'app_chrome' },
      { text: '🦊 افزونه فایرفاکس', callback_data: 'app_firefox' },
    ],
    [{ text: '🔙 بازگشت به منوی اصلی', callback_data: 'main_menu' }],
  ];
  return { text, buttons };
}

function getHelpMenuContent(cfg) {
  const text =
    `ℹ️ <b>راهنمای استفاده از ربات فیری مووی</b>\n\n` +
    `<b>۱. جستجوی سریع با پوستر در همین چت:</b>\n` +
    `کافیه اسم فیلم یا سریال (فارسی یا انگلیسی) رو بفرستی.\n\n` +
    `<b>۲. جستجوی اینلاین با پوستر در هر چتی:</b>\n` +
    `<code>@${escapeHtml(cfg.botUsername)} The Matrix</code>\n` +
    `یا فقط <code>@${escapeHtml(cfg.botUsername)}</code> برای دیدن ترندهای امروز!\n\n` +
    `<b>۳. دستورات سریع:</b>\n` +
    `/start — منوی اصلی\n` +
    `/trending — گالری پوستر ترندهای امروز\n` +
    `/popular — گالری پوستر محبوب‌ترین‌ها\n` +
    `/apps — دانلود اپلیکیشن‌های اندروید، تی‌وی، ریموت و افزونه‌ها\n` +
    `/help — نمایش همین راهنما`;

  const buttons = [
    [
      { text: '🔥 ترندهای امروز', callback_data: 'trend_0' },
      { text: '📱 دانلود اپ‌ها', callback_data: 'apps_menu' },
    ],
    [{ text: '🔙 بازگشت به منوی اصلی', callback_data: 'main_menu' }],
  ];
  return { text, buttons };
}

const DIRECT_API_BASE = 'https://winappserver.com/playstore/api/';
const DIRECT_API_KEY = '1661e8b60126d9f9';

function directApiUrl(endpoint, extra = '') {
  return `${DIRECT_API_BASE}${endpoint}?api_secret_key=${DIRECT_API_KEY}&&version=4.5.0&&sp=1&&country=IR${extra ? `&&${extra}` : ''}`;
}

function normTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractQualityLabel(rawLabel) {
  const m = String(rawLabel || '').match(/(2160|1440|1080|720|480|360)\s*p/i);
  return m ? `${m[1]}p` : '';
}

function safeHttpUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

async function fetchDirectLinksForItem({ title, imdbId, year, isMovie }) {
  if (!title) return [];
  const bucket = isMovie ? 'movie' : 'tvseries';
  try {
    const searchRes = await fetch(directApiUrl('search', `q=${encodeURIComponent(title)}`));
    if (!searchRes.ok) return [];
    const searchData = await searchRes.json();
    const list = Array.isArray(searchData?.[bucket]) ? searchData[bucket] : [];
    if (list.length === 0) return [];

    const wantTitle = normTitle(title);
    const wantYear = String(year || '').slice(0, 4);
    const wantImdb = String(imdbId || '').toLowerCase();

    const ranked = [...list]
      .sort((a, b) => {
        const score = item => {
          let s = 0;
          const t = normTitle(item.title);
          const y = String(item.release || '').slice(0, 4);
          if (t && wantTitle && t === wantTitle) s += 10;
          else if (t && wantTitle && t.includes(wantTitle)) s += 4;
          if (wantYear && y === wantYear) s += 5;
          return s;
        };
        return score(b) - score(a);
      })
      .slice(0, 3);

    for (const candidate of ranked) {
      if (!candidate?.videos_id) continue;
      const detailRes = await fetch(
        directApiUrl('get_single_details', `type=${bucket}&&id=${encodeURIComponent(candidate.videos_id)}`)
      );
      if (!detailRes.ok) continue;
      const detail = await detailRes.json();
      if (!detail || typeof detail !== 'object') continue;

      const gotImdb = String(detail.imdbid || '').toLowerCase();
      const gotYear = String(detail.release || '').slice(0, 4);
      const imdbMatch = wantImdb && gotImdb && gotImdb === wantImdb;
      const titleMatch = normTitle(detail.title) === wantTitle && (!wantYear || gotYear === wantYear);
      if (!imdbMatch && !titleMatch) continue;

      if (isMovie) {
        const rawLinks = Array.isArray(detail.download_links) && detail.download_links.length
          ? detail.download_links
          : Array.isArray(detail.videos) ? detail.videos : [];
        const links = [];
        for (const entry of rawLinks) {
          const url = safeHttpUrl(entry?.download_url || entry?.file_url);
          if (!url) continue;
          const q = extractQualityLabel(entry?.label);
          links.push({
            label: q ? `⚡ لینک مستقیم ${q}` : `⚡ لینک مستقیم ${links.length + 1}`,
            url,
          });
          if (links.length >= 4) break;
        }
        return links;
      }

      const seasons = Array.isArray(detail.season) ? detail.season : [];
      const links = [];
      for (const s of seasons.slice(0, 2)) {
        const episodes = Array.isArray(s?.episodes) ? s.episodes : [];
        for (const ep of episodes.slice(0, 2)) {
          const url = safeHttpUrl(ep?.file_url || ep?.download_url);
          if (!url) continue;
          const epTitle = ep?.episodes_name || `قسمت ${links.length + 1}`;
          links.push({
            label: `⚡ ${String(epTitle).replace(/moviejavan|مووی\s*جوان/gi, '').trim().slice(0, 28) || `لینک مستقیم ${links.length + 1}`}`,
            url,
          });
          if (links.length >= 4) break;
        }
        if (links.length >= 4) break;
      }
      return links;
    }
  } catch (error) {
    console.error('direct links fetch error:', error);
  }
  return [];
}

async function sendItemDetails(cfg, chatId, itemId, isMovie) {
  const details = await fetchDetails(itemId, isMovie, cfg.tmdbApiKey);
  const typeLabel = isMovie ? 'فیلم' : 'سریال';

  if (!details) {
    await sendMessage(cfg, chatId, `❌ متأسفم! نتونستم اطلاعات این ${typeLabel} رو پیدا کنم.`);
    return;
  }

  const meta = getItemMeta(details, isMovie);
  const genres = escapeHtml((details.genres || []).map(g => g.name).join('، ') || 'نامشخص');
  const imdbId = details.external_ids?.imdb_id || '';
  const trailerUrl = buildTrailerUrl(details.videos);
  const castNames = Array.isArray(details.credits?.cast)
    ? details.credits.cast.slice(0, 3).map(c => c.name).filter(Boolean)
    : [];
  const directorNames = isMovie
    ? (details.credits?.crew || []).filter(c => c.job === 'Director').slice(0, 2).map(c => c.name).filter(Boolean)
    : (details.created_by || []).slice(0, 2).map(c => c.name).filter(Boolean);

  const ratingLine = meta.voteCount
    ? `⭐ امتیاز: <b>${meta.rating}/10</b> (${escapeHtml(meta.voteCount)} رأی)`
    : `⭐ امتیاز: <b>${meta.rating}/10</b>`;

  const captionLines = [
    `${meta.icon} <b>${meta.titleFa} (${meta.year})</b>`,
    meta.rawTitleEn !== meta.rawTitleFa ? `📝 ${meta.titleEn}` : '',
    isMovie
      ? `${ratingLine} | ⏳ ${details.runtime ? `${details.runtime} دقیقه` : 'نامشخص'}`
      : `${ratingLine} | 📅 ${details.number_of_seasons || 0} فصل${details.number_of_episodes ? ` (${details.number_of_episodes} قسمت)` : ''}`,
    !isMovie && translateSeriesStatus(details.status) ? `📡 وضعیت: <b>${translateSeriesStatus(details.status)}</b>` : '',
    `🎭 ژانر: ${genres}`,
    directorNames.length ? `${isMovie ? '🎬 کارگردان' : '✍️ سازنده'}: ${escapeHtml(directorNames.join('، '))}` : '',
    castNames.length ? `👥 بازیگران: ${escapeHtml(castNames.join('، '))}` : '',
    '',
    `📖 ${escapeHtml(truncateText(meta.overview, 260))}`,
    '',
    `🤖 @${escapeHtml(cfg.botUsername)}`,
  ];

  const caption = buildCaptionWithLimit(captionLines, 1000);
  const buttons = [];

  if (isMovie) {
    const imdbShort = imdbId ? imdbId.replace('tt', '') : '';

    if (imdbShort) {
      buttons.push([
        { text: '📥 لینک اصلی', url: `https://berlin.saymyname.website/Movies/${meta.year}/${imdbShort}/` },
        { text: '📥 لینک کمکی ۱', url: `https://tokyo.saymyname.website/Movies/${meta.year}/${imdbShort}/` },
      ]);
      buttons.push([
        { text: '📥 لینک کمکی ۲', url: `https://nairobi.saymyname.website/Movies/${meta.year}/${imdbShort}/` },
        { text: '💬 زیرنویس فارسی', url: `http://subtitlestar.com/go-to.php?imdb-id=${imdbId}&movie-name=${encodeURIComponent(meta.rawTitleEn)}` },
      ]);
    }
    const siteRow = [{ text: '🌐 مشاهده در سایت', url: `${cfg.siteUrl}/movie/index.html?id=${itemId}` }];
    if (trailerUrl) {
      siteRow.push({ text: '🎞 تریلر', url: trailerUrl });
    } else if (imdbId) {
      siteRow.push({
        text: '⚠️ گزارش خرابی',
        url: `https://github.com/FreeMovieIR/freemovieir.github.io/issues/new?title=${encodeURIComponent(`گزارش لینک خراب: ${meta.rawTitleEn} (${meta.year})`)}&body=${encodeURIComponent(`عنوان: ${meta.rawTitleEn}\nسال: ${meta.year}\nIMDb: ${imdbId}\nTMDb: ${itemId}`)}`,
      });
    }
    buttons.push(siteRow);
    if (trailerUrl && imdbId) {
      buttons.push([{
        text: '⚠️ گزارش خرابی',
        url: `https://github.com/FreeMovieIR/freemovieir.github.io/issues/new?title=${encodeURIComponent(`گزارش لینک خراب: ${meta.rawTitleEn} (${meta.year})`)}&body=${encodeURIComponent(`عنوان: ${meta.rawTitleEn}\nسال: ${meta.year}\nIMDb: ${imdbId}\nTMDb: ${itemId}`)}`,
      }]);
    }
  } else {
    const seasons = details.number_of_seasons || 0;

    if (imdbId && seasons > 0) {
      for (let season = 1; season <= Math.min(seasons, 2); season++) {
        buttons.push([
          { text: `📥 فصل ${season} - کیفیت 1`, url: `https://subtitle.saymyname.website/DL/filmgir/?i=${imdbId}&f=${season}&q=1` },
          { text: `📥 کیفیت 2`, url: `https://subtitle.saymyname.website/DL/filmgir/?i=${imdbId}&f=${season}&q=2` },
        ]);
        buttons.push([
          { text: `📥 کیفیت 3`, url: `https://subtitle.saymyname.website/DL/filmgir/?i=${imdbId}&f=${season}&q=3` },
          { text: `📥 کیفیت 4`, url: `https://subtitle.saymyname.website/DL/filmgir/?i=${imdbId}&f=${season}&q=4` },
        ]);
      }
      buttons.push([
        { text: '💬 زیرنویس فارسی', url: `http://subtitlestar.com/go-to.php?imdb-id=${imdbId}&movie-name=${encodeURIComponent(meta.rawTitleEn)}` },
      ]);
    }
    const siteRow = [{ text: '🌐 مشاهده در سایت', url: `${cfg.siteUrl}/series/index.html?id=${itemId}` }];
    if (trailerUrl) {
      siteRow.push({ text: '🎞 تریلر', url: trailerUrl });
    } else if (imdbId) {
      siteRow.push({
        text: '⚠️ گزارش خرابی',
        url: `https://github.com/FreeMovieIR/freemovieir.github.io/issues/new?title=${encodeURIComponent(`گزارش لینک خراب سریال: ${meta.rawTitleEn}`)}&body=${encodeURIComponent(`سریال: ${meta.rawTitleEn}\nIMDb: ${imdbId}\nTMDb: ${itemId}`)}`,
      });
    }
    buttons.push(siteRow);
    if (trailerUrl && imdbId) {
      buttons.push([{
        text: '⚠️ گزارش خرابی',
        url: `https://github.com/FreeMovieIR/freemovieir.github.io/issues/new?title=${encodeURIComponent(`گزارش لینک خراب سریال: ${meta.rawTitleEn}`)}&body=${encodeURIComponent(`سریال: ${meta.rawTitleEn}\nIMDb: ${imdbId}\nTMDb: ${itemId}`)}`,
      }]);
    }
  }

  const directLinks = await fetchDirectLinksForItem({
    title: meta.rawTitleEn || meta.rawTitleFa,
    imdbId,
    year: meta.year,
    isMovie,
  });

  if (directLinks.length > 0) {
    for (let i = 0; i < directLinks.length; i += 2) {
      const row = directLinks.slice(i, i + 2).map(l => ({ text: l.label, url: l.url }));
      buttons.unshift(row);
    }
  }

  buttons.push([
    {
      text: '📤 اشتراک‌گذاری',
      url: `https://t.me/share/url?url=${encodeURIComponent(
        `https://t.me/${cfg.botUsername}?start=${meta.typeKey}_${itemId}`
      )}&text=${encodeURIComponent(`${meta.icon} ${meta.rawTitleFa} (${meta.year}) — امتیاز ${meta.rating}/10`)}`,
    },
    { text: '📱 دانلود اپ‌ها', callback_data: 'apps_menu' },
  ]);
  buttons.push([
    { text: '🔥 ترندها', callback_data: 'trend_0' },
    { text: '🏠 منوی اصلی', callback_data: 'main_menu' },
  ]);

  await sendChatAction(cfg, chatId, 'upload_photo');
  await sendPhotoWithCaption(cfg, chatId, meta.posterUrl, caption, buttons);
}

async function buildInlineResult(cfg, item, isMovie) {
  const meta = getItemMeta(item, isMovie);
  const genreType = isMovie ? 'movie' : 'tv';
  const genres = await fetchGenres(item.genre_ids, genreType, cfg.tmdbApiKey);
  const ratingText = meta.voteCount ? `${meta.rating}/10 (${meta.voteCount})` : `${meta.rating}/10`;
  const deepLink = `https://t.me/${cfg.botUsername}?start=${meta.typeKey}_${meta.id}`;
  const siteLink = `${cfg.siteUrl}/${isMovie ? 'movie' : 'series'}/index.html?id=${meta.id}`;

  const caption = buildCaptionWithLimit([
    `${meta.icon} <b>${meta.titleFa} (${meta.year})</b>`,
    meta.rawTitleEn !== meta.rawTitleFa ? `📝 ${meta.titleEn}` : '',
    `⭐ <b>${escapeHtml(ratingText)}</b> | 🎭 ${escapeHtml(genres)}`,
    '',
    `📖 ${escapeHtml(truncateText(meta.overview, 220))}`,
    '',
    `🤖 @${escapeHtml(cfg.botUsername)}`,
  ], 1000);

  const replyMarkup = {
    inline_keyboard: [
      [
        { text: '📥 دانلود و جزئیات کامل', url: deepLink },
        { text: '📽️ تماشا در سایت', url: siteLink },
      ],
      [
        { text: '🔎 جستجوی جدید', switch_inline_query_current_chat: '' },
      ],
    ],
  };

  if (meta.hasPoster) {
    return {
      type: 'photo',
      id: `${meta.typeKey}_${meta.id}`,
      photo_url: meta.posterUrl,
      thumbnail_url: meta.thumbUrl,
      photo_width: 500,
      photo_height: 750,
      title: `${meta.icon} ${meta.rawTitleFa} (${meta.year})`,
      description: `${meta.rawTitleEn} | ⭐ ${meta.rating}/10 | ${genres}`,
      caption,
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    };
  }

  return {
    type: 'article',
    id: `${meta.typeKey}_${meta.id}`,
    title: `${meta.icon} ${meta.rawTitleFa} (${meta.year})`,
    description: `${meta.rawTitleEn} | ⭐ ${meta.rating}/10 | ${genres}`,
    thumbnail_url: DEFAULT_POSTER,
    input_message_content: {
      message_text: caption,
      parse_mode: 'HTML',
      link_preview_options: {
        is_disabled: false,
        url: DEFAULT_POSTER,
        prefer_large_media: true,
        show_above_text: true,
      },
    },
    reply_markup: replyMarkup,
  };
}

async function handleInlineQuery(cfg, inlineQuery) {
  const query = (inlineQuery.query || '').trim();
  const inlineQueryId = inlineQuery.id;

  let items = [];
  try {
    if (!query) {
      const [trending] = await Promise.all([
        fetchTrending(cfg.tmdbApiKey),
        ensureGenreCache('movie', cfg.tmdbApiKey),
        ensureGenreCache('tv', cfg.tmdbApiKey),
      ]);
      items = trending.slice(0, 12);
    } else {
      const [searchRes] = await Promise.all([
        searchTmdb(query, cfg.tmdbApiKey),
        ensureGenreCache('movie', cfg.tmdbApiKey),
        ensureGenreCache('tv', cfg.tmdbApiKey),
      ]);
      items = searchRes.combined.slice(0, 12);
    }
  } catch (error) {
    console.error('Inline search error:', error);
    await answerInlineQuery(cfg, inlineQueryId, []);
    return;
  }

  const results = await Promise.all(items.map(item => buildInlineResult(cfg, item, item.isMovie)));
  await answerInlineQuery(cfg, inlineQueryId, results, {
    cache_time: query ? 300 : 120,
  });
}

async function handleGalleryMenu(cfg, chatId, messageId, source = 'trending', index = 0) {
  const isTrending = source === 'trending';
  const prefix = isTrending ? 'trend' : 'pop';
  const heading = isTrending ? '🔥 ترندهای امروز' : '⭐ محبوب‌ترین‌ها';

  await sendChatAction(cfg, chatId, 'upload_photo');
  const items = isTrending
    ? await fetchTrending(cfg.tmdbApiKey)
    : await fetchPopular(cfg.tmdbApiKey);

  if (items.length === 0) {
    await editOrSendMessage(
      cfg,
      chatId,
      messageId,
      `❌ دریافت لیست ${isTrending ? 'ترندها' : 'محبوب‌ترین‌ها'} ممکن نشد. دوباره تلاش کن.`,
      [[{ text: '🏠 منوی اصلی', callback_data: 'main_menu' }]]
    );
    return;
  }

  const total = items.length;
  const safeIndex = ((Number(index) || 0) % total + total) % total;
  const current = items[safeIndex];
  const meta = getItemMeta(current, current.isMovie);
  const genres = await fetchGenres(current.genre_ids, current.isMovie ? 'movie' : 'tv', cfg.tmdbApiKey);
  const ratingText = meta.voteCount ? `${meta.rating}/10 (${meta.voteCount} رأی)` : `${meta.rating}/10`;

  const caption = buildCaptionWithLimit([
    `${heading}  •  <b>${safeIndex + 1} از ${total}</b>`,
    '',
    `${meta.icon} <b>${meta.titleFa} (${meta.year})</b>`,
    meta.rawTitleEn !== meta.rawTitleFa ? `📝 ${meta.titleEn}` : '',
    `⭐ <b>${escapeHtml(ratingText)}</b> | 🎭 ${escapeHtml(genres)}`,
    '',
    `📖 ${escapeHtml(truncateText(meta.overview, 220))}`,
  ], 1000);

  const prevIndex = (safeIndex - 1 + total) % total;
  const nextIndex = (safeIndex + 1) % total;

  const buttons = [
    [
      { text: '📥 دانلود و جزئیات کامل', callback_data: `${meta.isMovie ? 'details' : 'seriesdetails'}_${meta.id}` },
    ],
    [
      { text: '⬅️ قبلی', callback_data: `${prefix}_${prevIndex}` },
      { text: `${safeIndex + 1} / ${total}`, callback_data: `${prefix}_${safeIndex}` },
      { text: 'بعدی ➡️', callback_data: `${prefix}_${nextIndex}` },
    ],
    [
      { text: isTrending ? '⭐ محبوب‌ترین‌ها' : '🔥 ترندهای امروز', callback_data: isTrending ? 'pop_0' : 'trend_0' },
      { text: '📽️ سایت', url: `${cfg.siteUrl}/${meta.isMovie ? 'movie' : 'series'}/index.html?id=${meta.id}` },
    ],
    [
      { text: '🏠 منوی اصلی', callback_data: 'main_menu' },
    ],
  ];

  await editMessageMediaWithCaption(cfg, chatId, messageId, meta.posterUrl, caption, buttons);
}

async function handleTextSearch(cfg, chatId, query) {
  await sendChatAction(cfg, chatId, 'typing');
  let combined = [];
  try {
    ({ combined } = await searchTmdb(query, cfg.tmdbApiKey));
  } catch (error) {
    console.error('Direct search error:', error);
    await sendMessage(cfg, chatId, '❌ خطا در ارتباط با سرور جستجو. لطفاً دوباره تلاش کن.');
    return;
  }

  if (combined.length === 0) {
    await sendMessage(
      cfg,
      chatId,
      `🔍 نتیجه‌ای برای <b>${escapeHtml(query)}</b> پیدا نشد.\nاسم انگلیسی یا فارسی دقیق‌تر رو امتحان کن.`,
      [
        [
          { text: '🔥 ترندهای امروز', callback_data: 'trend_0' },
          { text: '📱 دانلود اپ‌ها', callback_data: 'apps_menu' },
        ],
      ]
    );
    return;
  }

  const results = combined.slice(0, 10);
  const lines = [
    `🔎 نتایج جستجو برای «<b>${escapeHtml(query)}</b>» (${results.length} مورد):`,
    'کدوم رو می‌خوای؟ از لیست زیر انتخاب کن تا پوستر، اطلاعات و لینک دانلودش برات ارسال بشه 👇',
    '',
  ];
  const buttons = [];

  results.forEach((item, idx) => {
    const m = getItemMeta(item, item.isMovie);
    const shortTitle = truncateText(m.rawTitleFa, 30);
    const yearPart = m.year !== 'نامشخص' ? ` (${m.year})` : '';
    const ratingPart = item.vote_average ? ` ⭐${m.rating}` : '';
    const enPart = m.rawTitleEn !== m.rawTitleFa ? ` — ${escapeHtml(truncateText(m.rawTitleEn, 28))}` : '';

    lines.push(`${idx + 1}. ${m.icon} <b>${m.titleFa}${yearPart}</b>${enPart}${ratingPart}`);
    buttons.push([
      {
        text: `${idx + 1}. ${m.icon} ${shortTitle}${yearPart}${ratingPart}`,
        callback_data: `${m.isMovie ? 'details' : 'seriesdetails'}_${m.id}`,
      },
    ]);
  });

  buttons.push([
    { text: '🖼 نمایش با پوستر (اینلاین)', switch_inline_query_current_chat: query },
    { text: '🏠 منوی اصلی', callback_data: 'main_menu' },
  ]);

  await sendMessage(cfg, chatId, lines.join('\n'), buttons);
}

async function handleAppDetail(cfg, chatId, messageId, appKey) {
  const app = APPS[appKey];
  if (!app) return;

  const release = await fetchLatestAppRelease(app);
  const metaLines = [
    `• نسخه: <b>${escapeHtml(release.version)}</b>`,
    release.publishedAt ? `• تاریخ انتشار: <b>${escapeHtml(release.publishedAt)}</b>` : '',
    release.sizeMb ? `• حجم فایل: <b>${escapeHtml(release.sizeMb)} مگابایت</b>` : '',
    `• پیش‌نیاز: <b>${escapeHtml(app.requirements)}</b>`,
  ].filter(Boolean);

  const text =
    `${app.icon} <b>${escapeHtml(app.title)}</b>\n\n` +
    `${escapeHtml(app.description)}\n\n` +
    metaLines.join('\n');

  const buttons = [
    [{ text: `📥 دانلود مستقیم (${release.version})`, url: release.downloadUrl }],
    [{ text: '📄 صفحه انتشار در GitHub', url: app.releasesUrl }],
    [
      { text: '🔙 لیست اپلیکیشن‌ها', callback_data: 'apps_menu' },
      { text: '🏠 منوی اصلی', callback_data: 'main_menu' },
    ],
  ];

  await editOrSendMessage(cfg, chatId, messageId, text, buttons);
}

async function handleCallbackQuery(cfg, callbackQuery) {
  const data = callbackQuery.data || '';
  const chatId = callbackQuery.message?.chat?.id || callbackQuery.from?.id;
  const messageId = callbackQuery.message?.message_id;
  const isPhotoMessage = Boolean(callbackQuery.message?.photo);

  if (data === 'check_membership') {
    const isMember = await checkChannelMembership(cfg, callbackQuery.from.id);
    if (!isMember) {
      await answerCallback(cfg, callbackQuery.id, 'هنوز در کانال عضو نشدی!', true);
      return;
    }
    await answerCallback(cfg, callbackQuery.id, 'عضویت تأیید شد ✅');
    const menu = getMainMenuContent(cfg);
    await editOrSendMessage(cfg, chatId, messageId, menu.text, menu.buttons, isPhotoMessage);
    return;
  }

  if (data === 'main_menu') {
    await answerCallback(cfg, callbackQuery.id);
    const menu = getMainMenuContent(cfg);
    await editOrSendMessage(cfg, chatId, messageId, menu.text, menu.buttons, isPhotoMessage);
    return;
  }

  if (data === 'apps_menu') {
    await answerCallback(cfg, callbackQuery.id);
    const menu = getAppsMenuContent();
    await editOrSendMessage(cfg, chatId, messageId, menu.text, menu.buttons, isPhotoMessage);
    return;
  }

  if (data === 'help_menu') {
    await answerCallback(cfg, callbackQuery.id);
    const menu = getHelpMenuContent(cfg);
    await editOrSendMessage(cfg, chatId, messageId, menu.text, menu.buttons, isPhotoMessage);
    return;
  }

  if (data === 'trending_menu' || data.startsWith('trend_')) {
    const idx = data.startsWith('trend_') ? Number(data.replace('trend_', '')) : 0;
    await answerCallback(cfg, callbackQuery.id, 'در حال نمایش ترندها...');
    await handleGalleryMenu(cfg, chatId, isPhotoMessage ? messageId : null, 'trending', idx);
    return;
  }

  if (data === 'popular_menu' || data.startsWith('pop_')) {
    const idx = data.startsWith('pop_') ? Number(data.replace('pop_', '')) : 0;
    await answerCallback(cfg, callbackQuery.id, 'در حال نمایش محبوب‌ترین‌ها...');
    await handleGalleryMenu(cfg, chatId, isPhotoMessage ? messageId : null, 'popular', idx);
    return;
  }

  if (data.startsWith('app_')) {
    await answerCallback(cfg, callbackQuery.id, 'در حال دریافت آخرین نسخه...');
    const appKey = data.replace('app_', '');
    await handleAppDetail(cfg, chatId, isPhotoMessage ? null : messageId, appKey);
    return;
  }

  if (data.startsWith('details_') || data.startsWith('seriesdetails_')) {
    const isMovie = data.startsWith('details_');
    const itemId = isMovie ? data.replace('details_', '') : data.replace('seriesdetails_', '');
    await answerCallback(cfg, callbackQuery.id, 'در حال دریافت اطلاعات...');
    await sendItemDetails(cfg, chatId, itemId, isMovie);
    return;
  }

  await answerCallback(cfg, callbackQuery.id);
}

function renderMiniAppHtml(cfg) {
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>فیری مووی | مینی اپ</title>
  <script src="https://telegram.org/js/telegram-web-app.js"></script>
  <style>
    :root {
      --bg: #0b0e14;
      --card: rgba(255, 255, 255, 0.06);
      --border: rgba(255, 255, 255, 0.12);
      --text: #f3f6fc;
      --muted: #9aa4b8;
      --accent: #e50914;
      --accent2: #10b981;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Vazirmatn", "Segoe UI", sans-serif; }
    body {
      background: radial-gradient(circle at top right, rgba(229, 9, 20, 0.22), transparent 45%),
                  radial-gradient(circle at bottom left, rgba(16, 185, 129, 0.14), transparent 45%),
                  var(--bg);
      color: var(--text);
      min-height: 100vh;
      padding: 16px;
    }
    .container { max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }
    .card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 16px;
      backdrop-filter: blur(14px);
    }
    .profile { display: flex; align-items: center; gap: 12px; }
    .avatar {
      width: 48px; height: 48px; border-radius: 50%;
      background: linear-gradient(135deg, #e50914, #ff6b6b);
      display: grid; place-items: center; font-weight: 700; font-size: 18px;
      overflow: hidden; flex-shrink: 0;
    }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .profile-meta { flex: 1; min-width: 0; }
    .name { font-size: 16px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status { font-size: 12px; color: var(--accent2); display: flex; align-items: center; gap: 6px; margin-top: 2px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent2); box-shadow: 0 0 8px var(--accent2); }
    .hero-btn {
      width: 100%; border: none; border-radius: 14px; padding: 14px 16px;
      background: linear-gradient(135deg, #e50914, #ff4d4d);
      color: #fff; font-size: 15px; font-weight: 700; cursor: pointer;
      display: flex; align-items: center; justify-content: center; gap: 8px;
      box-shadow: 0 8px 24px rgba(229, 9, 20, 0.35);
      text-decoration: none;
    }
    .section-title { font-size: 13px; color: var(--muted); margin-bottom: 10px; font-weight: 600; }
    .apps { display: flex; flex-direction: column; gap: 10px; }
    .app-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 12px; border-radius: 14px; background: rgba(255,255,255,0.04);
      border: 1px solid rgba(255,255,255,0.08); text-decoration: none; color: var(--text);
    }
    .app-info { display: flex; align-items: center; gap: 10px; }
    .app-icon { font-size: 22px; }
    .app-title { font-size: 14px; font-weight: 600; }
    .app-sub { font-size: 11px; color: var(--muted); }
    .badge { font-size: 11px; background: rgba(16,185,129,0.18); color: #6ee7b7; padding: 4px 10px; border-radius: 999px; font-weight: 600; }
    .footer { text-align: center; font-size: 11px; color: var(--muted); padding: 6px 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="card profile">
      <div class="avatar" id="avatar">FM</div>
      <div class="profile-meta">
        <div class="name" id="userName">کاربر فیری مووی</div>
        <div class="status"><span class="dot"></span><span id="userStatus">وارد شده از طریق تلگرام</span></div>
      </div>
    </div>

    <div class="card" style="text-align:center;">
      <div style="font-size:18px;font-weight:800;margin-bottom:6px;">🎬 فیری مووی</div>
      <div style="font-size:13px;color:var(--muted);margin-bottom:14px;">دسترسی سریع به آرشیو فیلم و سریال، لینک‌های مستقیم و اپلیکیشن‌های رسمی</div>
      <a class="hero-btn" id="openSiteBtn" href="${cfg.siteUrl}">
        🌐 ورود به سایت فیری مووی
      </a>
    </div>

    <div class="card">
      <div class="section-title">📱 دانلود اپلیکیشن‌های رسمی</div>
      <div class="apps">
        <a class="app-row" href="${APPS.android.releasesUrl}" target="_blank">
          <div class="app-info">
            <span class="app-icon">📱</span>
            <div><div class="app-title">اپلیکیشن اندروید</div><div class="app-sub">موبایل و تبلت</div></div>
          </div>
          <span class="badge">دانلود</span>
        </a>
        <a class="app-row" href="${APPS.tv.releasesUrl}" target="_blank">
          <div class="app-info">
            <span class="app-icon">📺</span>
            <div><div class="app-title">اپلیکیشن اندروید تی‌وی</div><div class="app-sub">تلویزیون هوشمند و باکس</div></div>
          </div>
          <span class="badge">دانلود</span>
        </a>
        <a class="app-row" href="${APPS.remote.releasesUrl}" target="_blank">
          <div class="app-info">
            <span class="app-icon">🎮</span>
            <div><div class="app-title">اپلیکیشن ریموت کنترل</div><div class="app-sub">کنترل تی‌وی با گوشی</div></div>
          </div>
          <span class="badge">دانلود</span>
        </a>
        <a class="app-row" href="${APPS.chrome.releasesUrl}" target="_blank">
          <div class="app-info">
            <span class="app-icon">🌐</span>
            <div><div class="app-title">افزونه کروم</div><div class="app-sub">Chrome / Edge / Brave</div></div>
          </div>
          <span class="badge">دانلود</span>
        </a>
        <a class="app-row" href="${APPS.firefox.releasesUrl}" target="_blank">
          <div class="app-info">
            <span class="app-icon">🦊</span>
            <div><div class="app-title">افزونه فایرفاکس</div><div class="app-sub">Mozilla Firefox</div></div>
          </div>
          <span class="badge">دانلود</span>
        </a>
      </div>
    </div>

    <div class="footer">@${escapeHtml(cfg.botUsername)} • FreeMovieIR</div>
  </div>
  <script>
    function resolveTelegramUser() {
      const tg = window.Telegram && window.Telegram.WebApp;
      if (tg) {
        try { tg.ready(); tg.expand(); } catch (_) {}
        if (tg.initDataUnsafe && tg.initDataUnsafe.user) return tg.initDataUnsafe.user;
      }
      try {
        const hashParams = new URLSearchParams((window.location.hash || '').replace(/^#/, ''));
        const webAppData = hashParams.get('tgWebAppData');
        if (webAppData) {
          const dataParams = new URLSearchParams(webAppData);
          const rawUser = dataParams.get('user');
          if (rawUser) return JSON.parse(rawUser);
        }
      } catch (_) {}
      try {
        const qs = new URLSearchParams(window.location.search);
        if (qs.get('tg_name') || qs.get('tg_username')) {
          return {
            first_name: qs.get('tg_name') || '',
            username: qs.get('tg_username') || '',
            photo_url: qs.get('tg_photo') || '',
          };
        }
      } catch (_) {}
      try {
        const saved = JSON.parse(localStorage.getItem('fm_tg_user') || 'null');
        if (saved) return saved;
      } catch (_) {}
      return null;
    }

    const user = resolveTelegramUser();
    if (user) {
      try { localStorage.setItem('fm_tg_user', JSON.stringify(user)); } catch (_) {}
      const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || (user.username ? '@' + user.username : 'کاربر تلگرام');
      document.getElementById('userName').textContent = fullName;
      document.getElementById('userStatus').textContent = user.username ? 'وارد شده • @' + user.username : 'وارد شده با حساب تلگرام';
      const avatar = document.getElementById('avatar');
      if (user.photo_url) {
        avatar.innerHTML = '<img src="' + user.photo_url + '" alt="avatar" />';
      } else {
        avatar.textContent = fullName.charAt(0).toUpperCase();
      }
    }

    document.getElementById('openSiteBtn').addEventListener('click', function (e) {
      e.preventDefault();
      const params = new URLSearchParams();
      if (user) {
        const fullName = [user.first_name, user.last_name].filter(Boolean).join(' ') || 'کاربر تلگرام';
        params.set('tg_name', fullName);
        if (user.username) params.set('tg_username', user.username);
        if (user.photo_url) params.set('tg_photo', user.photo_url);
      }
      const target = '${cfg.siteUrl}/' + (params.toString() ? '?' + params.toString() : '');
      window.location.href = target;
    });
  </script>
</body>
</html>`;
}

async function handleRequest(request, env) {
  const cfg = getConfig(env);
  const url = new URL(request.url);
  cfg.workerUrl = url.origin;

  if (request.method === 'GET' && url.pathname === '/app') {
    return new Response(renderMiniAppHtml(cfg), {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  if (request.method === 'GET' && url.pathname === '/setup-commands') {
    if (!cfg.token) {
      return new Response('BOT_TOKEN is not configured', { status: 500 });
    }
    const result = await registerBotCommands(cfg);
    return new Response(JSON.stringify(result), {
      status: result.ok ? 200 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (request.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: true, service: 'FreeMovieIRBot', status: 'running' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (!cfg.token) {
    console.error('BOT_TOKEN environment variable is missing');
    return new Response('BOT_TOKEN is not configured', { status: 500 });
  }

  if (cfg.webhookSecret) {
    const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token');
    if (secretHeader !== cfg.webhookSecret) {
      return new Response('Unauthorized', { status: 401 });
    }
  }

  try {
    const update = await request.json();
    const chatId =
      update.message?.chat?.id ||
      update.callback_query?.message?.chat?.id ||
      update.chosen_inline_result?.from?.id ||
      null;
    const userId =
      update.message?.from?.id ||
      update.callback_query?.from?.id ||
      update.inline_query?.from?.id ||
      update.chosen_inline_result?.from?.id ||
      null;

    // Channel membership gate (skip for check_membership button so it handles its own alert)
    const isCheckMembershipCallback = update.callback_query?.data === 'check_membership';
    if (userId && !isCheckMembershipCallback && (update.message || update.callback_query)) {
      const isMember = await checkChannelMembership(cfg, userId);
      if (!isMember) {
        const joinText =
          `برای استفاده از ربات، لطفاً ابتدا در کانال <b>${escapeHtml(cfg.channelUsername)}</b> عضو شوید و بعد روی دکمه بررسی عضویت بزنید.`;
        const joinButtons = [
          [{ text: '📢 عضویت در کانال', url: cfg.channelUrl }],
          [{ text: '✅ بررسی عضویت', callback_data: 'check_membership' }],
        ];
        if (update.callback_query) {
          await answerCallback(cfg, update.callback_query.id, 'لطفاً اول در کانال عضو شوید!', true);
        }
        if (chatId) {
          await sendMessage(cfg, chatId, joinText, joinButtons);
        }
        return new Response('OK', { status: 200 });
      }
    }

    if (update.callback_query) {
      await handleCallbackQuery(cfg, update.callback_query);
      return new Response('OK', { status: 200 });
    }

    if (update.inline_query) {
      await handleInlineQuery(cfg, update.inline_query);
      return new Response('OK', { status: 200 });
    }

    if (update.chosen_inline_result) {
      return new Response('OK', { status: 200 });
    }

    if (update.message?.text) {
      const text = update.message.text.trim();
      const parts = text.split(/\s+/);
      const command = parts[0].split('@')[0].toLowerCase();
      const payload = parts[1] || '';

      if (command === '/start') {
        if (payload === 'apps') {
          const menu = getAppsMenuContent();
          await sendMessage(cfg, chatId, menu.text, menu.buttons);
        } else if (payload.startsWith('app_')) {
          await handleAppDetail(cfg, chatId, null, payload.replace('app_', ''));
        } else if (payload.startsWith('movie_')) {
          await sendItemDetails(cfg, chatId, payload.replace('movie_', ''), true);
        } else if (payload.startsWith('series_')) {
          await sendItemDetails(cfg, chatId, payload.replace('series_', ''), false);
        } else {
          const menu = getMainMenuContent(cfg);
          await sendMessage(cfg, chatId, menu.text, menu.buttons);
        }
      } else if (command === '/apps' || command === '/download') {
        const menu = getAppsMenuContent();
        await sendMessage(cfg, chatId, menu.text, menu.buttons);
      } else if (command === '/trending') {
        await handleGalleryMenu(cfg, chatId, null, 'trending', 0);
      } else if (command === '/popular') {
        await handleGalleryMenu(cfg, chatId, null, 'popular', 0);
      } else if (command === '/help') {
        const menu = getHelpMenuContent(cfg);
        await sendMessage(cfg, chatId, menu.text, menu.buttons);
      } else if (!text.startsWith('/')) {
        await handleTextSearch(cfg, chatId, text);
      }
    }

    return new Response('OK', { status: 200 });
  } catch (error) {
    console.error('Error in handleRequest:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  },
};
