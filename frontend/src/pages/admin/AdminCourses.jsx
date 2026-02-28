import { useState, useEffect } from 'react';
import { courseAPI } from '../../api/axios';
import { FiPlus, FiCheck, FiMapPin, FiClock, FiUsers, FiAward } from 'react-icons/fi';

export default function AdminCourses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [showResultat, setShowResultat] = useState(null);
    const [createForm, setCreateForm] = useState({ lieu: '', dateHeure: '', nombreChevaux: 12, typePariDisponible: 'SIMPLE' });
    const [resultatForm, setResultatForm] = useState('');
    const [message, setMessage] = useState({ type: '', text: '' });
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => { load(); }, []);

    const load = async () => {
        try { const r = await courseAPI.getAll(); setCourses(r.data.data || []); } catch { }
        setLoading(false);
    };

    const formatDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const statutBadge = (s) => ({ EN_ATTENTE: 'badge-warning', EN_COURS: 'badge-info', TERMINE: 'badge-success', ANNULE: 'badge-danger' }[s] || 'badge-neutral');

    const handleCreate = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage({ type: '', text: '' });
        try {
            await courseAPI.create({
                ...createForm,
                nombreChevaux: parseInt(createForm.nombreChevaux),
            });
            setMessage({ type: 'success', text: 'Course créée avec succès !' });
            setShowCreate(false);
            setCreateForm({ lieu: '', dateHeure: '', nombreChevaux: 12, typePariDisponible: 'SIMPLE' });
            load();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur lors de la création' });
        }
        setSubmitting(false);
    };

    const handleResultat = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage({ type: '', text: '' });
        try {
            await courseAPI.publierResultat(showResultat.id, { resultatOfficiel: resultatForm });
            setMessage({ type: 'success', text: 'Résultat publié ! Les paris ont été traités.' });
            setShowResultat(null);
            setResultatForm('');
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
                    <h1 className="page-title">🏇 Gestion des Courses</h1>
                    <p className="page-subtitle">{courses.length} courses enregistrées</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setShowCreate(true); setMessage({ type: '', text: '' }); }}>
                    <FiPlus /> Nouvelle course
                </button>
            </div>

            {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {courses.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🏇</div>
                        <p className="empty-state-text">Aucune course</p>
                        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Créer la première course</button>
                    </div>
                </div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Lieu</th>
                                <th>Date/Heure</th>
                                <th>Chevaux</th>
                                <th>Type</th>
                                <th>Statut</th>
                                <th>Résultat</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {courses.map(c => (
                                <tr key={c.id}>
                                    <td>#{c.id}</td>
                                    <td><FiMapPin size={12} style={{ marginRight: 4 }} />{c.lieu}</td>
                                    <td style={{ whiteSpace: 'nowrap' }}><FiClock size={12} style={{ marginRight: 4 }} />{formatDate(c.dateHeure)}</td>
                                    <td><FiUsers size={12} style={{ marginRight: 4 }} />{c.nombreChevaux}</td>
                                    <td><span className="badge badge-info">{c.typePariDisponible}</span></td>
                                    <td><span className={`badge ${statutBadge(c.statut)}`}>{c.statut}</span></td>
                                    <td>{c.resultatOfficiel ? <span className="badge badge-success"><FiAward size={12} style={{ marginRight: 4 }} />{c.resultatOfficiel}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                                    <td>
                                        {c.statut === 'EN_ATTENTE' && !c.resultatOfficiel && (
                                            <button className="btn btn-sm btn-gold" onClick={() => { setShowResultat(c); setResultatForm(''); setMessage({ type: '', text: '' }); }}>
                                                <FiCheck size={12} /> Résultat
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Créer */}
            {showCreate && (
                <div className="modal-overlay" onClick={() => setShowCreate(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Nouvelle course</h2>
                        <form onSubmit={handleCreate}>
                            <div className="form-group">
                                <label className="form-label">Lieu / Hippodrome</label>
                                <input className="form-input" placeholder="Ex: Hippodrome de Lomé" value={createForm.lieu} onChange={e => setCreateForm({ ...createForm, lieu: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Date et heure</label>
                                <input type="datetime-local" className="form-input" value={createForm.dateHeure} onChange={e => setCreateForm({ ...createForm, dateHeure: e.target.value })} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Nombre de chevaux</label>
                                <input type="number" className="form-input" min={2} max={20} value={createForm.nombreChevaux} onChange={e => setCreateForm({ ...createForm, nombreChevaux: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Type de pari disponible</label>
                                <select className="form-select" value={createForm.typePariDisponible} onChange={e => setCreateForm({ ...createForm, typePariDisponible: e.target.value })}>
                                    <option value="SIMPLE">Simple</option>
                                    <option value="COUPLE">Couple</option>
                                    <option value="TIERCE">Tiercé</option>
                                    <option value="QUARTE">Quarté</option>
                                    <option value="QUINTE">Quinté</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCreate(false)}>Annuler</button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting}>
                                    {submitting ? 'Création...' : 'Créer la course'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Résultat */}
            {showResultat && (
                <div className="modal-overlay" onClick={() => setShowResultat(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Publier le résultat — {showResultat.lieu}</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)', marginBottom: 'var(--space-4)' }}>
                            Type : <strong>{showResultat.typePariDisponible}</strong> • {showResultat.nombreChevaux} chevaux
                        </p>
                        <form onSubmit={handleResultat}>
                            <div className="form-group">
                                <label className="form-label">Résultat officiel</label>
                                <input className="form-input" placeholder="Ex: 3-7-11" value={resultatForm} onChange={e => setResultatForm(e.target.value)} required />
                                <p className="form-hint">Entrez les numéros des chevaux gagnants séparés par des tirets (dans l'ordre d'arrivée)</p>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowResultat(null)}>Annuler</button>
                                <button type="submit" className="btn btn-gold" style={{ flex: 1 }} disabled={submitting}>
                                    {submitting ? 'Publication...' : 'Publier le résultat'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
