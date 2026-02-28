import { useState, useEffect } from 'react';
import { completifAPI, courseAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FiPlus } from 'react-icons/fi';

export default function Completifs() {
    const { refreshUser } = useAuth();
    const [completifs, setCompletifs] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [contribueId, setContribueId] = useState(null);
    const [createForm, setCreateForm] = useState({ courseId: '', combinaison: '', miseCible: '', contributionInitiale: '' });
    const [contribueAmount, setContribueAmount] = useState('');
    const [message, setMessage] = useState({ type: '', text: '' });

    const [modalError, setModalError] = useState('');

    useEffect(() => { load(); }, []);

    const load = async () => {
        try {
            const [cR, coR] = await Promise.all([
                completifAPI.getAll(),
                courseAPI.getAll()
            ]);
            setCompletifs(cR.data.data || []);
            // Filter only pending courses for creation
            const pendingCourses = (coR.data.data || []).filter(c => c.statut === 'EN_ATTENTE');
            setCourses(pendingCourses);
        } catch { }
        setLoading(false);
    };

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';
    const formatDate = (d) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

    const handleCreate = async (e) => {
        e.preventDefault();
        setModalError('');
        try {
            await completifAPI.create({
                courseId: parseInt(createForm.courseId),
                combinaison: createForm.combinaison,
                miseCible: parseFloat(createForm.miseCible),
                contributionInitiale: parseFloat(createForm.contributionInitiale)
            });
            setMessage({ type: 'success', text: 'Pari complétif créé !' });
            setShowCreate(false);
            setCreateForm({ courseId: '', combinaison: '', miseCible: '', contributionInitiale: '' });
            load();
            refreshUser(); // Update user balance
        } catch (err) { setModalError(err.response?.data?.message || 'Erreur lors de la création'); }
    };

    const handleContribuer = async (e) => {
        e.preventDefault();
        setModalError('');
        try {
            await completifAPI.contribuer(contribueId, { montant: parseFloat(contribueAmount) });
            setMessage({ type: 'success', text: 'Contribution enregistrée !' });
            setContribueId(null);
            await refreshUser();
            load();
        } catch (err) { setModalError(err.response?.data?.message || 'Erreur'); }
    };

    const statutBadge = (s) => ({ EN_ATTENTE: 'badge-warning', COMPLET: 'badge-success', GAGNE: 'badge-success', PERDU: 'badge-danger' }[s] || 'badge-neutral');

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title">🧩 Paris Complétifs</h1>
                    <p className="page-subtitle">Contribuez à un pari collectif</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setShowCreate(true); setModalError(''); }}><FiPlus /> Créer</button>
            </div>

            {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {completifs.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">🧩</div><p className="empty-state-text">Aucun pari complétif</p></div></div>
            ) : (
                <div className="grid grid-3">
                    {completifs.map(c => {
                        const pct = c.miseCible > 0 ? Math.min((c.miseCumulee / c.miseCible) * 100, 100) : 0;
                        return (
                            <div key={c.id} className="card">
                                <div className="card-header">
                                    <span className="badge badge-info">{c.combinaison}</span>
                                    <span className={`badge ${statutBadge(c.statut)}`}>{c.statut}</span>
                                </div>
                                <div style={{ margin: 'var(--space-4) 0' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-sm)', marginBottom: 'var(--space-2)' }}>
                                        <span>{formatMoney(c.miseCumulee)}</span>
                                        <span className="amount">{formatMoney(c.miseCible)}</span>
                                    </div>
                                    <div style={{ height: 6, background: 'var(--bg-glass)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${pct}%`, background: 'var(--gradient-main)', borderRadius: 'var(--radius-full)', transition: 'width 0.5s ease' }} />
                                    </div>
                                    <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginTop: 'var(--space-1)' }}>{pct.toFixed(0)}% complété</p>
                                </div>
                                <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
                                    {c.participations?.length || 0} participants
                                </p>
                                {/* Simulation de gain potentiel */}
                                {c.miseCumulee > 0 && (() => {
                                    const nums = (c.combinaison || '').split('-').length;
                                    const multOrdre = nums >= 5 ? 800 : nums === 4 ? 300 : 50;
                                    const multDesordre = nums >= 5 ? 15 : nums === 4 ? 8 : 4;
                                    return (
                                        <div style={{ padding: 'var(--space-2) var(--space-3)', background: 'rgba(76,175,80,0.08)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-3)', fontSize: 'var(--font-xs)' }}>
                                            <p style={{ color: 'var(--text-muted)', margin: '0 0 4px 0' }}>💡 Simulation si gagnant :</p>
                                            <p style={{ margin: '2px 0', color: '#66bb6a' }}>Ordre : <strong>{formatMoney(c.miseCumulee * multOrdre)}</strong></p>
                                            <p style={{ margin: '2px 0', color: '#80cbc4' }}>Désordre : <strong>{formatMoney(c.miseCumulee * multDesordre)}</strong></p>
                                        </div>
                                    );
                                })()}
                                {(c.statut === 'EN_ATTENTE') && (
                                    <button className="btn btn-gold btn-block" onClick={() => { setContribueId(c.id); setContribueAmount(''); setModalError(''); }}>
                                        Contribuer
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal Créer */}
            {showCreate && (
                <div className="modal-overlay" onClick={() => setShowCreate(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Créer un pari complétif</h2>
                        <form onSubmit={handleCreate}>
                            {modalError && <div className="alert alert-error">{modalError}</div>}
                            <div className="form-group">
                                <label className="form-label">Course</label>
                                <select
                                    className="form-input"
                                    value={createForm.courseId}
                                    onChange={e => setCreateForm({ ...createForm, courseId: e.target.value })}
                                    required
                                >
                                    <option value="">Sélectionner une course</option>
                                    {courses.map(course => (
                                        <option key={course.id} value={course.id}>
                                            {course.lieu} - {formatDate(course.dateHeure)}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Combinaison</label>
                                <input className="form-input" placeholder="Ex: 3-5-7" value={createForm.combinaison} onChange={e => setCreateForm({ ...createForm, combinaison: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Mise cible (F CFA)</label>
                                <input type="number" className="form-input" min="100" value={createForm.miseCible} onChange={e => setCreateForm({ ...createForm, miseCible: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Votre contribution initiale (F CFA)</label>
                                <input type="number" className="form-input" min="50" value={createForm.contributionInitiale} onChange={e => setCreateForm({ ...createForm, contributionInitiale: e.target.value })} required />
                                <small style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Minimum 50 F CFA</small>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCreate(false)}>Annuler</button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Créer</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Contribuer */}
            {contribueId && (
                <div className="modal-overlay" onClick={() => setContribueId(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Contribuer</h2>
                        <form onSubmit={handleContribuer}>
                            {modalError && <div className="alert alert-error">{modalError}</div>}
                            <div className="form-group">
                                <label className="form-label">Montant (F CFA)</label>
                                <input type="number" className="form-input" min="50" value={contribueAmount} onChange={e => setContribueAmount(e.target.value)} required />
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setContribueId(null)}>Annuler</button>
                                <button type="submit" className="btn btn-gold" style={{ flex: 1 }}>Contribuer</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
