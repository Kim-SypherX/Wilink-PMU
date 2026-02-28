import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { FiUser, FiMail, FiPhone } from 'react-icons/fi';

export default function AdminUsers() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Use /api/users/me for now - later this could be a dedicated admin endpoint
        // For now, show info about current admin
        api.get('/users/me').then(r => {
            setUsers([r.data.data]);
        }).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">👥 Utilisateurs</h1>
                <p className="page-subtitle">Gestion des comptes utilisateurs</p>
            </div>

            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                <div className="alert alert-success" style={{ marginBottom: 0 }}>
                    ℹ️ Pour une gestion complète des utilisateurs (liste, blocage, modification de rôle), un endpoint admin dédié sera nécessaire côté backend. En attendant, vous pouvez promouvoir un utilisateur en ADMIN directement en SQL :
                    <code style={{ display: 'block', marginTop: 'var(--space-2)', background: 'rgba(0,0,0,0.3)', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-sm)', fontSize: 'var(--font-xs)' }}>
                        UPDATE users SET role = 'ADMIN' WHERE email = 'user@email.com';
                    </code>
                </div>
            </div>

            {users.length > 0 && (
                <div className="grid grid-3">
                    {users.map(u => (
                        <div key={u.id} className="card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
                                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-full)', background: 'var(--gradient-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 'var(--font-lg)' }}>
                                    {u.prenom?.[0]}{u.nom?.[0]}
                                </div>
                                <div>
                                    <div style={{ fontWeight: 600 }}>{u.prenom} {u.nom}</div>
                                    <span className="badge badge-info" style={{ marginTop: 2 }}>{u.role}</span>
                                </div>
                            </div>
                            <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                                <p style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}><FiMail size={14} /> {u.email}</p>
                                <p style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}><FiPhone size={14} /> {u.telephone}</p>
                                <p style={{ marginTop: 'var(--space-3)' }}>Solde : <span className="amount amount-positive">{formatMoney(u.solde)}</span></p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
