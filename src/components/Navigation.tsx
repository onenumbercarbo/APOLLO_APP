import { Apple, Dumbbell, House, Settings, TrendingUp, User } from 'lucide-react';
import type { NavTab } from '../types/apollo';

const ITEMS: { id: NavTab; label: string; icon: typeof House }[] = [
  { id: 'today', label: 'Hoje', icon: House },
  { id: 'workouts', label: 'Treinos', icon: Dumbbell },
  { id: 'nutrition', label: 'Nutrição', icon: Apple },
  { id: 'evolution', label: 'Evolução', icon: TrendingUp },
  { id: 'account', label: 'Conta', icon: User },
  { id: 'admin', label: 'Administração', icon: Settings },
];

export function Navigation({ active, onSelect, isAdmin }: { active: NavTab; onSelect: (tab: NavTab) => void; isAdmin: boolean }) {
  return (
    <aside className="nav">
      <div className="brand">
        <img src={`${import.meta.env.BASE_URL}apollo-emblem.webp`} alt="" width={50} height={48} />
        <span>APOLLO</span>
      </div>
      <nav aria-label="Principal">
        {ITEMS.filter((i) => i.id !== 'admin' || isAdmin).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={id === 'admin' ? 'nav-admin' : undefined}
            // No celular, Administração fica dentro de Conta
            aria-current={id === active ? 'page' : undefined}
            onClick={() => onSelect(id)}
          >
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
