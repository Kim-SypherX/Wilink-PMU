import { useState, useEffect } from 'react';
import { courseAPI, pariAPI, pmuAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FiMapPin, FiClock, FiUsers, FiCheck, FiRefreshCw } from 'react-icons/fi';

export default function Courses() {
    const { user, refreshUser } = useAuth();
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [pariModal, setPariModal] = useState(null);
    const [pariForm, setPariForm] = useState({ typePari: '', combinaisons: '', miseParCombinaison: '', source: 'SOLDE' });
    const [selectedHorses, setSelectedHorses] = useState([]);
    const [generatedCombos, setGeneratedCombos] = useState([]);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [syncLoading, setSyncLoading] = useState(false);
    const [syncResult, setSyncResult] = useState(null);

    const loadCourses = async () => {
        try {
            const res = await courseAPI.getAll();
            setCourses(res.data.data || []);
        } catch { setCourses([]); }
        setLoading(false);
    };

    useEffect(() => { loadCourses(); }, []);

    const handleSync = async () => {
        setSyncLoading(true);
        setSyncResult(null);
        try {
            const res = await pmuAPI.sync();
            const data = res.data.data || {};
            setSyncResult(data);
            loadCourses(); // Recharger les courses
        } catch (err) {
            setSyncResult({ error: err.response?.data?.message || 'Erreur de connexion à PMU.fr' });
        }
        setSyncLoading(false);
    };

    const formatDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const statutBadge = (statut) => {
        const map = { EN_ATTENTE: 'badge-warning', EN_COURS: 'badge-info', TERMINE: 'badge-success', ANNULE: 'badge-danger' };
        return map[statut] || 'badge-neutral';
    };

    const handlePlacerPari = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setMessage({ type: '', text: '' });
        try {
            const combis = pariForm.combinaisons.split(',').map(c => c.trim()).filter(Boolean);
            await pariAPI.placer({
                courseId: pariModal.id,
                typePari: pariForm.typePari || pariModal.typePariDisponible,
                combinaisons: combis,
                miseParCombinaison: parseFloat(pariForm.miseParCombinaison),
                source: pariForm.source,
            });
            setMessage({ type: 'success', text: 'Pari placé avec succès !' });
            await refreshUser();
            setTimeout(() => setPariModal(null), 1500);
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur lors du pari' });
        }
        setSubmitting(false);
    };

    // ─── Logique de génération de combinaisons ───
    const getTypeLimit = (type) => {
        const limits = { SIMPLE: 1, COUPLE: 2, TIERCE: 3, QUARTE: 4, QUINTE: 5 };
        return limits[type] || 1;
    };

    const toggleHorse = (num) => {
        const k = getTypeLimit(pariForm.typePari);
        if (selectedHorses.includes(num)) {
            setSelectedHorses(selectedHorses.filter(h => h !== num));
            setMessage({ type: '', text: '' });
        } else {
            if (selectedHorses.length >= k) {
                setMessage({ type: 'error', text: `Un pari ${pariForm.typePari} nécessite exactement ${k} chevaux. Désélectionnez-en un pour en choisir un autre.` });
                return;
            }
            setSelectedHorses([...selectedHorses, num].sort((a, b) => a - b));
            setMessage({ type: '', text: '' });
        }
    };
    // Génère les arrangements (P n, k) - car l'ordre compte au PMU
    const generateCombinations = () => {
        const k = getTypeLimit(pariForm.typePari);
        const horses = [...selectedHorses];

        if (horses.length < k) {
            setMessage({ type: 'error', text: `Sélectionnez au moins ${k} chevaux pour un ${pariForm.typePari}` });
            return;
        }

        const results = [];

        // Récursion pour obtenir toutes les permutations exactes de taille K
        function permute(arr, m = []) {
            if (m.length === k) {
                results.push(m.join('-'));
            } else {
                for (let i = 0; i < arr.length; i++) {
                    const curr = arr.slice();
                    const next = curr.splice(i, 1);
                    permute(curr, m.concat(next));
                }
            }
        }

        permute(horses);

        if (results.length > 500) {
            setMessage({ type: 'error', text: `Trop de combinaisons générées (${results.length}). Maximum autorisé : 500.` });
            return;
        }

        setGeneratedCombos(results);
        setMessage({ type: 'success', text: `${results.length} combinaison(s) trouvée(s). Cliquez sur celles que vous voulez jouer ci-dessous.` });
    };

    const toggleCombo = (comboStr) => {
        let current = pariForm.combinaisons.split(',').map(c => c.trim()).filter(Boolean);
        if (current.includes(comboStr)) {
            current = current.filter(c => c !== comboStr);
        } else {
            current.push(comboStr);
        }
        setPariForm({ ...pariForm, combinaisons: current.join(', ') });
    };

    const selectAllCombos = () => {
        // Ajoute toutes les combinaisons générées qui ne sont pas déjà dans l'input
        let current = pariForm.combinaisons.split(',').map(c => c.trim()).filter(Boolean);
        const newCombos = generatedCombos.filter(c => !current.includes(c));
        setPariForm({ ...pariForm, combinaisons: [...current, ...newCombos].join(', ') });
    };


    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title">🏇 Courses</h1>
                    <p className="page-subtitle">Consultez les courses et placez vos paris</p>
                </div>
                {/* Bouton Sync PMU — visible uniquement pour l'admin */}
                {user?.role === 'ADMIN' && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--space-2)' }}>
                        <button
                            className="btn btn-outline"
                            onClick={handleSync}
                            disabled={syncLoading}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, borderColor: '#fb8c00', color: '#fb8c00' }}
                        >
                            <FiRefreshCw size={14} style={{ animation: syncLoading ? 'spin 1s linear infinite' : 'none' }} />
                            {syncLoading ? 'Synchronisation...' : '🔄 Sync PMU.fr'}
                        </button>
                        {syncResult && !syncResult.error && (
                            <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', textAlign: 'right' }}>
                                ✅ {syncResult.nouvellesCourses} nouvelle(s) · {syncResult.totalCoursesPmu} vues
                            </p>
                        )}
                        {syncResult?.error && (
                            <p style={{ fontSize: 'var(--font-xs)', color: 'var(--danger-light)' }}>⚠️ {syncResult.error}</p>
                        )}
                    </div>
                )}
            </div>

            {courses.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">🏇</div><p className="empty-state-text">Aucune course disponible</p></div></div>
            ) : (
                <div className="grid grid-3">
                    {courses.map(course => (
                        <div key={course.id} className="card">
                            <div className="card-header">
                                <span className={`badge ${statutBadge(course.statut)}`}>{course.statut?.replace('_', ' ')}</span>
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    <span className="badge badge-info">{course.typePariDisponible}</span>
                                    {course.pmuRefCode && (
                                        <span style={{ padding: '2px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(251,140,0,0.15)', color: '#fb8c00', fontSize: 'var(--font-xs)', fontWeight: 600 }}>
                                            📡 PMU
                                        </span>
                                    )}
                                </div>
                            </div>
                            <h3 style={{ marginBottom: 'var(--space-3)' }}><FiMapPin size={14} style={{ marginRight: 6 }} />{course.lieu}</h3>
                            <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-2)' }}>
                                <FiClock size={12} style={{ marginRight: 4 }} />{formatDate(course.dateHeure)}
                            </p>
                            <p style={{ fontSize: 'var(--font-sm)', color: 'var(--text-muted)', marginBottom: 'var(--space-4)' }}>
                                <FiUsers size={12} style={{ marginRight: 4 }} />{course.nombreChevaux} chevaux
                            </p>
                            {course.resultatOfficiel && (
                                <p style={{ fontSize: 'var(--font-sm)', marginBottom: 'var(--space-4)' }}>
                                    <FiCheck size={12} style={{ marginRight: 4, color: 'var(--accent-emerald)' }} />
                                    Résultat : <strong>{course.resultatOfficiel}</strong>
                                </p>
                            )}
                            {course.statut === 'EN_ATTENTE' && (
                                <button className="btn btn-primary btn-block" onClick={() => {
                                    setPariModal(course);
                                    setPariForm({ typePari: course.typePariDisponible, combinaisons: '', miseParCombinaison: 300, source: 'SOLDE' });
                                    setSelectedHorses([]);
                                    setGeneratedCombos([]);
                                    setMessage({ type: '', text: '' });
                                }}>
                                    Parier
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Modal Pari */}
            {pariModal && (
                <div className="modal-overlay" onClick={() => setPariModal(null)}>
                    <div className="modal" style={{ maxWidth: '850px', width: '95%' }} onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">Placer un pari — {pariModal.lieu}</h2>
                        {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}
                        <form onSubmit={handlePlacerPari}>
                            <div className="form-group">
                                <label className="form-label">Type de pari</label>
                                <select className="form-select" value={pariForm.typePari} onChange={e => {
                                    setPariForm({ ...pariForm, typePari: e.target.value, combinaisons: '', miseParCombinaison: 300 });
                                    setSelectedHorses([]);
                                    setGeneratedCombos([]);
                                }}>
                                    <option value="SIMPLE">Simple</option>
                                    <option value="COUPLE">Couple</option>
                                    <option value="TIERCE">Tiercé</option>
                                    <option value="QUARTE">Quarté</option>
                                    <option value="QUINTE">Quinté</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label" style={{ marginBottom: '12px' }}>
                                    Sélectionnez vos chevaux de base
                                    <span style={{ display: 'block', fontSize: 'var(--font-sm)', color: 'var(--text-muted)', fontWeight: 400, marginTop: '4px', lineHeight: 1.4 }}>
                                        Choisissez intuitivement les <strong>{getTypeLimit(pariForm.typePari)} chevaux</strong> d'arrivée pour le pari {pariForm.typePari}.<br />
                                        Le système se chargera de générer automatiquement toutes les probabilités et ordres d'arrivée possibles de ces chevaux.
                                    </span>
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(40px, 1fr))', gap: '8px', marginBottom: '8px' }}>
                                    {Array.from({ length: pariModal.nombreChevaux }, (_, i) => i + 1).map(num => (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => toggleHorse(num)}
                                            style={{
                                                padding: '8px 0',
                                                border: `1px solid ${selectedHorses.includes(num) ? '#fb8c00' : 'var(--border-color)'}`,
                                                borderRadius: 'var(--radius-md)',
                                                background: selectedHorses.includes(num) ? '#fb8c00' : 'transparent',
                                                color: selectedHorses.includes(num) ? '#ffffff' : 'var(--text-primary)',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                transition: 'all 0.2s',
                                            }}
                                        >
                                            {num}
                                        </button>
                                    ))}
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                                        {selectedHorses.length} cheval(aux) sélectionné(s)
                                    </span>
                                    <button
                                        type="button"
                                        className="btn btn-outline"
                                        style={{ padding: '4px 12px', fontSize: 'var(--font-sm)', borderColor: '#fb8c00', color: '#fb8c00' }}
                                        onClick={generateCombinations}
                                        disabled={selectedHorses.length !== getTypeLimit(pariForm.typePari)}
                                    >
                                        Calculer les combinaisons
                                    </button>
                                </div>
                            </div>

                            {/* Zone des combinaisons générées (cliquables) */}
                            {generatedCombos.length > 0 && (
                                <div className="form-group" style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '12px', maxHeight: '180px', overflowY: 'auto' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                        <label className="form-label" style={{ margin: 0 }}>Résultat ({generatedCombos.length})</label>
                                        <button
                                            type="button"
                                            onClick={selectAllCombos}
                                            style={{ background: 'none', border: 'none', color: '#fb8c00', fontSize: 'var(--font-xs)', fontWeight: 600, cursor: 'pointer' }}
                                        >
                                            Tout ajouter
                                        </button>
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                        {generatedCombos.map(comboStr => {
                                            const isSelected = pariForm.combinaisons.split(',').map(c => c.trim()).includes(comboStr);
                                            return (
                                                <button
                                                    key={comboStr}
                                                    type="button"
                                                    onClick={() => toggleCombo(comboStr)}
                                                    style={{
                                                        padding: '4px 8px',
                                                        fontSize: 'var(--font-xs)',
                                                        borderRadius: '4px',
                                                        border: `1px solid ${isSelected ? '#fb8c00' : 'var(--border-color)'}`,
                                                        background: isSelected ? 'rgba(251,140,0,0.2)' : 'transparent',
                                                        color: isSelected ? '#fb8c00' : 'var(--text-secondary)',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s'
                                                    }}
                                                >
                                                    {isSelected ? '✓ ' : '+ '}{comboStr}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">Ticket final (combinaisons jouées)</label>
                                <input className="form-input" placeholder={`Ex: ${getTypeLimit(pariForm.typePari) === 3 ? '3-5-7, 2-8-1' : '1-2, 3-4'}`} value={pariForm.combinaisons} onChange={e => setPariForm({ ...pariForm, combinaisons: e.target.value })} required />
                                <p className="form-hint">Entrez vos chevaux séparés par des tirets, et chaque combinaison par une virgule</p>
                            </div>
                            <div className="form-group">
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <label className="form-label" style={{ margin: 0 }}>Mise de base par ticket (F CFA)</label>
                                    <span style={{ fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                                        Tickets évalués : <strong>{pariForm.combinaisons.split(',').map(c => c.trim()).filter(Boolean).length}</strong>
                                    </span>
                                </div>
                                <input type="number" className="form-input" min="50" step="50" placeholder="Ex: 300" value={pariForm.miseParCombinaison} onChange={e => setPariForm({ ...pariForm, miseParCombinaison: e.target.value })} required />
                                <p className="form-hint">Mise de base standard : Simple 300F, Couplé 300F, Tiercé 300F, Quarté 300F, Quinté 300F</p>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Source de paiement</label>
                                <select className="form-select" value={pariForm.source} onChange={e => setPariForm({ ...pariForm, source: e.target.value })}>
                                    <option value="SOLDE">Solde principal ({new Intl.NumberFormat('fr-FR').format(user?.solde || 0)} F)</option>
                                    <option value="CREDIT">Crédit ({new Intl.NumberFormat('fr-FR').format(user?.creditDisponible || 0)} F)</option>
                                </select>
                            </div>

                            {/* Zone : MISE TOTALE CALCULÉE */}
                            <div style={{ padding: '12px 16px', background: 'rgba(251,140,0,0.1)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid rgba(251,140,0,0.3)' }}>
                                <span style={{ fontWeight: 600, color: '#fb8c00' }}>Mise Totale :</span>
                                <span style={{ fontWeight: 700, fontSize: '1.25rem', color: '#fb8c00' }}>
                                    {new Intl.NumberFormat('fr-FR').format(pariForm.combinaisons.split(',').map(c => c.trim()).filter(Boolean).length * (parseFloat(pariForm.miseParCombinaison) || 0))} F CFA
                                </span>
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setPariModal(null)}>Annuler</button>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting || pariForm.combinaisons.trim() === ''}>
                                    {submitting ? 'En cours...' : 'Confirmer le pari'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
