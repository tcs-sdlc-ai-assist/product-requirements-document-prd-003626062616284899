import { useState, useId } from 'react';
import PropTypes from 'prop-types';
import clsx from 'clsx';

export default function Tabs({ tabs, defaultTab, onChange }) {
  const baseId = useId();
  const [activeKey, setActiveKey] = useState(defaultTab ?? tabs[0]?.key ?? '');

  const handleSelect = (key) => {
    setActiveKey(key);
    onChange?.(key);
  };

  const activeTab = tabs.find((t) => t.key === activeKey) ?? tabs[0];

  return (
    <div>
      {/* Tab list */}
      <div
        role="tablist"
        aria-label="Tabs"
        className="flex border-b border-border"
      >
        {tabs.map((tab) => {
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.key}`}
              aria-selected={isActive}
              aria-controls={`${baseId}-panel-${tab.key}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => handleSelect(tab.key)}
              className={clsx(
                'relative px-4 py-2.5 text-sm font-medium transition-colors duration-150 ease-out',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                isActive
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-foreground-muted hover:text-foreground'
              )}
            >
              {tab.label}
              {/* Active underline */}
              {isActive && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 bg-primary-600 dark:bg-primary-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panels */}
      {tabs.map((tab) => (
        <div
          key={tab.key}
          role="tabpanel"
          id={`${baseId}-panel-${tab.key}`}
          aria-labelledby={`${baseId}-tab-${tab.key}`}
          hidden={tab.key !== activeKey}
          className="pt-4"
        >
          {tab.key === activeKey && (activeTab?.content ?? null)}
        </div>
      ))}
    </div>
  );
}

Tabs.propTypes = {
  tabs: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      content: PropTypes.node,
    })
  ).isRequired,
  defaultTab: PropTypes.string,
  onChange: PropTypes.func,
};
