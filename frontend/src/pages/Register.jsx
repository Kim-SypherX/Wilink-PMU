import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMail, FiLock, FiUser, FiPhone, FiArrowRight } from 'react-icons/fi';
import './Auth.css';

export default function Register() {
    const [form, setForm] = useState({
        email: '', password: '', nom: '', prenom: '', telephone: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register(form);
            navigate('/');
        } catch (err) {
            const msg = err.response?.data?.message;
            if (err.response?.data?.data && typeof err.response.data.data === 'object') {
                setError(Object.values(err.response.data.data).join('. '));
            } else {
                setError(msg || "Erreur lors de l'inscription");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-layout">
            <div className="auth-card">
                <div className="auth-brand">
                    <div className="auth-logo">🏇</div>
                    <h1 className="auth-title">WILINK PMU</h1>
                    <p className="auth-subtitle">Créez votre compte</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Prénom</label>
                            <div className="input-icon-wrapper">
                                <FiUser className="input-icon" />
                                <input type="text" className="form-input input-with-icon" placeholder="John" value={form.prenom} onChange={set('prenom')} required />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Nom</label>
                            <div className="input-icon-wrapper">
                                <FiUser className="input-icon" />
                                <input type="text" className="form-input input-with-icon" placeholder="Doe" value={form.nom} onChange={set('nom')} required />
                            </div>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <div className="input-icon-wrapper">
                            <FiMail className="input-icon" />
                            <input type="email" className="form-input input-with-icon" placeholder="votre@email.com" value={form.email} onChange={set('email')} required />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Téléphone</label>
                        <div className="input-icon-wrapper">
                            <FiPhone className="input-icon" />
                            <input type="tel" className="form-input input-with-icon" placeholder="22890001111" value={form.telephone} onChange={set('telephone')} required />
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Mot de passe</label>
                        <div className="input-icon-wrapper">
                            <FiLock className="input-icon" />
                            <input type="password" className="form-input input-with-icon" placeholder="Min. 8 caractères" value={form.password} onChange={set('password')} required minLength={8} />
                        </div>
                        <p className="form-hint">Min. 8 caractères, 1 majuscule, 1 chiffre, 1 spécial</p>
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={loading}>
                        {loading ? <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} /> : <>Créer mon compte <FiArrowRight /></>}
                    </button>
                </form>

                <p className="auth-footer">
                    Déjà inscrit ? <Link to="/login">Se connecter</Link>
                </p>
            </div>
        </div>
    );
}
