import React, { useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../constants/API/axiosInstance';
import BankContactFields from './BankContactFields';
import { contactError } from './beneficiaryContact';

// For a bank saved before the account holder's email and mobile were asked for.
const BankContactModal = ({ bank, onClose, onSaved }) => {
    const [formData, setFormData] = useState({
        email: bank.email || '',
        mobileNumber: bank.mobileNumber || ''
    });
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const problem = contactError(formData.email, formData.mobileNumber);
        if (problem) {
            toast.error(problem);
            return;
        }

        try {
            setLoading(true);
            await api.put(`/payout/banks/${bank.id}/contact`, {
                email: formData.email.trim(),
                mobileNumber: formData.mobileNumber.trim()
            });
            toast.success('Email and mobile saved');
            onSaved();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to save. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Add Email & Mobile</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-2xl">
                        ×
                    </button>
                </div>

                <p className="text-sm text-gray-600 mb-4">
                    {bank.holderName} · {bank.bankName} · ****{bank.accountNumber?.slice(-4)}
                </p>

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <BankContactFields
                        email={formData.email}
                        mobileNumber={formData.mobileNumber}
                        onChange={handleChange}
                        disabled={loading}
                    />

                    <div className="flex justify-end gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={loading}
                            className="px-4 py-2 border border-gray-300 text-gray-700 rounded font-medium hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="bg-blue-500 text-white py-2 px-6 rounded font-medium hover:bg-blue-600 disabled:bg-blue-300"
                        >
                            {loading ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default BankContactModal;
