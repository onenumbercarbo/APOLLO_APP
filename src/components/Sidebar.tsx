import {
  Activity,
  Dumbbell,
  LayoutDashboard,
  Moon,
  Play,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import type { NavTab, ThemeMode, UserProfile } from '../types/apollo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: UserProfile;
  modelLabel: string;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard; badge?: string }[] = [
  { id: 'dashboard', label: 'Painel', shortLabel: 'Painel', icon: LayoutDashboard },
  { id: 'generator', label: 'Criar Treino IA', shortLabel: 'IA', icon: Sparkles, badge: 'IA' },
  { id: 'workouts', label: 'Meus Treinos', shortLabel: 'Treinos', icon: Dumbbell },
  { id: 'player', label: 'Executar Treino', shortLabel: 'Treinar', icon: Play },
  { id: 'evolution', label: 'Evolução', shortLabel: 'Evolução', icon: TrendingUp },
  { id: 'admin', label: 'Admin', shortLabel: 'Admin', icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  profile,
  modelLabel,
}: SidebarProps) {
  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'AP';

  return (
    <>
      <header className="mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark" style={{ width: 32, height: 32, fontSize: '0.88rem' }}>
            <Activity size={18} strokeWidth={2.5} />
          </div>
          <div>
            <div className="brand-name" style={{ fontSize: '1.08rem' }}>Apollo</div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onToggleTheme}
          aria-label="Alternar tema"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          {theme === 'dark' ? 'Claro' : 'Escuro'}
        </button>
      </header>

      <aside className="sidebar" aria-label="Navegação principal">
        <div className="brand">
          <div className="brand-mark">
            <Activity size={20} strokeWidth={2.6} />
          </div>
          <div>
            <div className="brand-name">Apollo</div>
            <div className="brand-sub">Treino com IA</div>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-${item.id}`}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => onSelectTab(item.id)}
              >
                <Icon size={18} strokeWidth={activeTab === item.id ? 2.3 : 1.9} />
                <span>{item.label}</span>
                {item.badge && <span className="nav-badge">{item.badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            id="sidebar-theme-toggle"
            className="theme-toggle-btn"
            onClick={onToggleTheme}
          >
            <span className="theme-toggle-left">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Tema claro' : 'Tema escuro'}</span>
            </span>
            <span className="tag" style={{ padding: '2px 7px', fontSize: '0.68rem' }}>
              {theme === 'dark' ? 'OFF' : 'ON'}
            </span>
          </button>

          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-meta-name">{profile.name}</div>
              <div className="user-meta-sub">{modelLabel}</div>
            </div>
          </div>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Navegação mobile">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon size={19} />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => onSelectTab('admin')}
        >
          <Settings size={19} />
          <span>Admin</span>
        </button>
      </nav>
    </>
  );
}
