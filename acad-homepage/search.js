'use strict';

const searchForm = document.querySelector('#site-search');
const queryInput = document.querySelector('#search-query');
const searchStatus = document.querySelector('#search-status');
const searchResults = document.querySelector('#search-results');
let searchIndex;

async function loadSearchIndex() {
  const response = await fetch(searchForm.dataset.index);
  if (!response.ok) throw new Error('Search index unavailable');
  const xml = new DOMParser().parseFromString(await response.text(), 'application/xml');
  if (xml.querySelector('parsererror')) throw new Error('Invalid search index');
  return Array.from(xml.querySelectorAll('entry'), entry => {
    const title = entry.querySelector('title').textContent;
    const url = entry.querySelector('url').textContent;
    const content = entry.querySelector('content').textContent;
    return { title, url, text: (title + ' ' + content).toLowerCase() };
  });
}

searchForm.addEventListener('submit', async event => {
  event.preventDefault();
  const query = queryInput.value.trim().toLowerCase();
  searchResults.replaceChildren();
  if (!query) {
    searchStatus.textContent = '请输入搜索词。';
    return;
  }

  searchStatus.textContent = '正在搜索…';
  try {
    searchIndex ||= loadSearchIndex();
    const entries = await searchIndex;
    if (query !== queryInput.value.trim().toLowerCase()) return;

    const words = query.split(/\s+/);
    const matches = entries.filter(entry => words.every(word => entry.text.includes(word)));
    searchStatus.textContent = matches.length ? `找到 ${matches.length} 篇文章` : '没有找到匹配的文章。';
    const items = matches.map(entry => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = entry.url;
      link.textContent = entry.title;
      item.append(link);
      return item;
    });
    searchResults.replaceChildren(...items);
  } catch {
    searchIndex = undefined;
    searchStatus.textContent = '暂时无法加载搜索索引，请重试。';
  }
});
