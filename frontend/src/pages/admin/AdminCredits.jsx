import { useState, useEffect } from 'react';
import { creditAPI } from '../../api/axios';
import { FiPlus } from 'react-icons/fi';

export default function AdminCredits() {
    const [credits, setCredits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showAccorder, setShowAccorder] = useState(false);
    const [form, setForm] = useState({ userId: '', montant: '', typeRemboursement: 'OPTION_1' });
    const [message, setMessage] = useState({ type: '', text: '' });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => { load(); }, []);

    const load = async () => {
        try { const r = await creditAPI.getAll(); setCredits(r.data.data || []); } catch { }
        setLoading(false);
    };

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';
    const statutBadge = (s) => ({ ACTIF: 'badge-warning', REMBOURSE: 'badge-success', EN_RETARD: 'badge-danger' }[s] || 'badge-neutral');

    const handleAccorder = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage({ type: '', text: '' });
        try {
            await creditAPI.accorder({
                userId: parseInt(form.userId),
                montant: parseFloat(form.montant),
                typeRemboursement: form.typeRemboursement,
            });
            setMessage({ type: 'success', text: 'Crédit accordé avec succès !' });
            setShowAccorder(false);
            setForm({ userId: '', montant: '', typeRemboursement: 'OPTION_1' });
            load();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur' });
        }
        setSubmitting(false);
    };

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title">💳 Gestion des Crédits</h1>
                    <p className="page-subtitle">{credits.length} crédits émis</p>
                </div>
                <button className="btn btn-gold" onClick={() => { setShowAccorder(true); setMessage({ type: '', text: '' }); }}>
                    <FiPlus /> Accorder un crédit
                </button>
            </div>

            {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {credits.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">💳</div>
                        <p className="empty-state-text">Aucun crédit émis</p>
                    </div>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Joueur ID</th>
                                <th>Montant</th>
                                <th>Type</th>
                                <th>À rembourser</th>
                                <th>Remboursé</th>
                                <th>Statut</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {credits.map(c => (
                                <tr key={c.id}>
                                    <td>#{c.id}</td>
                                    <td>#{c.userId || c.user?.id || '—'}</td>
                                    <td className="amount">{formatMoney(c.montant)}</td>
                                    <td><span className="badge badge-info">{c.typeRemboursement}</span></td>
                                    <td className="amount">{formatMoney(c.montantARembourser)}</td>
                                    <td className="amount amount-positive">{formatMoney(c.montantRembourse)}</td>
                                    <td><span className={`badge ${statutBadge(c.statut)}`}>{c.statut}</span></td>
                                    <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)' }}>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Accorder */}
            {showAccorder && (
                <div className="modal-overlay" onClick={() => setShowAccorder(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Accorder un crédit</h2>
                        <form onSubmit={handleAccorder}>
                            <div className="form-group">
                                <label className="form-label">ID du joueur</label>
                                <input type="number" className="form-input" placeholder="Ex: 2" value={form.userId} onChange={e => setForm({ ...form, userId: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Montant (F CFA)</label>
                                <input type="number" className="form-input" min="100" step="100" placeholder="Ex: 5000" value={form.montant} onChange={e => setForm({ ...form, montant: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Type de remboursement</label>
                                <select className="form-select" value={form.typeRemboursement} onChange={e => setForm({ ...form, typeRemboursement: e.target.value })}>
                                    <option value="OPTION_1">Option 1 — Remboursement sur gains</option>
                                    <option value="OPTION_2">Option 2 — Remboursement intégral</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowAccorder(false)}>Annuler</button>
                                <button type="submit" className="btn btn-gold" style={{ flex: 1 }} disabled={submitting}>
                                    {submitting ? 'En cours...' : 'Accorder'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
