/* global hexo */
'use strict';

hexo.extend.generator.register('acad-directories', function(locals) {
  return [
    { path: 'categories/index.html', layout: 'directory', data: { title: '分类', groups: locals.categories } },
    { path: 'tags/index.html', layout: 'directory', data: { title: '标签', groups: locals.tags } },
    { path: 'search/index.html', layout: 'search', data: { title: '搜索' } }
  ];
});

hexo.extend.generator.register('acad-search-index', function(locals) {
  const { escapeHTML, stripHTML } = require('hexo-util');
  const entries = locals.posts.sort('-date').map(post => {
    const url = this.config.root + post.path;
    const content = stripHTML(post.content).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
    return '<entry><title>' + escapeHTML(post.title) + '</title><url>' + escapeHTML(url) +
      '</url><content>' + escapeHTML(content) + '</content></entry>';
  });
  return { path: 'local-search.xml', data: '<?xml version="1.0" encoding="UTF-8"?><search>' + entries.join('') + '</search>' };
});
