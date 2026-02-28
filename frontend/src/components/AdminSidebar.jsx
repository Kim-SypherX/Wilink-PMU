import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiFlag, FiCreditCard, FiUsers, FiLogOut, FiSettings } from 'react-icons/fi';
import './Sidebar.css';

const adminItems = [
    { to: '/admin', icon: FiHome, label: 'Tableau de bord' },
    { to: '/admin/courses', icon: FiFlag, label: 'Gérer les courses' },
    { to: '/admin/credits', icon: FiCreditCard, label: 'Gérer les crédits' },
    { to: '/admin/users', icon: FiUsers, label: 'Utilisateurs' },
];

export default function AdminSidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <aside className="sidebar sidebar-admin">
            <div className="sidebar-brand">
                <div className="sidebar-logo admin-logo">⚙️</div>
                <div>
                    <div className="sidebar-title">WILINK</div>
                    <div className="sidebar-subtitle" style={{ color: 'var(--danger-light)' }}>ADMIN</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {adminItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/admin'}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={18} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="sidebar-avatar" style={{ background: 'var(--gradient-gold)' }}>
                        {user?.prenom?.[0]}{user?.nom?.[0]}
                    </div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.prenom} {user?.nom}</div>
                        <div className="sidebar-user-role" style={{ color: 'var(--danger-light)' }}>ADMIN</div>
                    </div>
                </div>
                <button className="sidebar-logout" onClick={handleLogout}>
                    <FiLogOut size={18} />
                </button>
            </div>
        </aside>
    );
}
