import React from 'react';

export default function NavBar({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'home', label: '首页', icon: '🏠' },
    { id: 'quiz', label: '练习', icon: '📖' },
    { id: 'exam', label: '考试', icon: '⏱️' },
    { id: 'wrong', label: '错题本', icon: '❌' },
    { id: 'search', label: '搜索', icon: '🔍' }
  ];

  return (
    <nav className="ios-navbar">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          className={`ios-navbar-item ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => setActiveTab(tab.id)}
        >
          <span className="ios-navbar-icon">{tab.icon}</span>
          <span>{tab.label}</span>
        </div>
      ))}
    </nav>
  );
}
