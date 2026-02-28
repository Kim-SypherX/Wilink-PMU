import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    FiHome, FiFlag, FiDollarSign, FiUsers, FiLayers,
    FiCreditCard, FiList, FiUser, FiLogOut
} from 'react-icons/fi';
import './Sidebar.css';

const navItems = [
    { to: '/', icon: FiHome, label: 'Dashboard' },
    { to: '/courses', icon: FiFlag, label: 'Courses' },
    { to: '/paris', icon: FiDollarSign, label: 'Mes Paris' },
    { to: '/groupes', icon: FiUsers, label: 'Groupes' },
    { to: '/completifs', icon: FiLayers, label: 'Complétifs' },
    { to: '/credits', icon: FiCreditCard, label: 'Crédits' },
    { to: '/transactions', icon: FiList, label: 'Transactions' },
    { to: '/profil', icon: FiUser, label: 'Profil' },
];

export default function Sidebar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="sidebar-logo">🏇</div>
                <div>
                    <div className="sidebar-title">WILINK</div>
                    <div className="sidebar-subtitle">PMU</div>
                </div>
            </div>

            <nav className="sidebar-nav">
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={18} />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="sidebar-avatar">
                        {user?.prenom?.[0]}{user?.nom?.[0]}
                    </div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.prenom} {user?.nom}</div>
                        <div className="sidebar-user-role">{user?.role}</div>
                    </div>
                </div>
                <button className="sidebar-logout" onClick={handleLogout}>
                    <FiLogOut size={18} />
                </button>
            </div>
        </aside>
    );
}
