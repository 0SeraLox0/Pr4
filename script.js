document.addEventListener('DOMContentLoaded', () => {
  const PAGE_SIZE = 60;

  const searchInput = document.getElementById('search-input');
  const emojiGrid = document.getElementById('emoji-grid');
  const resultsInfo = document.getElementById('results-info');
  const emptyState = document.getElementById('empty-state');
  const loadMoreBtn = document.getElementById('load-more-btn');
  const toastEl = document.getElementById('toast');

  let allEmojis = [];
  let filteredEmojis = [];
  let visibleCount = PAGE_SIZE;
  let toastTimer = null;

  // Убираем повторяющиеся слова из строки keywords, чтобы карточка выглядела аккуратно
  function formatKeywords(keywords) {
    if (!keywords) return '';
    const unique = [...new Set(keywords.trim().split(/\s+/))];
    return unique.join(', ');
  }

  // Показываем всплывающее уведомление о копировании
  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 1800);
  }

  // Копирование эмодзи по клику на карточку
  async function copyEmoji(symbol) {
    try {
      await navigator.clipboard.writeText(symbol);
      showToast(`Copied ${symbol} to clipboard!`);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = symbol;
      document.body.append(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
      showToast(`Copied ${symbol} to clipboard!`);
    }
  }

  // Создаём DOM-карточку одного эмодзи
  function createEmojiCard(item) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'emoji-card';
    card.title = 'Click to copy emoji';

    const symbolEl = document.createElement('div');
    symbolEl.className = 'emoji-symbol';
    symbolEl.textContent = item.emoji;

    const titleEl = document.createElement('div');
    titleEl.className = 'emoji-title';
    titleEl.textContent = item.title;

    const keywordsEl = document.createElement('p');
    keywordsEl.className = 'emoji-keywords';
    keywordsEl.textContent = formatKeywords(item.keywords);

    card.append(symbolEl, titleEl, keywordsEl);
    card.addEventListener('click', () => copyEmoji(item.emoji));

    return card;
  }

  // Отрисовываем отфильтрованные карточки порциями
  function renderEmojis(append = false) {
    if (!append) {
      emojiGrid.innerHTML = '';
    }

    const total = filteredEmojis.length;
    emptyState.hidden = total > 0;

    if (total === 0) {
      resultsInfo.textContent = '';
      loadMoreBtn.hidden = true;
      return;
    }

    const start = append ? emojiGrid.children.length : 0;
    const end = Math.min(visibleCount, total);
    const fragment = document.createDocumentFragment();

    for (let i = start; i < end; i += 1) {
      fragment.append(createEmojiCard(filteredEmojis[i]));
    }

    emojiGrid.append(fragment);

    const showing = Math.min(end, total);
    resultsInfo.textContent = `Showing ${showing} of ${total} emojis`;
    loadMoreBtn.hidden = end >= total;
  }

  // Поиск по названию и ключевым словам (регистронезависимый)
  function applyFilter() {
    const query = searchInput.value.trim().toLowerCase();
    visibleCount = PAGE_SIZE;

    if (!query) {
      filteredEmojis = allEmojis;
    } else {
      const terms = query.split(/\s+/);
      filteredEmojis = allEmojis.filter((item) => {
        const haystack = `${item.title} ${item.keywords}`.toLowerCase();
        return terms.every((term) => haystack.includes(term));
      });
    }

    renderEmojis(false);
  }

  searchInput.addEventListener('input', applyFilter);

  loadMoreBtn.addEventListener('click', () => {
    visibleCount += PAGE_SIZE;
    renderEmojis(true);
  });

  // Загружаем данные: сначала из window.EMOJIS_DATA (работает локально без CORS),
  // иначе пробуем fetch('emojis.json')
  async function init() {
    if (Array.isArray(window.EMOJIS_DATA)) {
      allEmojis = window.EMOJIS_DATA;
    } else {
      const response = await fetch('emojis.json');
      allEmojis = await response.json();
    }

    filteredEmojis = allEmojis;
    renderEmojis(false);
  }

  init();
});
