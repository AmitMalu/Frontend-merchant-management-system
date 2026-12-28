// The account holder's email and mobile. The server checks the same rules.
export const contactError = (email, mobileNumber) => {
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim())) {
        return "Enter a valid email of the account holder";
    }
    if (!/^[6-9]\d{9}$/.test(mobileNumber.trim())) {
        return "Enter a valid 10-digit mobile number of the account holder";
    }
    return null;
};
