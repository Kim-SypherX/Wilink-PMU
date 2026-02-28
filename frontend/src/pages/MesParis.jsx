import { useState, useEffect } from 'react';
import { pariAPI } from '../api/axios';

export default function MesParis() {
    const [paris, setParis] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        pariAPI.getAll().then(r => setParis(r.data.data || [])).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';
    const statutBadge = (s) => ({ GAGNE: 'badge-success', PERDU: 'badge-danger', EN_ATTENTE: 'badge-warning', ANNULE: 'badge-neutral' }[s] || 'badge-neutral');

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🎰 Mes Paris</h1>
                <p className="page-subtitle">{paris.length} paris placés</p>
            </div>

            {paris.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">🎰</div><p className="empty-state-text">Aucun pari placé</p><p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)' }}>Placez votre premier pari depuis les Courses</p></div></div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Type</th>
                                <th>Combinaisons</th>
                                <th>Mise</th>
                                <th>Gain</th>
                                <th>Source</th>
                                <th>Statut</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paris.map(pari => (
                                <tr key={pari.id}>
                                    <td>{pari.id}</td>
                                    <td><span className="badge badge-info">{pari.typePari}</span></td>
                                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{pari.combinaisons?.join(', ')}</td>
                                    <td className="amount">{formatMoney(pari.miseTotal)}</td>
                                    <td className={`amount ${pari.gainObtenu > 0 ? 'amount-positive' : 'amount-neutral'}`}>
                                        {pari.gainObtenu ? formatMoney(pari.gainObtenu) : '—'}
                                    </td>
                                    <td>{pari.source}</td>
                                    <td><span className={`badge ${statutBadge(pari.statut)}`}>{pari.statut}</span></td>
                                    <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)' }}>{new Date(pari.createdAt).toLocaleDateString('fr-FR')}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
