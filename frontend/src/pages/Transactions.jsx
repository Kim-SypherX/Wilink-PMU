import { useState, useEffect } from 'react';
import { transactionAPI } from '../api/axios';
import { FiArrowUpRight, FiArrowDownRight } from 'react-icons/fi';

export default function Transactions() {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        transactionAPI.getAll().then(r => setTransactions(r.data.data || [])).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const formatMoney = (n) => new Intl.NumberFormat('fr-FR').format(n || 0) + ' F';
    const formatDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const isCredit = (type) => ['GAIN', 'DEPOT', 'CREDIT_RECU'].includes(type);

    if (loading) return <div className="loading-page"><div className="spinner" /></div>;

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📊 Transactions</h1>
                <p className="page-subtitle">{transactions.length} transactions</p>
            </div>

            {transactions.length === 0 ? (
                <div className="card"><div className="empty-state"><div className="empty-state-icon">📊</div><p className="empty-state-text">Aucune transaction</p></div></div>
            ) : (
                <div className="table-container">
                    <table className="table">
                        <thead>
                            <tr>
                                <th></th>
                                <th>Type</th>
                                <th>Description</th>
                                <th>Montant</th>
                                <th>Solde après</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map(tx => (
                                <tr key={tx.id}>
                                    <td>{isCredit(tx.type) ? <FiArrowUpRight className="amount-positive" size={16} /> : <FiArrowDownRight className="amount-negative" size={16} />}</td>
                                    <td><span className={`badge ${isCredit(tx.type) ? 'badge-success' : 'badge-danger'}`}>{tx.type}</span></td>
                                    <td style={{ color: 'var(--text-secondary)', maxWidth: 300 }}>{tx.description || '—'}</td>
                                    <td className={`amount ${isCredit(tx.type) ? 'amount-positive' : 'amount-negative'}`}>
                                        {isCredit(tx.type) ? '+' : '-'}{formatMoney(tx.montant)}
                                    </td>
                                    <td className="amount">{formatMoney(tx.soldeApres)}</td>
                                    <td style={{ color: 'var(--text-muted)', fontSize: 'var(--font-xs)', whiteSpace: 'nowrap' }}>{formatDate(tx.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
