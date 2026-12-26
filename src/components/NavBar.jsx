import React from 'react';
import {
  HomeIcon,
  BookOpenIcon,
  TimerIcon,
  WrongBookIcon,
  SearchIcon,
} from './Icons';

const TABS = [
  { id: 'home', label: '首页', Icon: HomeIcon },
  { id: 'quiz', label: '练习', Icon: BookOpenIcon },
  { id: 'exam', label: '考试', Icon: TimerIcon },
  { id: 'wrong', label: '错题本', Icon: WrongBookIcon },
  { id: 'search', label: '搜索', Icon: SearchIcon },
];

function NavBar({ activeTab, setActiveTab }) {
  return (
    <nav className="ios-navbar" aria-label="主导航">
      {TABS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            className={`ios-navbar-item ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => setActiveTab(id)}
          >
            <span className="ios-navbar-icon">
              <Icon size={21} strokeWidth={isActive ? 2.1 : 1.7} />
            </span>
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default React.memo(NavBar);
