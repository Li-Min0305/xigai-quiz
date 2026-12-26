import { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { SEARCH_INDEX } from '../data/questionIndex';
import { SearchIcon, XIcon } from './Icons';

const POPULAR_TAGS = [
  '中国特色社会主义',
  '中国式现代化',
  '依法治国',
  '高质量发展',
  '人民民主',
  '文化强国',
  '生态文明',
  '国家安全',
  '自我革命',
  '命运共同体'
];

function renderHighlightedStem(stem, term) {
  if (!term) return stem;
  const lowerStem = stem.toLowerCase();
  const lowerTerm = term.toLowerCase();
  const parts = [];
  let start = 0;
  let matchIdx = lowerStem.indexOf(lowerTerm, start);

  if (matchIdx === -1) return stem;

  while (matchIdx !== -1) {
    if (matchIdx > start) {
      parts.push(stem.slice(start, matchIdx));
    }
    parts.push(
      <mark
        key={matchIdx}
        style={{
          backgroundColor: 'var(--highlight-bg, rgba(0, 122, 255, 0.16))',
          color: 'var(--ios-blue)',
          borderRadius: '3px',
          padding: '0 1px',
          fontWeight: 'inherit'
        }}
      >
        {stem.slice(matchIdx, matchIdx + lowerTerm.length)}
      </mark>
    );
    start = matchIdx + lowerTerm.length;
    matchIdx = lowerStem.indexOf(lowerTerm, start);
  }

  if (start < stem.length) {
    parts.push(stem.slice(start));
  }
  return parts;
}

export default function SearchView({ onSelectSpecialSet }) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!normalizedQuery) return [];
    const results = [];
    for (let i = 0; i < SEARCH_INDEX.length; i += 1) {
      const entry = SEARCH_INDEX[i];
      if (entry.text.includes(normalizedQuery)) {
        results.push(entry.question);
      }
    }
    return results;
  }, [normalizedQuery]);

  const handleTagClick = useCallback((tag) => {
    setQuery(tag);
  }, []);

  const handleQuestionClick = useCallback((q) => {
    onSelectSpecialSet([q], '搜索结果');
  }, [onSelectSpecialSet]);

  return (
    <div className="tab-view fade-in">
      {/* Search Header */}
      <header className="ios-header" style={{ paddingBottom: '12px' }}>
        <span className="ios-header-subtitle">Search Bank</span>
        <h1 className="ios-header-title">全局搜索</h1>

        {/* Native iOS Search Input */}
        <div
          className="ios-search-wrap"
          style={{
            position: 'relative',
            marginTop: '8px',
            display: 'flex',
            alignItems: 'center'
          }}
        >
          <span
            style={{
              position: 'absolute',
              left: '11px',
              display: 'inline-flex',
              alignItems: 'center',
              color: 'var(--text-tertiary)',
              pointerEvents: 'none'
            }}
          >
            <SearchIcon size={16} strokeWidth={2} />
          </span>
          <input
            type="text"
            placeholder="搜索题目或选项关键词"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="搜索题目或选项关键词"
            style={{
              width: '100%',
              padding: '10px 36px 10px 34px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontSize: '15px',
              outline: 'none'
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清除搜索"
              style={{
                position: 'absolute',
                right: '9px',
                width: '20px',
                height: '20px',
                borderRadius: '50%',
                backgroundColor: 'var(--text-tertiary)',
                border: 'none',
                color: 'var(--bg-grouped)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                padding: 0
              }}
            >
              <XIcon size={12} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </header>

      <div className="ios-content" style={{ paddingTop: '10px' }}>
        {normalizedQuery ? (
          <div>
            <div
              className="tabular-nums"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: 'var(--text-tertiary)',
                fontSize: '12px',
                marginBottom: '10px',
                paddingLeft: '4px',
                paddingRight: '4px'
              }}
            >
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
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--ios-blue)', marginRight: '6px', fontWeight: 600 }}
                      >
                        {idx + 1}.
                      </span>
                      {renderHighlightedStem(q.stem, normalizedQuery)}
                    </div>
                    <div className="ios-list-item-meta">
                      <span className="ios-badge ios-badge-gray" style={{ fontSize: '10px' }}>
                        {q.difficulty}
                      </span>
                      <span className="ios-chevron" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="ios-empty-state" style={{ textAlign: 'center', padding: '48px 16px' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-tertiary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 14px'
                  }}
                >
                  <SearchIcon size={26} strokeWidth={1.8} />
                </div>
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  未找到相关题目
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  请尝试更换关键词，如“依法治国”、“新发展格局”。
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="ios-card" style={{ padding: '16px', marginBottom: '16px' }}>
              <h3
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  marginBottom: '12px'
                }}
              >
                热门关键词
              </h3>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {POPULAR_TAGS.map((tag) => (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => handleTagClick(tag)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '999px',
                      border: '0.5px solid var(--border-card)',
                      backgroundColor: 'var(--bg-secondary)',
                      color: 'var(--text-primary)',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer'
                    }}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="ios-card"
              style={{
                padding: '14px 16px',
                borderLeft: '3px solid var(--ios-blue)',
                margin: 0
              }}
            >
              <h3 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ios-blue)', marginBottom: '4px' }}>
                检索提示
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                支持题干、选项与章节名称模糊检索，点击结果即可直接进入专项练习。
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
