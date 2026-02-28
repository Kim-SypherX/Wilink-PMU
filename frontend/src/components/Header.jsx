import { useAuth } from '../context/AuthContext';
import { FiMenu } from 'react-icons/fi';
import './Header.css';

export default function Header({ onMenuToggle }) {
    const { user } = useAuth();

    const formatMoney = (amount) => {
        return new Intl.NumberFormat('fr-FR').format(amount || 0) + ' F';
    };

    return (
        <header className="header">
            <button className="header-menu-btn" onClick={onMenuToggle}>
                <FiMenu size={20} />
            </button>

            <div className="header-right">
                <div className="header-balance">
                    <span className="header-balance-label">Solde</span>
                    <span className="header-balance-value">{formatMoney(user?.solde)}</span>
                </div>
            </div>
        </header>
    );
}
