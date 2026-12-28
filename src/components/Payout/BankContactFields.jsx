import React from 'react';

const inputClass = "w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent";

// The account holder's email and mobile, used when adding a bank and when completing an old one.
const BankContactFields = ({ email, mobileNumber, onChange, disabled }) => (
    <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Holder Email *
                </label>
                <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={onChange}
                    placeholder="Account Holder Email"
                    maxLength={100}
                    className={inputClass}
                    disabled={disabled}
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Account Holder Mobile *
                </label>
                <input
                    type="tel"
                    name="mobileNumber"
                    value={mobileNumber}
                    onChange={onChange}
                    placeholder="10-digit Mobile Number"
                    maxLength={10}
                    inputMode="numeric"
                    className={inputClass}
                    disabled={disabled}
                />
            </div>
        </div>
        <p className="text-gray-500 text-xs mt-1">Enter the details of the person who owns this bank account, not your own.</p>
    </div>
);

export default BankContactFields;
