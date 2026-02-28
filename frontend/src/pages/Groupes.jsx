import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { groupeAPI, courseAPI } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FiPlus, FiUserPlus, FiMessageCircle, FiUsers, FiTrendingUp } from 'react-icons/fi';

export default function Groupes() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [groupes, setGroupes] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('BLEU');
    const [showCreate, setShowCreate] = useState(false);
    const [form, setForm] = useState({ nom: '', typeGroupe: 'BLEU', capaciteMax: 10, courseId: '' });
    const [message, setMessage] = useState({ type: '', text: '' });

    useEffect(() => { load(); }, []);

    const load = async () => {
        try {
            const [gRes, cRes] = await Promise.all([groupeAPI.getAll(), courseAPI.getAll()]);
            setGroupes(gRes.data.data || []);
            setCourses((cRes.data.data || []).filter(c => c.statut === 'EN_ATTENTE'));
        } catch { }
        setLoading(false);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        try {
            await groupeAPI.create({ ...form, capaciteMax: parseInt(form.capaciteMax), courseId: parseInt(form.courseId) });
            const msg = form.typeGroupe === 'ORANGE'
                ? 'Vous avez été assigné à un groupe Orange automatiquement !'
                : 'Groupe Bleu créé avec succès !';
            setMessage({ type: 'success', text: msg });
            setShowCreate(false);
            setForm({ nom: '', typeGroupe: 'BLEU', capaciteMax: 10, courseId: '' });
            load();
        } catch (err) { setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur lors de la création' }); }
    };

    const handleRejoindre = async (id) => {
        try {
            await groupeAPI.rejoindre(id);
            setMessage({ type: 'success', text: 'Vous avez rejoint le groupe !' });
            load();
        } catch (err) { setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur' }); }
    };

    const formatDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';
    const isMyMember = (g) => g.membres?.some(m => m.id === user?.id);

    const filteredGroupes = groupes.filter(g => g.type === tab);

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            {/* Header */}
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="page-title">👥 Groupes de Paris</h1>
                    <p className="page-subtitle">Pariez ensemble, gagnez ensemble</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setShowCreate(true); setMessage({ type: '', text: '' }); }}>
                    <FiPlus /> Créer / Rejoindre
                </button>
            </div>

            {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

            {/* Tabs Bleu / Orange */}
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
                <button
                    onClick={() => setTab('BLEU')}
                    style={{
                        padding: '10px 24px', borderRadius: 'var(--radius-full)', border: 'none',
                        cursor: 'pointer', fontWeight: 600, fontSize: 'var(--font-sm)',
                        background: tab === 'BLEU' ? 'linear-gradient(135deg, #1e88e5, #1565c0)' : 'var(--bg-glass)',
                        color: tab === 'BLEU' ? '#fff' : 'var(--text-secondary)',
                        transition: 'all 0.2s', boxShadow: tab === 'BLEU' ? '0 4px 14px rgba(30,136,229,0.4)' : 'none',
                    }}
                >
                    🔵 Groupe Bleu — Équipe privée ({groupes.filter(g => g.type === 'BLEU').length})
                </button>
                <button
                    onClick={() => setTab('ORANGE')}
                    style={{
                        padding: '10px 24px', borderRadius: 'var(--radius-full)', border: 'none',
                        cursor: 'pointer', fontWeight: 600, fontSize: 'var(--font-sm)',
                        background: tab === 'ORANGE' ? 'linear-gradient(135deg, #fb8c00, #e65100)' : 'var(--bg-glass)',
                        color: tab === 'ORANGE' ? '#fff' : 'var(--text-secondary)',
                        transition: 'all 0.2s', boxShadow: tab === 'ORANGE' ? '0 4px 14px rgba(251,140,0,0.4)' : 'none',
                    }}
                >
                    🟠 Groupe Orange — Auto-matching ({groupes.filter(g => g.type === 'ORANGE').length})
                </button>
            </div>

            {/* Explication de la différence selon le tab actif */}
            <div style={{
                padding: 'var(--space-4) var(--space-5)', borderRadius: 'var(--radius-lg)',
                marginBottom: 'var(--space-6)',
                background: tab === 'BLEU'
                    ? 'linear-gradient(135deg, rgba(30,136,229,0.12), rgba(21,101,192,0.05))'
                    : 'linear-gradient(135deg, rgba(251,140,0,0.12), rgba(230,81,0,0.05))',
                border: tab === 'BLEU' ? '1px solid rgba(30,136,229,0.25)' : '1px solid rgba(251,140,0,0.25)',
            }}>
                {tab === 'BLEU' ? (
                    <p style={{ margin: 0, fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                        <strong style={{ color: '#42a5f5' }}>🔵 Groupe Bleu :</strong> Vous invitez vos amis. Vous choisissez le nom et la taille du groupe.
                        Tous les membres placent leurs paris ensemble et les gains sont <strong>partagés équitablement</strong>.
                    </p>
                ) : (
                    <p style={{ margin: 0, fontSize: 'var(--font-sm)', color: 'var(--text-secondary)' }}>
                        <strong style={{ color: '#ffa726' }}>🟠 Groupe Orange :</strong> Le système vous <strong>regroupe automatiquement</strong> avec d'autres joueurs ayant la même taille de groupe.
                        Pas besoin de connaître les autres — le système gère l'équipe à votre place !
                    </p>
                )}
            </div>

            {/* Cards */}
            {filteredGroupes.length === 0 ? (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-state-icon">{tab === 'BLEU' ? '🔵' : '🟠'}</div>
                        <p className="empty-state-text">
                            Aucun groupe {tab === 'BLEU' ? 'Bleu' : 'Orange'} disponible
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: 'var(--font-sm)' }}>
                            {tab === 'ORANGE'
                                ? 'Cliquez sur "Créer / Rejoindre" pour être assigné à un groupe Orange automatiquement.'
                                : 'Créez votre propre équipe et invitez vos amis !'}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-3">
                    {filteredGroupes.map(g => {
                        const membresCount = g.membres?.length || 0;
                        const pct = g.capaciteMax ? (membresCount / g.capaciteMax) * 100 : 0;
                        const isMember = isMyMember(g);
                        const isBleu = g.type === 'BLEU';
                        const accentColor = isBleu ? '#1e88e5' : '#fb8c00';
                        const accentLight = isBleu ? 'rgba(30,136,229,0.15)' : 'rgba(251,140,0,0.15)';

                        return (
                            <div key={g.id} className="card" style={{ borderTop: `3px solid ${accentColor}` }}>
                                {/* En-tête */}
                                <div className="card-header">
                                    <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        {isBleu ? '🔵' : '🟠'} {g.nom}
                                    </h3>
                                    <span style={{
                                        padding: '3px 10px', borderRadius: 'var(--radius-full)',
                                        fontSize: 'var(--font-xs)', fontWeight: 600,
                                        background: g.statut === 'OUVERT' ? 'rgba(76,175,80,0.2)' : 'rgba(158,158,158,0.2)',
                                        color: g.statut === 'OUVERT' ? '#4caf50' : 'var(--text-muted)',
                                    }}>
                                        {g.statut === 'OUVERT' ? '🟢 Ouvert' : g.statut === 'COMPLET' ? '🔴 Complet' : g.statut}
                                    </span>
                                </div>

                                {/* Course */}
                                {g.course && (
                                    <p style={{ fontSize: 'var(--font-xs)', color: 'var(--text-muted)', marginBottom: 'var(--space-3)' }}>
                                        🏇 {g.course.lieu} — {formatDate(g.course.dateHeure)}
                                    </p>
                                )}

                                {/* Barre remplissage */}
                                <div style={{ marginBottom: 'var(--space-3)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-xs)', color: 'var(--text-secondary)', marginBottom: 4 }}>
                                        <span><FiUsers size={11} style={{ marginRight: 3 }} />{membresCount} membre{membresCount > 1 ? 's' : ''}</span>
                                        <span style={{ color: accentColor, fontWeight: 600 }}>{pct.toFixed(0)}% ({membresCount}/{g.capaciteMax})</span>
                                    </div>
                                    <div style={{ height: 5, background: 'var(--bg-glass)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                                        <div style={{
                                            height: '100%', width: `${pct}%`,
                                            background: isBleu ? 'linear-gradient(90deg, #1e88e5, #42a5f5)' : 'linear-gradient(90deg, #fb8c00, #ffa726)',
                                            borderRadius: 'var(--radius-full)', transition: 'width 0.5s ease'
                                        }} />
                                    </div>
                                </div>

                                {/* Gains totaux */}
                                {g.totalGains > 0 && (
                                    <div style={{ padding: 'var(--space-2) var(--space-3)', background: accentLight, borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-3)' }}>
                                        <p style={{ margin: 0, fontSize: 'var(--font-xs)', color: accentColor, fontWeight: 600 }}>
                                            <FiTrendingUp size={11} style={{ marginRight: 4 }} />
                                            Gains totaux du groupe : {formatMoney(g.totalGains)}
                                        </p>
                                    </div>
                                )}

                                {/* Actions */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                                    {g.statut === 'OUVERT' && !isMember && (
                                        <button
                                            className="btn btn-outline btn-block"
                                            style={{ borderColor: accentColor, color: accentColor }}
                                            onClick={() => handleRejoindre(g.id)}
                                        >
                                            <FiUserPlus size={14} /> Rejoindre
                                        </button>
                                    )}
                                    {isMember && (
                                        <>
                                            <div style={{ padding: '4px 10px', background: accentLight, borderRadius: 6, textAlign: 'center', fontSize: 'var(--font-xs)', color: accentColor, fontWeight: 600 }}>
                                                ✓ Vous êtes membre
                                            </div>
                                            <button
                                                className="btn btn-primary btn-block"
                                                style={{ background: accentColor, border: 'none' }}
                                                onClick={() => navigate(`/groupes/${g.id}/chat`)}
                                            >
                                                <FiMessageCircle size={14} /> 💬 Chat du groupe
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Modal Créer / Rejoindre */}
            {showCreate && (
                <div className="modal-overlay" onClick={() => setShowCreate(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2 className="modal-title">
                            {form.typeGroupe === 'BLEU' ? '🔵 Créer un groupe Bleu' : '🟠 Rejoindre un groupe Orange'}
                        </h2>

                        {/* Switcher type dans le modal */}
                        <div style={{ display: 'flex', gap: 8, marginBottom: 'var(--space-5)' }}>
                            {['BLEU', 'ORANGE'].map(t => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setForm({ ...form, typeGroupe: t, nom: '' })}
                                    style={{
                                        flex: 1, padding: '8px 14px', borderRadius: 8, border: 'none', cursor: 'pointer',
                                        fontWeight: 600, fontSize: 'var(--font-xs)',
                                        background: form.typeGroupe === t
                                            ? (t === 'BLEU' ? 'linear-gradient(135deg, #1e88e5, #1565c0)' : 'linear-gradient(135deg, #fb8c00, #e65100)')
                                            : 'var(--bg-glass)',
                                        color: form.typeGroupe === t ? '#fff' : 'var(--text-secondary)',
                                    }}
                                >
                                    {t === 'BLEU' ? '🔵 Bleu (privé)' : '🟠 Orange (auto)'}
                                </button>
                            ))}
                        </div>

                        <form onSubmit={handleCreate}>
                            {/* Nom seulement pour groupe Bleu */}
                            {form.typeGroupe === 'BLEU' && (
                                <div className="form-group">
                                    <label className="form-label">Nom du groupe</label>
                                    <input className="form-input" placeholder="Ex: Les Champions" value={form.nom} onChange={e => setForm({ ...form, nom: e.target.value })} required />
                                </div>
                            )}

                            <div className="form-group">
                                <label className="form-label">
                                    {form.typeGroupe === 'ORANGE' ? 'Taille du groupe (matching automatique)' : 'Nombre max de membres'}
                                </label>
                                <input type="number" className="form-input" min={2} max={200} value={form.capaciteMax}
                                    onChange={e => setForm({ ...form, capaciteMax: e.target.value })} />
                                {form.typeGroupe === 'ORANGE' && (
                                    <p className="form-hint" style={{ color: 'var(--text-muted)' }}>
                                        Le système cherchera un groupe orange de cette taille. S'il n'en existe pas, un nouveau sera créé.
                                    </p>
                                )}
                            </div>

                            <div className="form-group">
                                <label className="form-label">Course</label>
                                {courses.length === 0 ? (
                                    <p className="form-hint" style={{ color: 'var(--danger-light)' }}>Aucune course disponible.</p>
                                ) : (
                                    <select className="form-select" value={form.courseId} onChange={e => setForm({ ...form, courseId: e.target.value })} required>
                                        <option value="">— Choisir une course —</option>
                                        {courses.map(c => (
                                            <option key={c.id} value={c.id}>
                                                {c.lieu} — {new Date(c.dateHeure).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} ({c.typePariDisponible})
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                                <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={() => setShowCreate(false)}>Annuler</button>
                                <button type="submit" className="btn btn-primary" style={{
                                    flex: 1, background: form.typeGroupe === 'BLEU'
                                        ? 'linear-gradient(135deg, #1e88e5, #1565c0)'
                                        : 'linear-gradient(135deg, #fb8c00, #e65100)',
                                    border: 'none'
                                }} disabled={courses.length === 0}>
                                    {form.typeGroupe === 'ORANGE' ? '🟠 Rejoindre auto' : '🔵 Créer le groupe'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
