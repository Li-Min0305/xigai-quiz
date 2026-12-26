import { useState, useMemo, useCallback } from 'react';
import { CheckCircleIcon, StarIcon, TrashIcon } from './Icons';
import ActionSheet from './ActionSheet';

export default function WrongBookView({
  questions,
  wrongQuestions,
  bookmarkedQuestions,
  onSaveWrong,
  onSaveBookmark,
  onClearAllWrong,
  onSelectSpecialSet
}) {
  const [subTab, setSubTab] = useState('wrong'); // 'wrong' | 'bookmark'
  const [showClearSheet, setShowClearSheet] = useState(false);

  const wrongList = useMemo(
    () => questions.filter((q) => wrongQuestions[q.id]),
    [questions, wrongQuestions]
  );

  const bookmarkList = useMemo(
    () => questions.filter((q) => bookmarkedQuestions[q.id]),
    [questions, bookmarkedQuestions]
  );

  const handleStartPracticeAll = useCallback((list, title) => {
    if (list.length === 0) return;
    onSelectSpecialSet(list, title);
  }, [onSelectSpecialSet]);

  const handleConfirmClearAll = useCallback(() => {
    setShowClearSheet(false);
    if (typeof onClearAllWrong === 'function') {
      onClearAllWrong();
    } else {
      wrongList.forEach((q) => onSaveWrong && onSaveWrong(q.id, false));
    }
  }, [onClearAllWrong, wrongList, onSaveWrong]);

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
            type="button"
            className={`ios-segment-btn tabular-nums ${subTab === 'wrong' ? 'active' : ''}`}
            onClick={() => setSubTab('wrong')}
          >
            错题本 ({wrongList.length})
          </button>
          <button
            type="button"
            className={`ios-segment-btn tabular-nums ${subTab === 'bookmark' ? 'active' : ''}`}
            onClick={() => setSubTab('bookmark')}
          >
            收藏夹 ({bookmarkList.length})
          </button>
        </div>

        {subTab === 'wrong' ? (
          <div>
            {wrongList.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                <button
                  type="button"
                  className="ios-btn ios-btn-primary"
                  style={{ flex: 2, padding: '10px 14px', fontSize: '14px' }}
                  onClick={() => handleStartPracticeAll(wrongList, '错题重练')}
                >
                  重练全部错题
                </button>
                <button
                  type="button"
                  className="ios-btn ios-btn-secondary"
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    fontSize: '14px',
                    color: 'var(--ios-red)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px'
                  }}
                  onClick={() => setShowClearSheet(true)}
                >
                  <TrashIcon size={15} strokeWidth={1.9} />
                  <span>清空</span>
                </button>
              </div>
            )}

            {wrongList.length > 0 ? (
              <div className="ios-list">
                {wrongList.map((q, idx) => (
                  <div
                    key={q.id}
                    className="ios-list-item"
                    onClick={() => handleStartPracticeAll([q], '挑战错题')}
                  >
                    <div className="ios-list-item-title">
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--ios-red)', marginRight: '6px', fontWeight: 600 }}
                      >
                        {idx + 1}.
                      </span>
                      {q.stem}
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
                    backgroundColor: 'rgba(52, 199, 89, 0.12)',
                    color: 'var(--ios-green)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 14px'
                  }}
                >
                  <CheckCircleIcon size={28} strokeWidth={1.8} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  错题本空空如也
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  答错或模拟考未答对的题目会自动收录于此。
                </p>
              </div>
            )}
          </div>
        ) : (
          <div>
            {bookmarkList.length > 0 && (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                <button
                  type="button"
                  className="ios-btn ios-btn-primary"
                  style={{ width: '100%', padding: '10px 14px', fontSize: '14px' }}
                  onClick={() => handleStartPracticeAll(bookmarkList, '收藏挑战')}
                >
                  温习全部收藏
                </button>
              </div>
            )}

            {bookmarkList.length > 0 ? (
              <div className="ios-list">
                {bookmarkList.map((q, idx) => (
                  <div
                    key={q.id}
                    className="ios-list-item"
                    onClick={() => handleStartPracticeAll([q], '温习收藏')}
                  >
                    <div className="ios-list-item-title">
                      <span
                        className="tabular-nums"
                        style={{ color: 'var(--ios-orange)', marginRight: '6px', fontWeight: 600 }}
                      >
                        {idx + 1}.
                      </span>
                      {q.stem}
                    </div>
                    <div className="ios-list-item-meta">
                      <button
                        type="button"
                        aria-label="取消收藏"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveBookmark(q.id);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--ios-orange)',
                          padding: '4px 6px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <StarIcon size={17} filled strokeWidth={1.8} />
                      </button>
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
                    backgroundColor: 'rgba(255, 149, 0, 0.12)',
                    color: 'var(--ios-orange)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 14px'
                  }}
                >
                  <StarIcon size={28} strokeWidth={1.8} />
                </div>
                <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  暂无收藏题目
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  在刷题时点击右上角星标，即可收藏至此。
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <ActionSheet
        open={showClearSheet}
        onClose={() => setShowClearSheet(false)}
        title="清空全部错题？"
        subtitle={`共 ${wrongList.length} 道错题，清空后无法恢复。`}
        actions={[
          {
            label: '确认清空',
            variant: 'danger',
            onClick: handleConfirmClearAll
          },
          {
            label: '取消',
            variant: 'cancel',
            onClick: () => setShowClearSheet(false)
          }
        ]}
      />
    </div>
  );
}
