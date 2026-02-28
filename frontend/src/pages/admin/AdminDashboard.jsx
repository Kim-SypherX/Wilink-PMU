import { useState, useEffect } from 'react';
import { courseAPI, pariAPI, creditAPI } from '../../api/axios';
import { FiFlag, FiDollarSign, FiUsers, FiTrendingUp, FiCreditCard } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
    const [courses, setCourses] = useState([]);
    const [stats, setStats] = useState({ totalCourses: 0, enAttente: 0, terminees: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        courseAPI.getAll().then(r => {
            const data = r.data.data || [];
            setCourses(data);
            setStats({
                totalCourses: data.length,
                enAttente: data.filter(c => c.statut === 'EN_ATTENTE').length,
                terminees: data.filter(c => c.statut === 'TERMINE').length,
            });
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🛡️ Administration</h1>
                <p className="page-subtitle">Tableau de bord administrateur</p>
            </div>

            <div className="grid grid-4" style={{ marginBottom: 'var(--space-8)' }}>
                <div className="stat-card">
                    <div className="stat-icon blue"><FiFlag size={22} /></div>
                    <div>
                        <div className="stat-value">{stats.totalCourses}</div>
                        <div className="stat-label">Courses totales</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon gold"><FiFlag size={22} /></div>
                    <div>
                        <div className="stat-value">{stats.enAttente}</div>
                        <div className="stat-label">En attente</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon emerald"><FiTrendingUp size={22} /></div>
                    <div>
                        <div className="stat-value">{stats.terminees}</div>
                        <div className="stat-label">Terminées</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><FiDollarSign size={22} /></div>
                    <div>
                        <div className="stat-value">—</div>
                        <div className="stat-label">Revenus</div>
                    </div>
                </div>
            </div>

            <div className="grid grid-2">
                <Link to="/admin/courses" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
                        <FiFlag size={40} style={{ color: 'var(--accent-emerald)', marginBottom: 'var(--space-4)' }} />
                        <h3>Gérer les courses</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', marginTop: 'var(--space-2)' }}>
                            Créer, modifier et publier les résultats
                        </p>
                    </div>
                </Link>
                <Link to="/admin/credits" className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{ textAlign: 'center', padding: 'var(--space-6)' }}>
                        <FiCreditCard size={40} style={{ color: 'var(--accent-gold)', marginBottom: 'var(--space-4)' }} />
                        <h3>Gérer les crédits</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', marginTop: 'var(--space-2)' }}>
                            Accorder des crédits aux joueurs
                        </p>
                    </div>
                </Link>
            </div>
        </div>
    );
}
