import {
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Moon,
  Play,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import type { NavTab, ThemeMode, UserProfile } from '../types/apollo';

const APOLLO_ICON = `${import.meta.env.BASE_URL}apollo-icon.png`;

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  profile: UserProfile;
  modelLabel: string;
  isAdmin: boolean;
  onLogout: () => void;
}

const ALL_NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
  { id: 'dashboard', label: 'Painel', shortLabel: 'Painel', icon: LayoutDashboard },
  { id: 'generator', label: 'Gerador de Treino', shortLabel: 'Gerador', icon: Sparkles },
  { id: 'workouts', label: 'Meus Treinos', shortLabel: 'Treinos', icon: Dumbbell },
  { id: 'player', label: 'Executar Treino', shortLabel: 'Treinar', icon: Play },
  { id: 'evolution', label: 'Evolução', shortLabel: 'Evolução', icon: TrendingUp },
  { id: 'admin', label: 'Admin', shortLabel: 'Admin', icon: Settings, adminOnly: true },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  profile,
  modelLabel,
  isAdmin,
  onLogout,
}: SidebarProps) {
  const navItems = ALL_NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const initials =
    profile.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'AP';

  return (
    <>
      <header className="mobile-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="brand-mark" style={{ width: 34, height: 34, background: '#ffffff', padding: 2, overflow: 'hidden' }}>
            <img src={APOLLO_ICON} alt="Apollo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <div className="brand-name" style={{ fontSize: '1.08rem' }}>Apollo</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onToggleTheme}
            aria-label="Alternar tema"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onLogout}
            aria-label="Trocar usuário"
            title="Trocar usuário / Sair"
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>

      <aside className="sidebar" aria-label="Navegação principal">
        <div className="brand">
          <div className="brand-mark" style={{ width: 40, height: 40, background: '#ffffff', padding: 3, overflow: 'hidden' }}>
            <img src={APOLLO_ICON} alt="Apollo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>
          <div>
            <div className="brand-name">Apollo</div>
            <div className="brand-sub">Treino Inteligente</div>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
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
              <div className="user-meta-sub">{isAdmin ? modelLabel : 'Usuário'}</div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: 6 }}
              onClick={onLogout}
              title="Trocar usuário / Sair"
              aria-label="Trocar usuário"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Navegação mobile">
        {navItems.map((item) => {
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
      </nav>
    </>
  );
}
