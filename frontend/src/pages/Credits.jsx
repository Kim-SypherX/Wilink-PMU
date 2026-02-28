import { useState, useEffect } from 'react';
import { creditAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Credits() {
    const { refreshUser } = useAuth();
    const [credits, setCredits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => { load(); }, []);

    const load = async () => {
        try { const r = await creditAPI.getAll(); setCredits(r.data.data || []); } catch { }
        setLoading(false);
    };

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';

    const handleRembourser = async (id) => {
        if (!confirm('Confirmer le remboursement ?')) return;
        setMessage({ type: '', text: '' });
        try {
            await creditAPI.rembourser(id, {});
            setMessage({ type: 'success', text: 'Remboursement effectué !' });
            await refreshUser();
            load();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur' });
        }
    };

    const statutBadge = (s) => ({ ACTIF: 'badge-warning', REMBOURSE: 'badge-success', EN_RETARD: 'badge-danger' }[s] || 'badge-neutral');

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">💳 Crédits</h1>
                <p className="page-subtitle">Gérez vos crédits de jeu</p>
            </div>

            {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {credits.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">💳</div><p className="empty-state-text">Aucun crédit</p></div></div>
            ) : (
                <div className="grid grid-3">
                    {credits.map(c => (
                        <div key={c.id} className="card">
                            <div className="card-header">
                                <span className="card-title">{formatMoney(c.montant)}</span>
                                <span className={`badge ${statutBadge(c.statut)}`}>{c.statut}</span>
                            </div>
                            <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
                                Remboursement : <strong>{c.typeRemboursement}</strong>
                            </div>
                            <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
                                Montant à rembourser : <span className="amount">{formatMoney(c.montantARembourser)}</span>
                            </div>
                            <div style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>
                                Remboursé : <span className="amount amount-positive">{formatMoney(c.montantRembourse)}</span>
                            </div>
                            {c.statut === 'ACTIF' && (
                                <button className="btn btn-primary btn-block" onClick={() => handleRembourser(c.id)}>
                                    Rembourser
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
