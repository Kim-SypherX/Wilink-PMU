import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userAPI } from '../api/axios';
import { FiUser, FiMail, FiPhone, FiSave } from 'react-icons/fi';

export default function Profile() {
    const { user, refreshUser } = useAuth();
    const [form, setForm] = useState({
        nom: user?.nom || '',
        prenom: user?.prenom || '',
        telephone: user?.telephone || '',
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            await userAPI.updateMe(form);
            await refreshUser();
            setMessage({ type: 'success', text: 'Profil mis à jour !' });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Erreur' });
        }
        setLoading(false);
    };

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">👤 Profil</h1>
                <p className="page-subtitle">Gérez vos informations</p>
            </div>

            <div className="grid grid-2">
                {/* Infos card */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-6)' }}>Informations du compte</h3>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
                        <div style={{ width: 64, height: 64, borderRadius: 'var(--radius-full)', background: 'var(--gradient-main)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 'var(--font-xl)', fontWeight: 700 }}>
                            {user?.prenom?.[0]}{user?.nom?.[0]}
                        </div>
                        <div>
                            <div style={{ fontWeight: 600, fontSize: 'var(--font-lg)' }}>{user?.prenom} {user?.nom}</div>
                            <div style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-sm)' }}>{user?.email}</div>
                            <span className="badge badge-info" style={{ marginTop: 4 }}>{user?.role}</span>
                        </div>
                    </div>

                    <div className="grid grid-2" style={{ gap: 'var(--space-4)' }}>
                        <div className="stat-card">
                            <div className="stat-icon emerald"><FiUser size={18} /></div>
                            <div><div className="stat-value" style={{ fontSize: 'var(--font-lg)' }}>{formatMoney(user?.solde)}</div><div className="stat-label">Solde</div></div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-icon gold"><FiUser size={18} /></div>
                            <div><div className="stat-value" style={{ fontSize: 'var(--font-lg)' }}>{formatMoney(user?.creditDisponible)}</div><div className="stat-label">Crédit</div></div>
                        </div>
                    </div>
                </div>

                {/* Edit form */}
                <div className="card">
                    <h3 className="card-title" style={{ marginBottom: 'var(--space-6)' }}>Modifier le profil</h3>

                    {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Prénom</label>
                            <input className="form-input" value={form.prenom} onChange={set('prenom')} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Nom</label>
                            <input className="form-input" value={form.nom} onChange={set('nom')} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Téléphone</label>
                            <input className="form-input" value={form.telephone} onChange={set('telephone')} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Email</label>
                            <input className="form-input" value={user?.email || ''} disabled style={{ opacity: 0.5 }} />
                            <p className="form-hint">L'email ne peut pas être modifié</p>
                        </div>
                        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
                            <FiSave /> {loading ? 'En cours...' : 'Sauvegarder'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
