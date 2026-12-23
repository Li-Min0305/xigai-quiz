import React, { useState } from 'react';

export default function WrongBookView({
  questions,
  wrongQuestions,
  bookmarkedQuestions,
  onSaveWrong,
  onSaveBookmark,
  onSelectSpecialSet // callback to start practicing a custom list of questions
}) {
  const [subTab, setSubTab] = useState('wrong'); // 'wrong' or 'bookmark'

  // Map IDs to question objects
  const wrongList = questions.filter(q => wrongQuestions[q.id]);
  const bookmarkList = questions.filter(q => bookmarkedQuestions[q.id]);

  const handleStartPracticeAll = (list, title) => {
    if (list.length === 0) return;
    onSelectSpecialSet(list, title);
  };

  const handleClearAllWrong = () => {
    if (window.confirm('确定清除错题本中的所有题目吗？')) {
      wrongList.forEach(q => onSaveWrong(q.id, false));
    }
  };

  return (
    <div className="tab-view fade-in">
      <header className="ios-header">
        <span className="ios-header-subtitle">Review & Bookmarks</span>
        <h1 className="ios-header-title">复习与错题</h1>
      </header>

      <div className="ios-content">
        {/* Sub Tab Segments */}
        <div className="ios-segment">
          <button 
            className={`ios-segment-btn ${subTab === 'wrong' ? 'active' : ''}`}
            onClick={() => setSubTab('wrong')}
          >
            ❌ 错题本 ({wrongList.length})
          </button>
          <button 
            className={`ios-segment-btn ${subTab === 'bookmark' ? 'active' : ''}`}
            onClick={() => setSubTab('bookmark')}
          >
            ⭐ 收藏夹 ({bookmarkList.length})
          </button>
        </div>

        {subTab === 'wrong' ? (
          <div>
            {/* Wrong Questions Stats & Actions */}
            {wrongList.length > 0 ? (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                <button 
                  className="ios-btn ios-btn-primary" 
                  style={{ flex: 2, padding: '10px 14px', fontSize: '14px' }}
                  onClick={() => handleStartPracticeAll(wrongList, '错题重练')}
                >
                  ⚡ 开始挑战全部错题
                </button>
                <button 
                  className="ios-btn ios-btn-secondary" 
                  style={{ flex: 1, padding: '10px 14px', fontSize: '14px', color: 'var(--ios-red)' }}
                  onClick={handleClearAllWrong}
                >
                  🗑️ 清空
                </button>
              </div>
            ) : null}

            {/* List */}
            {wrongList.length > 0 ? (
              <div className="ios-list">
                {wrongList.map((q, idx) => (
                  <div 
                    key={q.id} 
                    className="ios-list-item"
                    onClick={() => handleStartPracticeAll([q], '挑战错题')}
                  >
                    <div className="ios-list-item-title">
                      <span style={{ color: 'var(--ios-red)', marginRight: '6px', fontWeight: '600' }}>{idx + 1}.</span>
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
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>🎉</div>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>错题本空空如也</h3>
                <p style={{ fontSize: '12px' }}>优秀的习惯！继续保持全对的状态。</p>
              </div>
            )}
          </div>
        ) : (
          <div>
            {/* Bookmark Stats & Actions */}
            {bookmarkList.length > 0 ? (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                <button 
                  className="ios-btn ios-btn-primary" 
                  style={{ padding: '10px 14px', fontSize: '14px' }}
                  onClick={() => handleStartPracticeAll(bookmarkList, '收藏挑战')}
                >
                  ⚡ 开始温习全部收藏
                </button>
              </div>
            ) : null}

            {/* List */}
            {bookmarkList.length > 0 ? (
              <div className="ios-list">
                {bookmarkList.map((q, idx) => (
                  <div 
                    key={q.id} 
                    className="ios-list-item"
                    onClick={() => handleStartPracticeAll([q], '温习收藏')}
                  >
                    <div className="ios-list-item-title">
                      <span style={{ color: 'var(--ios-orange)', marginRight: '6px', fontWeight: '600' }}>{idx + 1}.</span>
                      {q.stem}
                    </div>
                    <div className="ios-list-item-meta">
                      <span 
                        style={{ padding: '4px 8px', fontSize: '14px', cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveBookmark(q.id);
                        }}
                      >
                        ⭐
                      </span>
                      <span className="ios-chevron" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--ios-gray)' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>⭐</div>
                <h3 style={{ fontSize: '16px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '4px' }}>暂无收藏题目</h3>
                <p style={{ fontSize: '12px' }}>在刷题时点击右上角星星，便可收藏至此。</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
