import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { courseAPI, pariAPI, transactionAPI } from '../api/axios';
import { FiDollarSign, FiFlag, FiTrendingUp, FiCreditCard, FiArrowUpRight, FiArrowDownRight } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function Dashboard() {
    const { user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [paris, setParis] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            courseAPI.getAll().catch(() => ({ data: { data: [] } })),
            pariAPI.getAll().catch(() => ({ data: { data: [] } })),
            transactionAPI.getAll().catch(() => ({ data: { data: [] } })),
        ]).then(([c, p, t]) => {
            setCourses(c.data.data || []);
            setParis(p.data.data || []);
            setTransactions(t.data.data || []);
            setLoading(false);
        });
    }, []);

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';

    const parisGagnes = paris.filter(p => p.statut === 'GAGNE').length;
    const totalGains = paris.filter(p => p.statut === 'GAGNE').reduce((s, p) => s + (p.gainObtenu || 0), 0);

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">Bonjour, {user?.prenom} 👋</h1>
                <p className="page-subtitle">Bienvenue sur WILINK PMU — votre plateforme de paris hippiques</p>
            </div>

            {/* Stats */}
            <div className="grid grid-4" style={{ marginBottom: 'var(--space-8)' }}>
                <div className="stat-card">
                    <div className="stat-icon emerald"><FiDollarSign size={22} /></div>
                    <div>
                        <div className="stat-value">{formatMoney(user?.solde)}</div>
                        <div className="stat-label">Solde disponible</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon gold"><FiCreditCard size={22} /></div>
                    <div>
                        <div className="stat-value">{formatMoney(user?.creditDisponible)}</div>
                        <div className="stat-label">Crédit disponible</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue"><FiFlag size={22} /></div>
                    <div>
                        <div className="stat-value">{paris.length}</div>
                        <div className="stat-label">Paris placés</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon emerald"><FiTrendingUp size={22} /></div>
                    <div>
                        <div className="stat-value">{parisGagnes}</div>
                        <div className="stat-label">Paris gagnés</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-2">
                {/* Courses à venir */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">🏇 Courses à venir</h3>
                        <Link to="/courses" className="btn btn-sm btn-outline">Voir tout</Link>
                    </div>
                    {courses.filter(c => c.statut === 'EN_ATTENTE').length === 0 ? (
                        <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                            <p className="empty-state-text" style={{ fontSize: 'var(--font-sm)' }}>Aucune course à venir</p>
                        </div>
                    ) : (
                        courses.filter(c => c.statut === 'EN_ATTENTE').slice(0, 5).map(course => (
                            <div key={course.id} className="dash-course-item">
                                <div>
                                    <div className="dash-course-lieu">{course.lieu}</div>
                                    <div className="dash-course-date">{new Date(course.dateHeure).toLocaleString('fr-FR')}</div>
                                </div>
                                <span className="badge badge-warning">{course.typePariDisponible}</span>
                            </div>
                        ))
                    )}
                </div>

                {/* Dernières transactions */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">💰 Dernières transactions</h3>
                        <Link to="/transactions" className="btn btn-sm btn-outline">Voir tout</Link>
                    </div>
                    {transactions.length === 0 ? (
                        <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                            <p className="empty-state-text" style={{ fontSize: 'var(--font-sm)' }}>Aucune transaction</p>
                        </div>
                    ) : (
                        transactions.slice(0, 5).map(tx => (
                            <div key={tx.id} className="dash-tx-item">
                                <div className="dash-tx-type">
                                    {tx.type === 'GAIN' || tx.type === 'DEPOT' ? (
                                        <FiArrowUpRight className="amount-positive" />
                                    ) : (
                                        <FiArrowDownRight className="amount-negative" />
                                    )}
                                    <span>{tx.description || tx.type}</span>
                                </div>
                                <span className={`amount ${tx.type === 'GAIN' || tx.type === 'DEPOT' ? 'amount-positive' : 'amount-negative'}`}>
                                    {tx.type === 'GAIN' || tx.type === 'DEPOT' ? '+' : '-'}{formatMoney(tx.montant)}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <style>{`
        .dash-course-item {
          display: flex; justify-content: space-between; align-items: center;
          padding: var(--space-3) 0;
          border-bottom: 1px solid var(--border-color);
        }
        .dash-course-item:last-child { border-bottom: none; }
        .dash-course-lieu { font-weight: 600; font-size: var(--font-sm); }
        .dash-course-date { font-size: var(--font-xs); color: var(--text-muted); }
        .dash-tx-item {
          display: flex; justify-content: space-between; align-items: center;
          padding: var(--space-3) 0;
          border-bottom: 1px solid var(--border-color);
          font-size: var(--font-sm);
        }
        .dash-tx-item:last-child { border-bottom: none; }
        .dash-tx-type { display: flex; align-items: center; gap: var(--space-2); }
      `}</style>
        </div>
    );
}
