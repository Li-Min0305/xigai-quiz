import React, { useState } from 'react';

export default function SearchView({ questions, onSelectSpecialSet }) {
  const [query, setQuery] = useState('');

  const popularTags = [
    '中国特色社会主义', '中国式现代化', '依法治国', '高质量发展', '人民民主',
    '文化强国', '生态文明', '国家安全', '自我革命', '命运共同体'
  ];

  // Perform search
  const filtered = query.trim()
    ? questions.filter(q => {
        const textToSearch = [
          q.stem,
          ...Object.values(q.options)
        ].join(' ').toLowerCase();
        return textToSearch.includes(query.trim().toLowerCase());
      })
    : [];

  const handleTagClick = (tag) => {
    setQuery(tag);
  };

  const handleQuestionClick = (q) => {
    onSelectSpecialSet([q], '搜索结果');
  };

  return (
    <div className="tab-view fade-in">
      {/* Search Header */}
      <header className="ios-header" style={{ paddingBottom: '10px' }}>
        <span className="ios-header-subtitle">Search Bank</span>
        <h1 className="ios-header-title">全局搜索</h1>
        
        {/* iOS Style Search Input */}
        <div style={{ position: 'relative', marginTop: '6px' }}>
          <input
            type="text"
            placeholder="🔍 输入关键字搜索题目或选项..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px 10px 36px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none',
              transition: 'all 0.2s'
            }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--ios-gray)',
                fontSize: '16px',
                cursor: 'pointer'
              }}
            >
              ✕
            </button>
          )}
        </div>
      </header>

      <div className="ios-content" style={{ paddingTop: '10px' }}>
        {query.trim() ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ios-gray)', fontSize: '12px', marginBottom: '10px', paddingLeft: '4px' }}>
              <span>搜索结果</span>
              <span>找到 {filtered.length} 道题目</span>
            </div>

            {filtered.length > 0 ? (
              <div className="ios-list">
                {filtered.map((q, idx) => (
                  <div
                    key={q.id}
                    className="ios-list-item"
                    onClick={() => handleQuestionClick(q)}
                  >
                    <div className="ios-list-item-title">
                      <span style={{ color: 'var(--ios-blue)', marginRight: '6px', fontWeight: '600' }}>{idx + 1}.</span>
                      {q.stem}
                    </div>
                    <div className="ios-list-item-meta">
                      <span className="ios-badge ios-badge-gray" style={{ fontSize: '10px' }}>{q.difficulty}</span>
                      <span className="ios-chevron" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ios-gray)' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>🔍</div>
                <h3 style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>未找到相关题目</h3>
                <p style={{ fontSize: '12px' }}>请尝试换个关键词，如“依法治国”、“新发展格局”。</p>
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Quick Search tags */}
            <div className="ios-card" style={{ padding: '16px', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '12px' }}>💡 热门搜索词</h3>
              
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {popularTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => handleTagClick(tag)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '14px',
                      border: '0.5px solid var(--border-card)',
                      backgroundColor: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      transition: 'all 0.15s'
                    }}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="ios-card" style={{ padding: '16px', borderLeft: '4px solid var(--ios-blue)', margin: 0 }}>
              <h3 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--ios-blue)', marginBottom: '4px' }}>提示</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                支持关键词模糊检索。例如，搜索“依法治国”或“国家安全”可快速提取相关题目进行专项练习。
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
